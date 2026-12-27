from django.db import models

from .base import TimeStampedModel
from .product import Product


class ProductOption(TimeStampedModel):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="options",
    )

    name = models.CharField(max_length=100)
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "catalog_product_options"
        ordering = ["display_order", "name"]
        constraints = [
            models.UniqueConstraint(
                fields=["product", "name"],
                name="unique_product_option_name",
            ),
        ]

    def __str__(self):
        return f"{self.product.name} - {self.name}"


class ProductOptionValue(TimeStampedModel):
    option = models.ForeignKey(
        ProductOption,
        on_delete=models.CASCADE,
        related_name="values",
    )

    value = models.CharField(max_length=100)
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "catalog_product_option_values"
        ordering = ["display_order", "value"]
        constraints = [
            models.UniqueConstraint(
                fields=["option", "value"],
                name="unique_option_value",
            ),
        ]

    def __str__(self):
        return f"{self.option.name}: {self.value}"