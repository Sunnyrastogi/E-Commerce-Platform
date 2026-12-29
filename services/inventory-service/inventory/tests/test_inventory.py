import base64
import hashlib
import hmac
import json
import time

import pytest
from django.conf import settings
from django.core.exceptions import ValidationError
from rest_framework.test import APIClient

from inventory.models import InventoryItem, StockMovement, StockReservation, Warehouse
from inventory.services import adjust_stock, commit_reservation, release_reservation, reserve_stock


def _jwt(roles):
    h = base64.urlsafe_b64encode(b'{"alg":"HS256","typ":"JWT"}').rstrip(b"=").decode()
    p = base64.urlsafe_b64encode(
        json.dumps({"sub": "u1", "roles": roles, "exp": int(time.time()) + 300}).encode()
    ).rstrip(b"=").decode()
    sig = hmac.new(settings.IDENTITY_JWT_SECRET.encode(), f"{h}.{p}".encode(), hashlib.sha256).digest()
    return f"{h}.{p}.{base64.urlsafe_b64encode(sig).rstrip(b'=').decode()}"


@pytest.mark.django_db
def test_atomic_reserve_prevents_oversell_and_is_idempotent():
    wh = Warehouse.objects.create(name="Mumbai Hub", code="bom-01", country_code="IN")
    item = InventoryItem.objects.create(sku="MNT-BLK-M", warehouse=wh, stock_on_hand=5)

    r1 = reserve_stock(sku="MNT-BLK-M", quantity=3, order_reference="ORD-1", idempotency_key="res-ord-1-mnt")
    r1_dup = reserve_stock(sku="MNT-BLK-M", quantity=3, order_reference="ORD-1", idempotency_key="res-ord-1-mnt")
    assert r1.id == r1_dup.id
    item.refresh_from_db()
    assert item.available_stock == 2

    with pytest.raises(ValidationError, match="Insufficient stock"):
        reserve_stock(sku="MNT-BLK-M", quantity=3, order_reference="ORD-2", idempotency_key="res-ord-2-mnt")

    commit_reservation(reservation_id=r1.id)
    item.refresh_from_db()
    assert item.stock_on_hand == 2
    assert item.reserved_stock == 0
    assert StockMovement.objects.filter(reason=StockMovement.Reason.COMMIT).exists()


@pytest.mark.django_db
def test_release_damage_and_jwt_protection():
    wh = Warehouse.objects.create(name="London Hub", code="lon-01", country_code="GB")
    item = InventoryItem.objects.create(sku="BLH-GRY-L", warehouse=wh, stock_on_hand=4)
    res = reserve_stock(sku="BLH-GRY-L", quantity=2, order_reference="ORD-3", idempotency_key="res-ord-3")
    release_reservation(reservation_id=res.id)
    res.refresh_from_db()
    assert res.status == StockReservation.Status.RELEASED
    adjust_stock(item_id=item.id, delta_on_hand=-1, reason=StockMovement.Reason.DAMAGE)
    item.refresh_from_db()
    assert item.stock_on_hand == 3
    assert item.damaged_stock == 1

    client = APIClient()
    assert client.get("/health/live/").status_code == 200
    assert client.get("/api/v1/inventory/items/").status_code in {401, 403}
    assert (
        client.get(
            "/api/v1/inventory/items/?sku=BLH-GRY-L",
            HTTP_AUTHORIZATION=f"Bearer {_jwt(['INVENTORY_MANAGER'])}",
        ).status_code
        == 200
    )
