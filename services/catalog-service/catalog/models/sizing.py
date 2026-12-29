from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Q
from django.db.models.functions import Lower

from .base import TimeStampedModel


class SizeSystem(TimeStampedModel):
    """Defines a reusable sizing standard (e.g., Alpha Apparel, Numeric Waist, UK Footwear)."""

    class Kind(models.TextChoices):
        ALPHA = "ALPHA", "Alpha Apparel"
        NUMERIC = "NUMERIC", "Numeric Apparel"
        FOOTWEAR = "FOOTWEAR", "Footwear"
        ONE_SIZE = "ONE_SIZE", "One / Free Size"
        CUSTOM = "CUSTOM", "Custom"

    name = models.CharField(max_length=120)
    code = models.SlugField(max_length=120, unique=True)
    kind = models.CharField(max_length=20, choices=Kind.choices)
    region = models.CharField(max_length=20, default="GLOBAL")
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "catalog_size_systems"
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                Lower("name"),
                name="unique_size_system_name_ci",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.name} ({self.region})"


class SizeTemplate(TimeStampedModel):
    """Reusable ordered set of sizes that can be assigned to categories or applied to products."""

    system = models.ForeignKey(
        SizeSystem,
        on_delete=models.PROTECT,
        related_name="templates",
    )
    name = models.CharField(max_length=150)
    code = models.SlugField(max_length=150, unique=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "catalog_size_templates"
        ordering = ["name"]

    def __str__(self) -> str:
        return self.name


class SizeTemplateValue(TimeStampedModel):
    template = models.ForeignKey(
        SizeTemplate,
        on_delete=models.CASCADE,
        related_name="values",
    )
    label = models.CharField(max_length=50)
    code = models.SlugField(max_length=50)
    display_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "catalog_size_template_values"
        ordering = ["display_order", "label"]
        constraints = [
            models.UniqueConstraint(
                Lower("label"),
                "template",
                name="unique_template_value_label_ci",
            ),
            models.UniqueConstraint(
                fields=["template", "code"],
                name="unique_template_value_code",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.template.name}: {self.label}"


class CategorySizeTemplate(TimeStampedModel):
    """Associates configurable size templates with product categories."""

    category = models.ForeignKey(
        "catalog.Category",
        on_delete=models.PROTECT,
        related_name="category_size_templates",
    )
    template = models.ForeignKey(
        SizeTemplate,
        on_delete=models.PROTECT,
        related_name="category_assignments",
    )
    is_default = models.BooleanField(default=False)

    class Meta:
        db_table = "catalog_category_size_templates"
        constraints = [
            models.UniqueConstraint(
                fields=["category", "template"],
                name="unique_category_size_template",
            ),
            models.UniqueConstraint(
                fields=["category"],
                condition=Q(is_default=True),
                name="unique_default_size_template_per_category",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.category.name} -> {self.template.name}"


class SizeChart(TimeStampedModel):
    """Reusable measurement guide that can be attached to categories or overridden per product."""

    class Unit(models.TextChoices):
        CM = "CM", "Centimetres"
        IN = "IN", "Inches"

    name = models.CharField(max_length=150)
    code = models.SlugField(max_length=150, unique=True)
    size_system = models.ForeignKey(
        SizeSystem,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="size_charts",
    )
    unit = models.CharField(max_length=5, choices=Unit.choices, default=Unit.IN)
    # List of {"key": "chest", "label": "Chest"} definitions preserving column order.
    columns = models.JSONField(default=list, blank=True)
    measurement_notes = models.TextField(blank=True)
    fit_guidance = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "catalog_size_charts"
        ordering = ["name"]

    def clean(self) -> None:
        super().clean()
        if not isinstance(self.columns, list):
            raise ValidationError({"columns": "Columns must be a list of column definitions."})
        seen_keys: set[str] = set()
        for idx, col in enumerate(self.columns):
            if not isinstance(col, dict) or not col.get("key") or not col.get("label"):
                raise ValidationError(
                    {"columns": f"Column at index {idx} must include non-empty 'key' and 'label'."}
                )
            key = str(col["key"])
            if key in seen_keys:
                raise ValidationError({"columns": f"Duplicate column key '{key}'."})
            seen_keys.add(key)

    def __str__(self) -> str:
        return f"{self.name} ({self.unit})"


class SizeChartRow(TimeStampedModel):
    chart = models.ForeignKey(
        SizeChart,
        on_delete=models.CASCADE,
        related_name="rows",
    )
    size_label = models.CharField(max_length=50)
    display_order = models.PositiveIntegerField(default=0)
    # Maps measurement column keys (e.g. "chest", "length") to numeric values.
    measurements = models.JSONField(default=dict, blank=True)

    class Meta:
        db_table = "catalog_size_chart_rows"
        ordering = ["display_order", "size_label"]
        constraints = [
            models.UniqueConstraint(
                Lower("size_label"),
                "chart",
                name="unique_size_chart_row_label_ci",
            ),
        ]

    def clean(self) -> None:
        super().clean()
        if not isinstance(self.measurements, dict):
            raise ValidationError({"measurements": "Measurements must be a JSON object."})
        for key, value in self.measurements.items():
            if not isinstance(value, (int, float)) or isinstance(value, bool) or value <= 0:
                raise ValidationError(
                    {"measurements": f"Measurement '{key}' must be a positive number."}
                )
        if self.chart_id and self.chart.columns:
            allowed_keys = {str(col["key"]) for col in self.chart.columns if isinstance(col, dict)}
            unknown_keys = set(self.measurements.keys()) - allowed_keys
            if unknown_keys:
                raise ValidationError(
                    {
                        "measurements": (
                            f"Unknown measurement key(s): {', '.join(sorted(unknown_keys))}."
                        )
                    }
                )

    def __str__(self) -> str:
        return f"{self.chart.name} - {self.size_label}"
