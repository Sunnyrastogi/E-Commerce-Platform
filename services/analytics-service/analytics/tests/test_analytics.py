import base64
import hashlib
import hmac
import json
import time

import pytest
from django.conf import settings
from rest_framework.test import APIClient


def _jwt(roles):
    h = base64.urlsafe_b64encode(b'{"alg":"HS256","typ":"JWT"}').rstrip(b"=").decode()
    p = base64.urlsafe_b64encode(
        json.dumps({"sub": "u1", "roles": roles, "exp": int(time.time()) + 300}).encode()
    ).rstrip(b"=").decode()
    sig = hmac.new(settings.IDENTITY_JWT_SECRET.encode(), f"{h}.{p}".encode(), hashlib.sha256).digest()
    return f"{h}.{p}.{base64.urlsafe_b64encode(sig).rstrip(b'=').decode()}"


@pytest.mark.django_db
def test_analytics_ingest_and_summary_require_admin_jwt():
    client = APIClient()
    assert client.get("/api/v1/analytics/summary/").status_code in {401, 403}
    hdr = {"HTTP_AUTHORIZATION": f"Bearer {_jwt(['ANALYST'])}"}
    assert client.post("/api/v1/analytics/events/", {"event_type": "order.completed", "currency": "INR", "revenue_minor": 249900}, format="json", **hdr).status_code == 201
    summary = client.get("/api/v1/analytics/summary/", **hdr)
    assert summary.status_code == 200
    assert summary.data["total_orders"] == 1
    assert summary.data["total_revenue_minor"] == 249900
