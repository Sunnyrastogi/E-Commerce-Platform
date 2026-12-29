import uuid

from django.db import models
from django.db.models import Q
from django.utils import timezone


class TimeStampedModel(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class PriceList(TimeStampedModel):
    """Country and currency-specific price list (e.g., IN/INR, US/USD, GB/GBP, EU/EUR)."""

    name = models.CharField(max_length=120)
    code = models.SlugField(max_length=64, unique=True)
    country_code = models.CharField(max_length=2)
    currency = models.CharField(max_length=3)
    tax_rate_bps = models.PositiveIntegerField(default=0)  # e.g., 1200 = 12.00% GST
    is_tax_inclusive = models.BooleanField(default=True)
    is_default = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "pricing_price_lists"
        indexes = [models.Index(fields=["country_code", "currency", "is_active"])]


class PriceEntry(TimeStampedModel):
    """All monetary amounts are stored in integer minor units (e.g., paise / cents)."""

    price_list = models.ForeignKey(PriceList, on_delete=models.CASCADE, related_name="entries")
    sku = models.CharField(max_length=100)
    category_slug = models.CharField(max_length=180, blank=True)
    mrp_minor = models.PositiveBigIntegerField()
    selling_price_minor = models.PositiveBigIntegerField()
    sale_price_minor = models.PositiveBigIntegerField(null=True, blank=True)
    sale_starts_at = models.DateTimeField(null=True, blank=True)
    sale_ends_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "pricing_entries"
        constraints = [
            models.UniqueConstraint(fields=["price_list", "sku"], name="unique_sku_per_price_list"),
            models.CheckConstraint(
                condition=Q(selling_price_minor__lte=models.F("mrp_minor")),
                name="selling_lte_mrp",
            ),
        ]

    @property
    def effective_price_minor(self) -> int:
        now = timezone.now()
        if self.sale_price_minor is not None:
            starts_ok = self.sale_starts_at is None or self.sale_starts_at <= now
            ends_ok = self.sale_ends_at is None or self.sale_ends_at >= now
            if starts_ok and ends_ok:
                return min(self.sale_price_minor, self.selling_price_minor)
        return self.selling_price_minor

    @property
    def discount_percent(self) -> int:
        if self.mrp_minor <= 0:
            return 0
        diff = max(self.mrp_minor - self.effective_price_minor, 0)
        return round((diff / self.mrp_minor) * 100)


class Promotion(TimeStampedModel):
    class DiscountType(models.TextChoices):
        PERCENT = "PERCENT", "Percentage"
        FIXED_MINOR = "FIXED_MINOR", "Fixed Minor Units"

    class Scope(models.TextChoices):
        CART = "CART", "Whole Cart"
        CATEGORY = "CATEGORY", "Category"
        SKU = "SKU", "SKU List"

    name = models.CharField(max_length=150)
    discount_type = models.CharField(max_length=20, choices=DiscountType.choices)
    discount_value = models.PositiveBigIntegerField()  # bps for percent? No: whole % (1-90) or minor
    scope = models.CharField(max_length=20, choices=Scope.choices, default=Scope.CART)
    target_values = models.JSONField(default=list, blank=True)
    min_order_minor = models.PositiveBigIntegerField(default=0)
    max_discount_minor = models.PositiveBigIntegerField(null=True, blank=True)
    is_stackable = models.BooleanField(default=False)
    is_automatic = models.BooleanField(default=False)
    starts_at = models.DateTimeField()
    ends_at = models.DateTimeField()
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "pricing_promotions"


class Coupon(TimeStampedModel):
    code = models.CharField(max_length=64, unique=True)
    promotion = models.ForeignKey(Promotion, on_delete=models.CASCADE, related_name="coupons")
    usage_limit = models.PositiveIntegerField(null=True, blank=True)
    usage_count = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "pricing_coupons"
