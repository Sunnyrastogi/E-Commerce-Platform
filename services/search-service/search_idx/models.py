import uuid

from django.db import models


class TimeStampedModel(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class IndexedProduct(TimeStampedModel):
    product_id = models.UUIDField(unique=True)
    slug = models.SlugField(max_length=280, unique=True)
    name = models.CharField(max_length=255)
    gender = models.CharField(max_length=20)
    category_slug = models.CharField(max_length=180, blank=True)
    fit_type = models.CharField(max_length=80, blank=True)
    fabric = models.CharField(max_length=120, blank=True)
    sizes = models.JSONField(default=list, blank=True)
    colors = models.JSONField(default=list, blank=True)
    price_minor_inr = models.PositiveBigIntegerField(default=0)
    keywords = models.TextField(blank=True)

    class Meta:
        db_table = "search_indexed_products"


class SearchQueryLog(TimeStampedModel):
    query = models.CharField(max_length=255, db_index=True)
    result_count = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "search_query_logs"
