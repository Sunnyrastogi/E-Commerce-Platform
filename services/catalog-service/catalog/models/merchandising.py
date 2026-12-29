from django.db import models
from django.db.models import F, Q
from django.db.models.functions import Lower

from .base import TimeStampedModel


class Collection(TimeStampedModel):
    """Curated merchandising collection (e.g., Summer Drop, Oversized Essentials)."""

    name = models.CharField(max_length=150)
    slug = models.SlugField(max_length=180, unique=True)
    description = models.TextField(blank=True)
    banner_object_key = models.CharField(max_length=512, blank=True)

    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)
    starts_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)

    seo_title = models.CharField(max_length=255, blank=True)
    seo_description = models.CharField(max_length=500, blank=True)

    class Meta:
        db_table = "catalog_collections"
        ordering = ["sort_order", "name"]
        constraints = [
            models.UniqueConstraint(
                Lower("name"),
                name="unique_collection_name_ci",
            ),
            models.CheckConstraint(
                condition=Q(starts_at__isnull=True)
                | Q(ends_at__isnull=True)
                | Q(ends_at__gt=F("starts_at")),
                name="collection_ends_after_starts",
            ),
        ]
        indexes = [
            models.Index(fields=["is_active", "sort_order"]),
        ]

    def __str__(self) -> str:
        return self.name


class ProductCollection(TimeStampedModel):
    product = models.ForeignKey(
        "catalog.Product",
        on_delete=models.CASCADE,
        related_name="product_collections",
    )
    collection = models.ForeignKey(
        Collection,
        on_delete=models.PROTECT,
        related_name="collection_products",
    )
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "catalog_product_collections"
        ordering = ["sort_order", "created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["product", "collection"],
                name="unique_product_collection",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.product.name} - {self.collection.name}"


class Tag(TimeStampedModel):
    """Flexible merchandising or discovery tag (e.g., graphic-tee, breathable, drop-2026)."""

    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=120, unique=True)

    class Meta:
        db_table = "catalog_tags"
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                Lower("name"),
                name="unique_tag_name_ci",
            ),
        ]

    def __str__(self) -> str:
        return self.name


class ProductTag(TimeStampedModel):
    product = models.ForeignKey(
        "catalog.Product",
        on_delete=models.CASCADE,
        related_name="product_tags",
    )
    tag = models.ForeignKey(
        Tag,
        on_delete=models.CASCADE,
        related_name="tag_products",
    )

    class Meta:
        db_table = "catalog_product_tags"
        constraints = [
            models.UniqueConstraint(
                fields=["product", "tag"],
                name="unique_product_tag",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.product.name} - {self.tag.name}"
