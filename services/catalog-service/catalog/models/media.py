from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Q

from .base import TimeStampedModel


class ProductMedia(TimeStampedModel):
    """
    Stores S3 object keys and metadata for product images and videos.
    Never stores raw binary files or untrusted client-supplied public URLs.
    """

    class MediaType(models.TextChoices):
        IMAGE = "IMAGE", "Image"
        VIDEO = "VIDEO", "Video"

    class Role(models.TextChoices):
        FRONT = "FRONT", "Front View"
        BACK = "BACK", "Back View"
        SIDE = "SIDE", "Side View"
        DETAIL = "DETAIL", "Detail Shot"
        LIFESTYLE = "LIFESTYLE", "Lifestyle"
        MODEL = "MODEL", "Model Shot"
        SWATCH = "SWATCH", "Colour Swatch"
        VIDEO = "VIDEO", "Product Video"
        OTHER = "OTHER", "Other"

    class UploadStatus(models.TextChoices):
        PENDING = "PENDING", "Pending Upload"
        READY = "READY", "Ready"
        FAILED = "FAILED", "Failed"
        DELETED = "DELETED", "Deleted"

    product = models.ForeignKey(
        "catalog.Product",
        on_delete=models.CASCADE,
        related_name="media",
    )
    option_value = models.ForeignKey(
        "catalog.ProductOptionValue",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="media",
    )
    variant = models.ForeignKey(
        "catalog.ProductVariant",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="media",
    )

    media_type = models.CharField(
        max_length=10,
        choices=MediaType.choices,
        default=MediaType.IMAGE,
    )
    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.FRONT,
    )
    upload_status = models.CharField(
        max_length=20,
        choices=UploadStatus.choices,
        default=UploadStatus.PENDING,
    )

    storage_bucket = models.CharField(max_length=128)
    object_key = models.CharField(max_length=512, unique=True)
    content_type = models.CharField(max_length=128)
    file_size = models.PositiveBigIntegerField(null=True, blank=True)
    width = models.PositiveIntegerField(null=True, blank=True)
    height = models.PositiveIntegerField(null=True, blank=True)
    duration_seconds = models.PositiveIntegerField(null=True, blank=True)
    checksum_sha256 = models.CharField(max_length=64, blank=True)

    alt_text = models.CharField(max_length=255, blank=True)
    sort_order = models.PositiveIntegerField(default=0)
    is_primary = models.BooleanField(default=False)

    class Meta:
        db_table = "catalog_product_media"
        ordering = ["sort_order", "created_at"]
        constraints = [
            models.CheckConstraint(
                condition=Q(file_size__isnull=True) | Q(file_size__gt=0),
                name="media_file_size_positive",
            ),
            models.CheckConstraint(
                condition=Q(duration_seconds__isnull=True) | Q(media_type="VIDEO"),
                name="media_duration_only_for_video",
            ),
            models.UniqueConstraint(
                fields=["product"],
                condition=Q(
                    is_primary=True,
                    option_value__isnull=True,
                    variant__isnull=True,
                )
                & ~Q(upload_status="DELETED"),
                name="unique_primary_product_media",
            ),
            models.UniqueConstraint(
                fields=["product", "option_value"],
                condition=Q(
                    is_primary=True,
                    option_value__isnull=False,
                    variant__isnull=True,
                )
                & ~Q(upload_status="DELETED"),
                name="unique_primary_option_value_media",
            ),
            models.UniqueConstraint(
                fields=["variant"],
                condition=Q(is_primary=True, variant__isnull=False)
                & ~Q(upload_status="DELETED"),
                name="unique_primary_variant_media",
            ),
        ]
        indexes = [
            models.Index(fields=["product", "upload_status", "sort_order"]),
            models.Index(fields=["option_value", "upload_status"]),
            models.Index(fields=["variant", "upload_status"]),
        ]

    def clean(self) -> None:
        super().clean()
        if self.option_value_id and self.product_id and (
            self.option_value.option.product_id != self.product_id
        ):
            raise ValidationError(
                {"option_value": "Option value must belong to the same product."}
            )
        if self.variant_id and self.product_id and self.variant.product_id != self.product_id:
            raise ValidationError({"variant": "Variant must belong to the same product."})
        if self.media_type == self.MediaType.VIDEO and self.role == self.Role.SWATCH:
            raise ValidationError({"role": "Swatch role is only valid for image media."})

    def __str__(self) -> str:
        return f"{self.product.name} - {self.role} ({self.object_key})"
