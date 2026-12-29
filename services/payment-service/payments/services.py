import hashlib
import hmac
import os
import time
import uuid

from django.core.exceptions import ValidationError
from django.db import transaction

from .models import PaymentRefund, PaymentTransaction, WebhookEvent


def verify_razorpay_signature(body: bytes, signature: str, secret: str) -> bool:
    """Verify Razorpay webhook/payment HMAC-SHA256 signature."""
    if not secret or not signature:
        return False
    expected = hmac.new(secret.encode("utf-8"), body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)


def verify_stripe_signature(body: bytes, header: str, secret: str, tolerance: int = 300) -> bool:
    """Verify Stripe-Signature header (`t=<timestamp>,v1=<hmac_sha256>`)."""
    if not secret or not header:
        return False
    parts = {}
    for item in header.split(","):
        if "=" in item:
            k, v = item.split("=", 1)
            parts[k.strip()] = v.strip()
    ts = parts.get("t")
    sig = parts.get("v1")
    if not ts or not sig or not ts.isdigit():
        return False
    if abs(int(time.time()) - int(ts)) > tolerance:
        return False
    signed_payload = f"{ts}.".encode("utf-8") + body
    expected = hmac.new(secret.encode("utf-8"), signed_payload, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, sig)


@transaction.atomic
def create_payment_intent(
    *,
    order_number: str,
    amount_minor: int,
    currency: str,
    idempotency_key: str,
    provider: str | None = None,
) -> PaymentTransaction:
    existing = PaymentTransaction.objects.filter(idempotency_key=idempotency_key).first()
    if existing:
        return existing
    if amount_minor <= 0:
        raise ValidationError({"amount_minor": "Payment amount must be positive."})

    curr = currency.upper()
    chosen_provider = provider or (
        PaymentTransaction.Provider.RAZORPAY if curr == "INR" else PaymentTransaction.Provider.STRIPE
    )
    prefix = "order_rzp_" if chosen_provider == PaymentTransaction.Provider.RAZORPAY else "pi_stripe_"
    ref_id = f"{prefix}{uuid.uuid4().hex[:16]}"
    configured = bool(
        os.getenv("RAZORPAY_KEY_ID" if chosen_provider == "RAZORPAY" else "STRIPE_SECRET_KEY")
    )
    return PaymentTransaction.objects.create(
        idempotency_key=idempotency_key,
        order_number=order_number,
        provider=chosen_provider,
        provider_reference_id=ref_id,
        amount_minor=amount_minor,
        currency=curr,
        status=PaymentTransaction.Status.CREATED,
        raw_metadata={"mode": "live_or_sandbox_configured" if configured else "awaiting_provider_keys"},
    )


@transaction.atomic
def handle_provider_webhook(
    *,
    provider: str,
    raw_body: bytes,
    signature_header: str,
    payload: dict,
    webhook_secret: str,
) -> tuple[WebhookEvent, bool]:
    """
    Verify webhook signature, deduplicate by event_id, and update transaction status server-side.
    Returns (event_record, was_duplicate).
    """
    if provider == PaymentTransaction.Provider.RAZORPAY:
        sig_ok = verify_razorpay_signature(raw_body, signature_header, webhook_secret)
    else:
        sig_ok = verify_stripe_signature(raw_body, signature_header, webhook_secret)
    if not sig_ok:
        raise ValidationError({"signature": "Invalid webhook signature."})

    event_id = str(payload.get("id") or payload.get("event_id") or uuid.uuid4())
    existing = WebhookEvent.objects.filter(event_id=event_id).first()
    if existing:
        return existing, True

    event = WebhookEvent.objects.create(
        provider=provider,
        event_id=event_id,
        event_type=str(payload.get("event") or payload.get("type") or "unknown"),
        signature_valid=True,
        processed=True,
        payload=payload,
    )

    ref_id = payload.get("provider_reference_id")
    new_status = payload.get("status")
    if ref_id and new_status in PaymentTransaction.Status.values:
        txn = PaymentTransaction.objects.select_for_update().filter(
            provider_reference_id=ref_id
        ).first()
        if txn:
            txn.status = new_status
            txn.save(update_fields=["status", "updated_at"])
    return event, False


@transaction.atomic
def issue_refund(
    *,
    transaction_id: str,
    amount_minor: int,
    idempotency_key: str,
    reason: str = "",
) -> PaymentRefund:
    existing = PaymentRefund.objects.filter(idempotency_key=idempotency_key).first()
    if existing:
        return existing
    txn = PaymentTransaction.objects.select_for_update().get(pk=transaction_id)
    if txn.status not in {
        PaymentTransaction.Status.SUCCEEDED,
        PaymentTransaction.Status.PARTIALLY_REFUNDED,
    }:
        raise ValidationError({"status": "Only succeeded payments can be refunded."})
    if amount_minor <= 0 or txn.refunded_minor + amount_minor > txn.amount_minor:
        raise ValidationError({"amount_minor": "Refund amount exceeds remaining captured balance."})

    refund = PaymentRefund.objects.create(
        transaction=txn,
        idempotency_key=idempotency_key,
        amount_minor=amount_minor,
        reason=reason,
        provider_refund_id=f"rfnd_{uuid.uuid4().hex[:14]}",
        status="SUCCEEDED",
    )
    txn.refunded_minor += amount_minor
    txn.status = (
        PaymentTransaction.Status.REFUNDED
        if txn.refunded_minor == txn.amount_minor
        else PaymentTransaction.Status.PARTIALLY_REFUNDED
    )
    txn.save(update_fields=["refunded_minor", "status", "updated_at"])
    return refund
