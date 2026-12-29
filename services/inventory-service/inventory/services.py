from datetime import timedelta

from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import F
from django.utils import timezone

from .models import InventoryItem, StockMovement, StockReservation


@transaction.atomic
def adjust_stock(
    *,
    item_id: str,
    delta_on_hand: int,
    reason: str = StockMovement.Reason.ADJUSTMENT,
    reference_id: str = "",
    actor: str = "",
    note: str = "",
) -> InventoryItem:
    item = InventoryItem.objects.select_for_update().get(pk=item_id)
    new_on_hand = item.stock_on_hand + delta_on_hand
    if new_on_hand < item.reserved_stock:
        raise ValidationError(
            {"stock_on_hand": "On-hand stock cannot drop below currently reserved stock."}
        )
    item.stock_on_hand = new_on_hand
    if reason == StockMovement.Reason.DAMAGE and delta_on_hand < 0:
        item.damaged_stock += abs(delta_on_hand)
    item.save(update_fields=["stock_on_hand", "damaged_stock", "updated_at"])
    StockMovement.objects.create(
        item=item,
        delta_on_hand=delta_on_hand,
        reason=reason,
        reference_id=reference_id,
        actor=actor,
        note=note,
    )
    return item


@transaction.atomic
def reserve_stock(
    *,
    sku: str,
    quantity: int,
    order_reference: str,
    idempotency_key: str,
    warehouse_code: str | None = None,
    ttl_minutes: int = 15,
) -> StockReservation:
    """
    Atomically reserve stock using row-level locking (select_for_update) so concurrent
    checkouts can never oversell the same SKU. Fully idempotent via idempotency_key.
    """
    if quantity <= 0:
        raise ValidationError({"quantity": "Quantity must be positive."})

    existing = StockReservation.objects.filter(idempotency_key=idempotency_key).first()
    if existing:
        return existing

    qs = InventoryItem.objects.select_for_update().filter(sku=sku, warehouse__is_active=True)
    if warehouse_code:
        qs = qs.filter(warehouse__code=warehouse_code)
    item = qs.order_by("warehouse__priority").first()
    if item is None:
        raise ValidationError({"sku": f"No active inventory record for SKU '{sku}'."})

    if item.available_stock < quantity:
        raise ValidationError(
            {"quantity": f"Insufficient stock for SKU '{sku}'. Available: {item.available_stock}."}
        )

    item.reserved_stock = F("reserved_stock") + quantity
    item.save(update_fields=["reserved_stock", "updated_at"])
    item.refresh_from_db()

    reservation = StockReservation.objects.create(
        idempotency_key=idempotency_key,
        order_reference=order_reference,
        item=item,
        quantity=quantity,
        status=StockReservation.Status.ACTIVE,
        expires_at=timezone.now() + timedelta(minutes=ttl_minutes),
    )
    StockMovement.objects.create(
        item=item,
        delta_reserved=quantity,
        reason=StockMovement.Reason.RESERVE,
        reference_id=order_reference,
    )
    return reservation


@transaction.atomic
def release_reservation(*, reservation_id: str, reason: str = StockMovement.Reason.RELEASE):
    reservation = StockReservation.objects.select_for_update().get(pk=reservation_id)
    if reservation.status != StockReservation.Status.ACTIVE:
        return reservation

    item = InventoryItem.objects.select_for_update().get(pk=reservation.item_id)
    item.reserved_stock = max(item.reserved_stock - reservation.quantity, 0)
    item.save(update_fields=["reserved_stock", "updated_at"])

    reservation.status = (
        StockReservation.Status.EXPIRED
        if reason == StockMovement.Reason.RELEASE and reservation.expires_at <= timezone.now()
        else StockReservation.Status.RELEASED
    )
    reservation.save(update_fields=["status", "updated_at"])
    StockMovement.objects.create(
        item=item,
        delta_reserved=-reservation.quantity,
        reason=reason,
        reference_id=reservation.order_reference,
    )
    return reservation


@transaction.atomic
def commit_reservation(*, reservation_id: str) -> StockReservation:
    reservation = StockReservation.objects.select_for_update().get(pk=reservation_id)
    if reservation.status == StockReservation.Status.COMMITTED:
        return reservation
    if reservation.status != StockReservation.Status.ACTIVE:
        raise ValidationError({"status": "Only active reservations can be committed."})

    item = InventoryItem.objects.select_for_update().get(pk=reservation.item_id)
    item.reserved_stock = max(item.reserved_stock - reservation.quantity, 0)
    item.stock_on_hand = max(item.stock_on_hand - reservation.quantity, 0)
    item.save(update_fields=["reserved_stock", "stock_on_hand", "updated_at"])

    reservation.status = StockReservation.Status.COMMITTED
    reservation.save(update_fields=["status", "updated_at"])
    StockMovement.objects.create(
        item=item,
        delta_on_hand=-reservation.quantity,
        delta_reserved=-reservation.quantity,
        reason=StockMovement.Reason.COMMIT,
        reference_id=reservation.order_reference,
    )
    return reservation


def release_expired_reservations() -> int:
    expired_ids = list(
        StockReservation.objects.filter(
            status=StockReservation.Status.ACTIVE,
            expires_at__lte=timezone.now(),
        ).values_list("id", flat=True)
    )
    for rid in expired_ids:
        release_reservation(reservation_id=rid)
    return len(expired_ids)
