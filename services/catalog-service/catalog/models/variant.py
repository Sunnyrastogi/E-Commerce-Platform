from django.db import models

from .base import TimeStampedModel
from .product import Product
from .option import ProductOptionValue


class ProductVariant(TimeStampedModel):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="variants",
    )

    sku = models.CharField(max_length=100, unique=True)
    barcode = models.CharField(max_length=100, blank=True)

    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "catalog_product_variants"
        indexes = [
            models.Index(fields=["product", "is_active"]),
        ]

    def __str__(self):
        return f"{self.product.name} - {self.sku}"


class VariantOptionValue(TimeStampedModel):
    variant = models.ForeignKey(
        ProductVariant,
        on_delete=models.CASCADE,
        related_name="option_values",
    )

    option_value = models.ForeignKey(
        ProductOptionValue,
        on_delete=models.PROTECT,
        related_name="variant_selections",
    )

    class Meta:
        db_table = "catalog_variant_option_values"
        constraints = [
            models.UniqueConstraint(
                fields=["variant", "option_value"],
                name="unique_variant_option_value",
            ),
        ]

    def __str__(self):
        return f"{self.variant.sku} - {self.option_value.value}"