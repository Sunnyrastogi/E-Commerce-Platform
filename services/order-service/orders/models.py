import uuid

from django.db import models
from django.utils import timezone


def _generate_order_number() -> str:
    return f"KS-{timezone.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"


class TimeStampedModel(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class Order(TimeStampedModel):
    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        CONFIRMED = "CONFIRMED", "Confirmed"
        PROCESSING = "PROCESSING", "Processing"
        PACKED = "PACKED", "Packed"
        SHIPPED = "SHIPPED", "Shipped"
        DELIVERED = "DELIVERED", "Delivered"
        CANCELLED = "CANCELLED", "Cancelled"
        RETURN_REQUESTED = "RETURN_REQUESTED", "Return Requested"
        RETURNED = "RETURNED", "Returned"
        REFUNDED = "REFUNDED", "Refunded"

    order_number = models.CharField(max_length=40, unique=True, default=_generate_order_number)
    customer_id = models.UUIDField(null=True, blank=True, db_index=True)
    contact_email = models.EmailField()
    status = models.CharField(max_length=24, choices=Status.choices, default=Status.PENDING)
    currency = models.CharField(max_length=3, default="INR")
    country_code = models.CharField(max_length=2, default="IN")
    subtotal_minor = models.PositiveBigIntegerField(default=0)
    discount_minor = models.PositiveBigIntegerField(default=0)
    tax_minor = models.PositiveBigIntegerField(default=0)
    shipping_minor = models.PositiveBigIntegerField(default=0)
    grand_total_minor = models.PositiveBigIntegerField(default=0)
    coupon_code = models.CharField(max_length=64, blank=True)
    shipping_address_snapshot = models.JSONField(default=dict)
    billing_address_snapshot = models.JSONField(default=dict)
    saga_state = models.JSONField(default=dict, blank=True)

    class Meta:
        db_table = "orders_orders"
        ordering = ["-created_at"]


class OrderItem(TimeStampedModel):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    sku = models.CharField(max_length=100)
    product_name = models.CharField(max_length=255)
    size_label = models.CharField(max_length=50, blank=True)
    color_name = models.CharField(max_length=80, blank=True)
    quantity = models.PositiveIntegerField()
    unit_price_minor = models.PositiveBigIntegerField()
    tax_minor = models.PositiveBigIntegerField(default=0)
    discount_minor = models.PositiveBigIntegerField(default=0)
    line_total_minor = models.PositiveBigIntegerField()

    class Meta:
        db_table = "orders_items"


class OrderStatusHistory(TimeStampedModel):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="history")
    from_status = models.CharField(max_length=24, blank=True)
    to_status = models.CharField(max_length=24)
    note = models.TextField(blank=True)
    actor = models.CharField(max_length=120, default="system")

    class Meta:
        db_table = "orders_status_history"
        ordering = ["-created_at"]


class ReturnRequest(TimeStampedModel):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="return_requests")
    reason = models.CharField(max_length=255)
    status = models.CharField(max_length=32, default="REQUESTED")
    refund_amount_minor = models.PositiveBigIntegerField(default=0)

    class Meta:
        db_table = "orders_return_requests"
