from django.db import models
from django.db.models import Q

from .base import TimeStampedModel
from .category import Category


class Product(TimeStampedModel):
    """
    Core fashion catalog product.
    Intentionally excludes pricing and inventory quantities owned by separate services.
    """

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        REVIEW = "REVIEW", "In Review"
        ACTIVE = "ACTIVE", "Active"
        ARCHIVED = "ARCHIVED", "Archived"

    class Gender(models.TextChoices):
        MEN = "MEN", "Men"
        WOMEN = "WOMEN", "Women"
        UNISEX = "UNISEX", "Unisex"
        KIDS = "KIDS", "Kids"

    name = models.CharField(max_length=255)
    slug = models.SlugField(max_length=280, unique=True)
    short_description = models.CharField(max_length=500, blank=True)
    description = models.TextField(blank=True)

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT,
    )

    brand = models.ForeignKey(
        "catalog.Brand",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="products",
    )
    gender = models.CharField(
        max_length=20,
        choices=Gender.choices,
        default=Gender.UNISEX,
    )
    product_type = models.CharField(max_length=100, blank=True)

    categories = models.ManyToManyField(
        Category,
        through="ProductCategory",
        related_name="products",
    )
    collections = models.ManyToManyField(
        "catalog.Collection",
        through="catalog.ProductCollection",
        related_name="products",
    )
    tags = models.ManyToManyField(
        "catalog.Tag",
        through="catalog.ProductTag",
        related_name="products",
    )

    # Apparel & merchandising attributes (typed columns for fast filtering & faceting).
    fabric = models.CharField(max_length=120, blank=True)
    material_composition = models.CharField(max_length=255, blank=True)
    pattern = models.CharField(max_length=100, blank=True)
    fit_type = models.CharField(max_length=100, blank=True)
    neck_type = models.CharField(max_length=100, blank=True)
    sleeve_type = models.CharField(max_length=100, blank=True)
    occasion = models.CharField(max_length=120, blank=True)
    season = models.CharField(max_length=80, blank=True)
    care_instructions = models.TextField(blank=True)
    country_of_origin = models.CharField(max_length=100, blank=True)
    manufacturer_info = models.TextField(blank=True)
    extra_attributes = models.JSONField(default=dict, blank=True)

    # Product-level size chart override and fit guidance.
    size_chart = models.ForeignKey(
        "catalog.SizeChart",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="products",
    )
    fit_guidance = models.TextField(blank=True)

    # SEO & discovery metadata.
    seo_title = models.CharField(max_length=255, blank=True)
    seo_description = models.CharField(max_length=500, blank=True)
    search_keywords = models.TextField(blank=True)

    # Lifecycle timestamps.
    scheduled_publish_at = models.DateTimeField(null=True, blank=True)
    published_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "catalog_products"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status", "created_at"]),
            models.Index(fields=["status", "gender", "created_at"]),
            models.Index(fields=["brand", "status"]),
            models.Index(fields=["product_type", "status"]),
            models.Index(fields=["scheduled_publish_at"]),
        ]

    def __str__(self) -> str:
        return self.name


class ProductCategory(TimeStampedModel):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="product_categories",
    )
    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name="category_products",
    )
    is_primary = models.BooleanField(default=False)

    class Meta:
        db_table = "catalog_product_categories"
        verbose_name_plural = "product categories"
        constraints = [
            models.UniqueConstraint(
                fields=["product", "category"],
                name="unique_product_category",
            ),
            models.UniqueConstraint(
                fields=["product"],
                condition=Q(is_primary=True),
                name="unique_primary_category_per_product",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.product.name} - {self.category.name}"
