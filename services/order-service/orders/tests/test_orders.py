import base64
import hashlib
import hmac
import json
import time
import uuid

import pytest
from django.conf import settings
from rest_framework.test import APIClient

from orders.models import Order


def _jwt(sub, roles):
    h = base64.urlsafe_b64encode(b'{"alg":"HS256","typ":"JWT"}').rstrip(b"=").decode()
    p = base64.urlsafe_b64encode(
        json.dumps({"sub": str(sub), "roles": roles, "exp": int(time.time()) + 300}).encode()
    ).rstrip(b"=").decode()
    sig = hmac.new(settings.IDENTITY_JWT_SECRET.encode(), f"{h}.{p}".encode(), hashlib.sha256).digest()
    return f"{h}.{p}.{base64.urlsafe_b64encode(sig).rstrip(b'=').decode()}"


@pytest.mark.django_db
def test_order_lifecycle_rbac_and_ownership_isolation():
    owner_id = uuid.uuid4()
    stranger_id = uuid.uuid4()
    order = Order.objects.create(
        customer_id=owner_id,
        contact_email="buyer@example.com",
        currency="INR",
        grand_total_minor=249900,
    )
    client = APIClient()
    owner_hdr = {"HTTP_AUTHORIZATION": f"Bearer {_jwt(owner_id, ['CUSTOMER'])}"}
    stranger_hdr = {"HTTP_AUTHORIZATION": f"Bearer {_jwt(stranger_id, ['CUSTOMER'])}"}
    admin_hdr = {"HTTP_AUTHORIZATION": f"Bearer {_jwt(uuid.uuid4(), ['ORDER_MANAGER'])}"}

    # Unauthenticated blocked; stranger cannot view owner's order; customer cannot transition
    assert client.post(f"/api/v1/orders/orders/{order.id}/transition/", {"status": "CONFIRMED"}, format="json").status_code in {401, 403}
    assert client.get(f"/api/v1/orders/orders/{order.id}/", **stranger_hdr).status_code == 404
    assert client.post(f"/api/v1/orders/orders/{order.id}/transition/", {"status": "CONFIRMED"}, format="json", **owner_hdr).status_code in {401, 403}

    assert client.post(f"/api/v1/orders/orders/{order.id}/transition/", {"status": "DELIVERED"}, format="json", **admin_hdr).status_code == 400
    for st in ["CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "DELIVERED"]:
        assert client.post(f"/api/v1/orders/orders/{order.id}/transition/", {"status": st}, format="json", **admin_hdr).status_code == 200
    rr = client.post(
        f"/api/v1/orders/orders/{order.id}/request-return/",
        {"reason": "Sizing exchange"},
        format="json",
        **owner_hdr,
    )
    assert rr.status_code == 201
