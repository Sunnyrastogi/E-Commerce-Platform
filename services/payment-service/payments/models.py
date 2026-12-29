import uuid

from django.db import models


class TimeStampedModel(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class PaymentTransaction(TimeStampedModel):
    """
    Never stores raw card numbers or CVV. Stores provider order/intent IDs and status only.
    """

    class Provider(models.TextChoices):
        RAZORPAY = "RAZORPAY", "Razorpay (India)"
        STRIPE = "STRIPE", "Stripe (International)"

    class Status(models.TextChoices):
        CREATED = "CREATED", "Created"
        PENDING = "PENDING", "Pending"
        SUCCEEDED = "SUCCEEDED", "Succeeded"
        FAILED = "FAILED", "Failed"
        REFUNDED = "REFUNDED", "Refunded"
        PARTIALLY_REFUNDED = "PARTIALLY_REFUNDED", "Partially Refunded"

    idempotency_key = models.CharField(max_length=200, unique=True)
    order_number = models.CharField(max_length=40, db_index=True)
    provider = models.CharField(max_length=20, choices=Provider.choices)
    provider_reference_id = models.CharField(max_length=150, unique=True)
    amount_minor = models.PositiveBigIntegerField()
    refunded_minor = models.PositiveBigIntegerField(default=0)
    currency = models.CharField(max_length=3)
    method_type = models.CharField(max_length=50, blank=True)  # UPI, CARD, NETBANKING, WALLET
    status = models.CharField(max_length=24, choices=Status.choices, default=Status.CREATED)
    raw_metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        db_table = "payments_transactions"
        ordering = ["-created_at"]


class PaymentRefund(TimeStampedModel):
    transaction = models.ForeignKey(
        PaymentTransaction, on_delete=models.PROTECT, related_name="refunds"
    )
    idempotency_key = models.CharField(max_length=200, unique=True)
    amount_minor = models.PositiveBigIntegerField()
    reason = models.CharField(max_length=255, blank=True)
    provider_refund_id = models.CharField(max_length=150, blank=True)
    status = models.CharField(max_length=24, default="PENDING")

    class Meta:
        db_table = "payments_refunds"


class WebhookEvent(TimeStampedModel):
    """Idempotent audit log preventing duplicate processing of retried provider webhooks."""

    provider = models.CharField(max_length=20)
    event_id = models.CharField(max_length=200, unique=True)
    event_type = models.CharField(max_length=120)
    signature_valid = models.BooleanField(default=False)
    processed = models.BooleanField(default=False)
    payload = models.JSONField(default=dict)

    class Meta:
        db_table = "payments_webhook_events"
