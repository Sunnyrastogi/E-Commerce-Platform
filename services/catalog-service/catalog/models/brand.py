from django.db import models
from django.db.models.functions import Lower

from .base import TimeStampedModel


class Brand(TimeStampedModel):
    """Represents a fashion brand or private label in the catalog."""

    name = models.CharField(max_length=150)
    slug = models.SlugField(max_length=180, unique=True)
    description = models.TextField(blank=True)
    logo_object_key = models.CharField(max_length=512, blank=True)
    website_url = models.URLField(blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "catalog_brands"
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                Lower("name"),
                name="unique_brand_name_ci",
            ),
        ]
        indexes = [
            models.Index(fields=["is_active", "name"]),
        ]

    def __str__(self) -> str:
        return self.name
