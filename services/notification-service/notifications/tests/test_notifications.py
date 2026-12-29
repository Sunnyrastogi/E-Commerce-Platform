import base64
import hashlib
import hmac
import json
import time

import pytest
from django.conf import settings
from rest_framework.test import APIClient

from notifications.models import NotificationTemplate


def _jwt(roles):
    h = base64.urlsafe_b64encode(b'{"alg":"HS256","typ":"JWT"}').rstrip(b"=").decode()
    p = base64.urlsafe_b64encode(
        json.dumps({"sub": "u1", "roles": roles, "exp": int(time.time()) + 300}).encode()
    ).rstrip(b"=").decode()
    sig = hmac.new(settings.IDENTITY_JWT_SECRET.encode(), f"{h}.{p}".encode(), hashlib.sha256).digest()
    return f"{h}.{p}.{base64.urlsafe_b64encode(sig).rstrip(b'=').decode()}"


@pytest.mark.django_db
def test_idempotent_notification_send_requires_admin_jwt():
    NotificationTemplate.objects.create(code="order-confirmed", subject="Order {order_number} confirmed", body_template="Thanks.")
    client = APIClient()
    payload = {"idempotency_key": "notif-ord-1", "template_code": "order-confirmed", "recipient": "aarya@example.com", "context": {"order_number": "KS-1001"}}
    assert client.post("/api/v1/notifications/send/", payload, format="json").status_code in {401, 403}
    hdr = {"HTTP_AUTHORIZATION": f"Bearer {_jwt(['ADMIN'])}"}
    r1 = client.post("/api/v1/notifications/send/", payload, format="json", **hdr)
    r2 = client.post("/api/v1/notifications/send/", payload, format="json", **hdr)
    assert r1.status_code == 201
    assert r2.status_code == 200
    assert r1.data["id"] == r2.data["id"]
