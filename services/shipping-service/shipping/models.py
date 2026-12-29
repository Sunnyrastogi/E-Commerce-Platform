import uuid

from django.db import models


class TimeStampedModel(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class ShippingRateRule(TimeStampedModel):
    country_code = models.CharField(max_length=2)
    carrier = models.CharField(max_length=40)  # SHIPROCKET, DHL, FEDEX
    service_name = models.CharField(max_length=80)
    currency = models.CharField(max_length=3)
    rate_minor = models.PositiveBigIntegerField()
    free_shipping_threshold_minor = models.PositiveBigIntegerField(null=True, blank=True)
    estimated_days_min = models.PositiveIntegerField(default=3)
    estimated_days_max = models.PositiveIntegerField(default=7)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "shipping_rate_rules"


class Shipment(TimeStampedModel):
    order_number = models.CharField(max_length=40, db_index=True)
    carrier = models.CharField(max_length=40)
    tracking_number = models.CharField(max_length=120, unique=True)
    label_object_key = models.CharField(max_length=512, blank=True)
    status = models.CharField(max_length=32, default="CREATED")
    is_reverse_pickup = models.BooleanField(default=False)

    class Meta:
        db_table = "shipping_shipments"


class ShipmentTrackingEvent(TimeStampedModel):
    shipment = models.ForeignKey(Shipment, on_delete=models.CASCADE, related_name="events")
    status = models.CharField(max_length=64)
    location = models.CharField(max_length=150, blank=True)
    description = models.TextField(blank=True)

    class Meta:
        db_table = "shipping_tracking_events"
        ordering = ["-created_at"]
