import uuid

from django.db import models
from django.db.models import F, Q
from django.utils import timezone


class TimeStampedModel(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class Warehouse(TimeStampedModel):
    name = models.CharField(max_length=150)
    code = models.SlugField(max_length=64, unique=True)
    country_code = models.CharField(max_length=2, default="IN")
    city = models.CharField(max_length=100, blank=True)
    is_active = models.BooleanField(default=True)
    priority = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "inventory_warehouses"
        ordering = ["priority", "name"]

    def __str__(self) -> str:
        return f"{self.code} - {self.name}"


class StockLocation(TimeStampedModel):
    warehouse = models.ForeignKey(Warehouse, on_delete=models.PROTECT, related_name="locations")
    code = models.CharField(max_length=64)
    zone = models.CharField(max_length=50, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "inventory_stock_locations"
        constraints = [
            models.UniqueConstraint(
                fields=["warehouse", "code"], name="unique_location_per_warehouse"
            )
        ]


class InventoryItem(TimeStampedModel):
    """
    SKU-level stock record owned exclusively by Inventory Service.
    Formula: available_stock = stock_on_hand - reserved_stock
    """

    sku = models.CharField(max_length=100)
    warehouse = models.ForeignKey(Warehouse, on_delete=models.PROTECT, related_name="items")
    location = models.ForeignKey(
        StockLocation, on_delete=models.SET_NULL, null=True, blank=True, related_name="items"
    )
    stock_on_hand = models.PositiveIntegerField(default=0)
    reserved_stock = models.PositiveIntegerField(default=0)
    damaged_stock = models.PositiveIntegerField(default=0)
    low_stock_threshold = models.PositiveIntegerField(default=5)

    class Meta:
        db_table = "inventory_items"
        constraints = [
            models.UniqueConstraint(fields=["sku", "warehouse"], name="unique_sku_warehouse"),
            models.CheckConstraint(
                condition=Q(reserved_stock__lte=F("stock_on_hand")),
                name="reserved_lte_on_hand",
            ),
        ]
        indexes = [models.Index(fields=["sku"])]

    @property
    def available_stock(self) -> int:
        return max(self.stock_on_hand - self.reserved_stock, 0)

    @property
    def is_low_stock(self) -> bool:
        return self.available_stock <= self.low_stock_threshold


class StockMovement(TimeStampedModel):
    class Reason(models.TextChoices):
        RESTOCK = "RESTOCK", "Restock"
        RESERVE = "RESERVE", "Order Reserve"
        RELEASE = "RELEASE", "Reservation Release"
        COMMIT = "COMMIT", "Order Fulfilled"
        RETURN = "RETURN", "Customer Return"
        DAMAGE = "DAMAGE", "Damaged Stock"
        ADJUSTMENT = "ADJUSTMENT", "Manual Adjustment"
        TRANSFER_IN = "TRANSFER_IN", "Transfer In"
        TRANSFER_OUT = "TRANSFER_OUT", "Transfer Out"

    item = models.ForeignKey(InventoryItem, on_delete=models.PROTECT, related_name="movements")
    delta_on_hand = models.IntegerField(default=0)
    delta_reserved = models.IntegerField(default=0)
    reason = models.CharField(max_length=20, choices=Reason.choices)
    reference_id = models.CharField(max_length=150, blank=True)
    actor = models.CharField(max_length=150, blank=True)
    note = models.TextField(blank=True)

    class Meta:
        db_table = "inventory_stock_movements"
        ordering = ["-created_at"]


class StockReservation(TimeStampedModel):
    class Status(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        COMMITTED = "COMMITTED", "Committed"
        RELEASED = "RELEASED", "Released"
        EXPIRED = "EXPIRED", "Expired"

    idempotency_key = models.CharField(max_length=200, unique=True)
    order_reference = models.CharField(max_length=120)
    item = models.ForeignKey(InventoryItem, on_delete=models.PROTECT, related_name="reservations")
    quantity = models.PositiveIntegerField()
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE)
    expires_at = models.DateTimeField()

    class Meta:
        db_table = "inventory_stock_reservations"
        indexes = [models.Index(fields=["status", "expires_at"])]

    def is_expired(self) -> bool:
        return self.status == self.Status.ACTIVE and self.expires_at <= timezone.now()
