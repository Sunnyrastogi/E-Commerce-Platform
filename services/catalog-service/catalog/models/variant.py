from collections.abc import Iterable
from uuid import UUID

from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Q

from .base import TimeStampedModel
from .option import ProductOption, ProductOptionValue
from .product import Product


def compute_combination_key(option_value_ids: Iterable[UUID | str]) -> str:
    """
    Build a deterministic canonical key from a variant's selected option value IDs.
    Sorting guarantees (Black, M) and (M, Black) always produce the same key.
    """
    normalized = sorted({str(value_id) for value_id in option_value_ids})
    return "|".join(normalized)


class ProductVariant(TimeStampedModel):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="variants",
    )
    sku = models.CharField(max_length=100, unique=True)
    barcode = models.CharField(max_length=100, blank=True)
    combination_key = models.CharField(max_length=512, blank=True, default="")
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "catalog_product_variants"
        constraints = [
            models.UniqueConstraint(
                fields=["barcode"],
                condition=~Q(barcode=""),
                name="unique_non_empty_variant_barcode",
            ),
            models.UniqueConstraint(
                fields=["product", "combination_key"],
                condition=~Q(combination_key=""),
                name="unique_product_variant_combination",
            ),
        ]
        indexes = [
            models.Index(fields=["product", "is_active"]),
        ]

    def __str__(self) -> str:
        return f"{self.product.name} - {self.sku}"


class VariantOptionValue(TimeStampedModel):
    variant = models.ForeignKey(
        ProductVariant,
        on_delete=models.CASCADE,
        related_name="option_values",
    )
    # Denormalized option FK allows a DB-level UNIQUE(variant, option) constraint
    # so a single variant can never carry two values for the same option (e.g. M and L).
    option = models.ForeignKey(
        ProductOption,
        on_delete=models.PROTECT,
        related_name="variant_selections",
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
            models.UniqueConstraint(
                fields=["variant", "option"],
                name="unique_variant_option",
            ),
        ]

    def _populate_option_from_value(self) -> None:
        if self.option_value_id and not self.option_id:
            self.option_id = self.option_value.option_id

    def full_clean(self, exclude=None, validate_unique=True, validate_constraints=True) -> None:
        # Populate the denormalized option FK before clean_fields() runs so callers
        # can instantiate VariantOptionValue(variant=..., option_value=...) safely.
        self._populate_option_from_value()
        super().full_clean(
            exclude=exclude,
            validate_unique=validate_unique,
            validate_constraints=validate_constraints,
        )

    def clean(self) -> None:
        super().clean()
        if not self.option_value_id:
            return
        self._populate_option_from_value()
        if self.option_value.option_id != self.option_id:
            raise ValidationError(
                {"option": "Option must match the option owning the selected option value."}
            )
        if self.variant_id and self.option_value.option.product_id != self.variant.product_id:
            raise ValidationError(
                {"option_value": "Option value must belong to the same product as the variant."}
            )

    def save(self, *args, **kwargs) -> None:
        self._populate_option_from_value()
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f"{self.variant.sku} - {self.option_value.value}"
