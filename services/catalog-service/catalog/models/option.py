from django.core.validators import RegexValidator
from django.db import models
from django.db.models.functions import Lower

from .base import TimeStampedModel
from .product import Product

hex_color_validator = RegexValidator(
    regex=r"^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$",
    message="Hex colour must be in #RGB or #RRGGBB format (for example, #111111).",
)


class ProductOption(TimeStampedModel):
    class OptionType(models.TextChoices):
        SIZE = "SIZE", "Size"
        COLOR = "COLOR", "Colour"
        TEXT = "TEXT", "Text"
        CUSTOM = "CUSTOM", "Custom"

    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="options",
    )
    name = models.CharField(max_length=100)
    code = models.SlugField(max_length=100, blank=True, default="")
    option_type = models.CharField(
        max_length=20,
        choices=OptionType.choices,
        default=OptionType.TEXT,
    )
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "catalog_product_options"
        ordering = ["display_order", "name"]
        constraints = [
            models.UniqueConstraint(
                fields=["product", "name"],
                name="unique_product_option_name",
            ),
            models.UniqueConstraint(
                Lower("name"),
                "product",
                name="unique_product_option_name_ci",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.product.name} - {self.name}"


class ProductOptionValue(TimeStampedModel):
    option = models.ForeignKey(
        ProductOption,
        on_delete=models.CASCADE,
        related_name="values",
    )
    value = models.CharField(max_length=100)
    code = models.SlugField(max_length=100, blank=True, default="")
    display_order = models.PositiveIntegerField(default=0)

    # Optional visual swatch metadata (used for colour options).
    hex_color = models.CharField(
        max_length=7,
        blank=True,
        validators=[hex_color_validator],
    )
    swatch_object_key = models.CharField(max_length=512, blank=True)

    # Optional origin link back to a reusable size template value.
    source_template_value = models.ForeignKey(
        "catalog.SizeTemplateValue",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="product_option_values",
    )

    class Meta:
        db_table = "catalog_product_option_values"
        ordering = ["display_order", "value"]
        constraints = [
            models.UniqueConstraint(
                fields=["option", "value"],
                name="unique_option_value",
            ),
            models.UniqueConstraint(
                Lower("value"),
                "option",
                name="unique_option_value_ci",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.option.name}: {self.value}"
