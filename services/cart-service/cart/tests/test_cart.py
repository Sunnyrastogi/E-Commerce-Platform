import base64
import hashlib
import hmac
import json
import time
import uuid

import pytest
from django.conf import settings
from rest_framework.test import APIClient

from cart.models import Cart, CartItem


def _jwt(roles):
    h = base64.urlsafe_b64encode(b'{"alg":"HS256","typ":"JWT"}').rstrip(b"=").decode()
    p = base64.urlsafe_b64encode(
        json.dumps({"sub": "u1", "roles": roles, "exp": int(time.time()) + 300}).encode()
    ).rstrip(b"=").decode()
    sig = hmac.new(settings.IDENTITY_JWT_SECRET.encode(), f"{h}.{p}".encode(), hashlib.sha256).digest()
    return f"{h}.{p}.{base64.urlsafe_b64encode(sig).rstrip(b'=').decode()}"


@pytest.mark.django_db
def test_guest_cart_merges_into_customer_cart_requires_jwt():
    guest = Cart.objects.create(guest_token="gst-123")
    CartItem.objects.create(cart=guest, sku="MNT-BLK-M", product_slug="monolith-tee", product_name="Monolith Tee", quantity=2)
    cid = uuid.uuid4()
    customer_cart = Cart.objects.create(customer_id=cid)
    CartItem.objects.create(cart=customer_cart, sku="MNT-BLK-M", product_slug="monolith-tee", product_name="Monolith Tee", quantity=1)
    client = APIClient()
    assert client.post("/api/v1/cart/carts/merge/", {"guest_token": "gst-123", "customer_id": str(cid)}, format="json").status_code in {401, 403}
    res = client.post(
        "/api/v1/cart/carts/merge/",
        {"guest_token": "gst-123", "customer_id": str(cid)},
        format="json",
        HTTP_AUTHORIZATION=f"Bearer {_jwt(['CUSTOMER'])}",
    )
    assert res.status_code == 200
    assert res.data["items"][0]["quantity"] == 3
    assert not Cart.objects.filter(guest_token="gst-123").exists()
