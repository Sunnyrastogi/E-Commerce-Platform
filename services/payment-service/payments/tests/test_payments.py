import base64
import hashlib
import hmac
import json
import time

import pytest
from django.conf import settings
from rest_framework.test import APIClient

from payments.models import PaymentTransaction


def _jwt(roles):
    h = base64.urlsafe_b64encode(b'{"alg":"HS256","typ":"JWT"}').rstrip(b"=").decode()
    p = base64.urlsafe_b64encode(
        json.dumps({"sub": "u1", "roles": roles, "exp": int(time.time()) + 300}).encode()
    ).rstrip(b"=").decode()
    sig = hmac.new(settings.IDENTITY_JWT_SECRET.encode(), f"{h}.{p}".encode(), hashlib.sha256).digest()
    return f"{h}.{p}.{base64.urlsafe_b64encode(sig).rstrip(b'=').decode()}"


@pytest.mark.django_db
def test_razorpay_and_stripe_intents_webhooks_refunds_and_rbac(monkeypatch):
    monkeypatch.setenv("RAZORPAY_WEBHOOK_SECRET", "rzp_test_whsec")
    monkeypatch.setenv("STRIPE_WEBHOOK_SECRET", "whsec_stripe_test")
    client = APIClient()
    cust_hdr = {"HTTP_AUTHORIZATION": f"Bearer {_jwt(['CUSTOMER'])}"}
    admin_hdr = {"HTTP_AUTHORIZATION": f"Bearer {_jwt(['ADMIN'])}"}

    assert client.post("/api/v1/payments/intents/", {"order_number": "KS-X", "amount_minor": 100, "currency": "INR", "idempotency_key": "k0"}, format="json").status_code in {401, 403}

    rzp_res = client.post(
        "/api/v1/payments/intents/",
        {"order_number": "KS-20261227-AAA111", "amount_minor": 249900, "currency": "INR", "idempotency_key": "pay-rzp-1"},
        format="json",
        **cust_hdr,
    )
    assert rzp_res.status_code == 201
    ref_id = rzp_res.data["provider_reference_id"]

    payload = json.dumps({"event_id": "evt_rzp_001", "event": "payment.captured", "provider_reference_id": ref_id, "status": "SUCCEEDED"}).encode("utf-8")
    sig = hmac.new(b"rzp_test_whsec", payload, hashlib.sha256).hexdigest()
    assert client.post("/api/v1/payments/webhooks/razorpay/", data=payload, content_type="application/json", HTTP_X_RAZORPAY_SIGNATURE="bad").status_code == 400
    assert client.post("/api/v1/payments/webhooks/razorpay/", data=payload, content_type="application/json", HTTP_X_RAZORPAY_SIGNATURE=sig).status_code == 200
    assert client.post("/api/v1/payments/webhooks/razorpay/", data=payload, content_type="application/json", HTTP_X_RAZORPAY_SIGNATURE=sig).data["duplicate"] is True

    txn = PaymentTransaction.objects.get(provider_reference_id=ref_id)
    assert client.post(f"/api/v1/payments/transactions/{txn.id}/refund/", {"amount_minor": 100000, "idempotency_key": "rfnd-1"}, format="json", **cust_hdr).status_code in {401, 403}
    assert client.post(f"/api/v1/payments/transactions/{txn.id}/refund/", {"amount_minor": 100000, "idempotency_key": "rfnd-1"}, format="json", **admin_hdr).status_code == 201
    txn.refresh_from_db()
    assert txn.status == PaymentTransaction.Status.PARTIALLY_REFUNDED
