from django.db import models

from .base import TimeStampedModel
from .category import Category


class Product(TimeStampedModel):

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        ACTIVE = "ACTIVE", "Active"
        ARCHIVED = "ARCHIVED", "Archived"

    name = models.CharField(max_length=255)
    slug = models.SlugField(max_length=280, unique=True)

    description = models.TextField(blank=True)

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT,
    )

    categories = models.ManyToManyField(
        Category,
        through="ProductCategory",
        related_name="products",
    )

    published_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "catalog_products"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status", "created_at"]),
        ]

    def __str__(self):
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

    class Meta:
        db_table = "catalog_product_categories"
        constraints = [
            models.UniqueConstraint(
                fields=["product", "category"],
                name="unique_product_category",
            ),
        ]

    def __str__(self):
        return f"{self.product.name} - {self.category.name}"