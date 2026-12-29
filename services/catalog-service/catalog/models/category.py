from django.core.exceptions import ValidationError
from django.db import models

from .base import TimeStampedModel


class Category(TimeStampedModel):
    name = models.CharField(max_length=150)
    slug = models.SlugField(max_length=180, unique=True)

    description = models.TextField(blank=True)

    parent = models.ForeignKey(
        "self",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="children",
    )

    default_size_chart = models.ForeignKey(
        "catalog.SizeChart",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="default_for_categories",
    )

    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "catalog_categories"
        ordering = ["sort_order", "name"]
        verbose_name_plural = "categories"
        indexes = [
            models.Index(fields=["is_active", "sort_order"]),
        ]

    def clean(self) -> None:
        super().clean()
        if self.parent_id and self.parent_id == self.pk:
            raise ValidationError({"parent": "A category cannot be its own parent."})

        # Walk upward from the proposed parent to detect hierarchy cycles.
        ancestor = self.parent
        visited: set = {self.pk} if self.pk else set()
        while ancestor is not None:
            if ancestor.pk in visited:
                raise ValidationError({"parent": "Category hierarchy cannot contain a cycle."})
            visited.add(ancestor.pk)
            ancestor = ancestor.parent

    def __str__(self) -> str:
        return self.name
