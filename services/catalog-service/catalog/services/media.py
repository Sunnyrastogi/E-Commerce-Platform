import hashlib
import hmac
import time
import uuid
from pathlib import PurePosixPath

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import transaction

from catalog.models import Product, ProductMedia, ProductOptionValue, ProductVariant

from .products import emit_outbox_event

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/avif"}
ALLOWED_VIDEO_TYPES = {"video/mp4", "video/webm", "video/quicktime"}
ALLOWED_MEDIA_TYPES = ALLOWED_IMAGE_TYPES | ALLOWED_VIDEO_TYPES

MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
MAX_VIDEO_SIZE_BYTES = 100 * 1024 * 1024  # 100 MB

MIME_TO_EXT = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/avif": ".avif",
    "video/mp4": ".mp4",
    "video/webm": ".webm",
    "video/quicktime": ".mov",
}


def build_media_url(object_key: str) -> str:
    """
    Compute public delivery URL from trusted CloudFront/CDN configuration.
    In local dev without a CDN domain, serve from Catalog's local media route
    so real uploaded and seeded assets render cleanly on Storefront & Admin.
    """
    cdn_base = getattr(settings, "CATALOG_MEDIA_CDN_URL", "").rstrip("/")
    if not cdn_base:
        public_base = getattr(settings, "CATALOG_PUBLIC_BASE_URL", "http://127.0.0.1:8001").rstrip(
            "/"
        )
        return f"{public_base}/media-local/{object_key.lstrip('/')}"
    return f"{cdn_base}/{object_key.lstrip('/')}"


def _get_s3_client():
    """Lazily construct a boto3 S3 client when CATALOG_S3_ENABLED=true."""
    import boto3

    endpoint = getattr(settings, "CATALOG_S3_ENDPOINT_URL", "") or None
    return boto3.client("s3", endpoint_url=endpoint)


def _build_signed_upload_url(*, bucket: str, object_key: str, content_type: str, max_bytes: int):
    """
    Generate a presigned PUT upload URL.
    - When CATALOG_S3_ENABLED=true (AWS S3 or LocalStack), uses boto3 generate_presigned_url.
    - In zero-config local dev, returns a signed PUT URL pointing at Catalog's /media-local/
      endpoint so Admin uploads work end-to-end immediately and render on Storefront.
    """
    expires_at = int(time.time()) + 900  # 15 minutes
    if getattr(settings, "CATALOG_S3_ENABLED", False):
        client = _get_s3_client()
        upload_url = client.generate_presigned_url(
            "put_object",
            Params={
                "Bucket": bucket,
                "Key": object_key,
                "ContentType": content_type,
            },
            ExpiresIn=900,
        )
        return upload_url, expires_at

    signing_secret = settings.SECRET_KEY.encode("utf-8")
    message = f"{bucket}:{object_key}:{content_type}:{max_bytes}:{expires_at}".encode()
    signature = hmac.new(signing_secret, message, hashlib.sha256).hexdigest()
    public_base = getattr(settings, "CATALOG_PUBLIC_BASE_URL", "http://127.0.0.1:8001").rstrip("/")
    upload_url = f"{public_base}/media-local/{object_key}?expires={expires_at}&sig={signature}"
    return upload_url, expires_at


def verify_uploaded_object_exists(*, bucket: str, object_key: str) -> int | None:
    """
    Verify object presence & real size in S3 when CATALOG_S3_ENABLED=true.
    Returns content length in bytes, or None when using local adapter without remote check.
    """
    if not getattr(settings, "CATALOG_S3_ENABLED", False):
        return None
    client = _get_s3_client()
    head = client.head_object(Bucket=bucket, Key=object_key)
    return int(head["ContentLength"])


def _sanitize_object_key(*, product: Product, filename: str, content_type: str) -> str:
    ext = MIME_TO_EXT[content_type]
    stem = PurePosixPath(filename).stem.lower()
    safe_stem = "".join(ch if ch.isalnum() or ch in "-_" else "-" for ch in stem).strip("-")[:48]
    safe_stem = safe_stem or "asset"
    token = uuid.uuid4().hex[:12]
    return f"catalog/products/{product.id}/{token}-{safe_stem}{ext}"


@transaction.atomic
def initiate_media_upload(
    *,
    product: Product,
    filename: str,
    content_type: str,
    file_size: int,
    role: str = ProductMedia.Role.FRONT,
    option_value: ProductOptionValue | None = None,
    variant: ProductVariant | None = None,
    alt_text: str = "",
    sort_order: int = 0,
    is_primary: bool = False,
) -> tuple[ProductMedia, dict]:
    """
    Validate file constraints, create a PENDING ProductMedia record with a server-owned
    S3 object key, and return presigned upload instructions. Never accepts client URLs.
    """
    if content_type not in ALLOWED_MEDIA_TYPES:
        raise ValidationError(
            {"content_type": f"Unsupported file type '{content_type}'."}
        )

    is_video = content_type in ALLOWED_VIDEO_TYPES
    media_type = ProductMedia.MediaType.VIDEO if is_video else ProductMedia.MediaType.IMAGE
    max_bytes = MAX_VIDEO_SIZE_BYTES if is_video else MAX_IMAGE_SIZE_BYTES

    if file_size <= 0 or file_size > max_bytes:
        raise ValidationError(
            {
                "file_size": (
                    f"File size must be between 1 byte and {max_bytes // (1024 * 1024)} MB."
                )
            }
        )

    bucket = getattr(settings, "CATALOG_MEDIA_BUCKET", "ecommerce-catalog-media-dev")
    object_key = _sanitize_object_key(
        product=product,
        filename=filename,
        content_type=content_type,
    )

    if is_primary:
        _clear_existing_primary(product=product, option_value=option_value, variant=variant)

    media = ProductMedia(
        product=product,
        option_value=option_value,
        variant=variant,
        media_type=media_type,
        role=ProductMedia.Role.VIDEO if is_video and role == ProductMedia.Role.FRONT else role,
        upload_status=ProductMedia.UploadStatus.PENDING,
        storage_bucket=bucket,
        object_key=object_key,
        content_type=content_type,
        file_size=file_size,
        alt_text=alt_text,
        sort_order=sort_order,
        is_primary=is_primary,
    )
    media.full_clean()
    media.save()

    upload_url, expires_at = _build_signed_upload_url(
        bucket=bucket,
        object_key=object_key,
        content_type=content_type,
        max_bytes=max_bytes,
    )
    return media, {
        "method": "PUT",
        "upload_url": upload_url,
        "expires_at": expires_at,
        "required_headers": {"Content-Type": content_type},
        "object_key": object_key,
        "bucket": bucket,
    }


def _clear_existing_primary(
    *,
    product: Product,
    option_value: ProductOptionValue | None,
    variant: ProductVariant | None,
    exclude_id: uuid.UUID | None = None,
) -> None:
    qs = ProductMedia.objects.filter(product=product, is_primary=True).exclude(
        upload_status=ProductMedia.UploadStatus.DELETED
    )
    if variant is not None:
        qs = qs.filter(variant=variant)
    elif option_value is not None:
        qs = qs.filter(option_value=option_value, variant__isnull=True)
    else:
        qs = qs.filter(option_value__isnull=True, variant__isnull=True)
    if exclude_id is not None:
        qs = qs.exclude(id=exclude_id)
    qs.update(is_primary=False)


@transaction.atomic
def complete_media_upload(
    *,
    media: ProductMedia,
    verified_file_size: int | None = None,
    width: int | None = None,
    height: int | None = None,
    duration_seconds: int | None = None,
    checksum_sha256: str = "",
) -> ProductMedia:
    """
    Transition a PENDING upload to READY after verifying object metadata.
    Idempotent if called repeatedly on an already READY media record.
    """
    if media.upload_status == ProductMedia.UploadStatus.READY:
        return media
    if media.upload_status == ProductMedia.UploadStatus.DELETED:
        raise ValidationError({"upload_status": "Deleted media cannot be completed."})

    s3_verified_size = verify_uploaded_object_exists(
        bucket=media.storage_bucket,
        object_key=media.object_key,
    )
    effective_size = s3_verified_size if s3_verified_size is not None else verified_file_size

    if effective_size is not None:
        max_bytes = (
            MAX_VIDEO_SIZE_BYTES
            if media.media_type == ProductMedia.MediaType.VIDEO
            else MAX_IMAGE_SIZE_BYTES
        )
        if effective_size <= 0 or effective_size > max_bytes:
            media.upload_status = ProductMedia.UploadStatus.FAILED
            media.save(update_fields=["upload_status", "updated_at"])
            raise ValidationError({"file_size": "Uploaded object failed size verification."})
        media.file_size = effective_size

    media.width = width
    media.height = height
    if media.media_type == ProductMedia.MediaType.VIDEO:
        media.duration_seconds = duration_seconds
    media.checksum_sha256 = checksum_sha256
    media.upload_status = ProductMedia.UploadStatus.READY
    media.full_clean()
    media.save()

    emit_outbox_event(
        aggregate_type="ProductMedia",
        aggregate_id=media.id,
        event_type="catalog.media.ready",
        payload={
            "media_id": str(media.id),
            "product_id": str(media.product_id),
            "object_key": media.object_key,
            "media_type": media.media_type,
        },
    )
    return media


@transaction.atomic
def set_primary_media(*, media: ProductMedia) -> ProductMedia:
    if media.upload_status == ProductMedia.UploadStatus.DELETED:
        raise ValidationError({"media": "Cannot mark deleted media as primary."})
    _clear_existing_primary(
        product=media.product,
        option_value=media.option_value,
        variant=media.variant,
        exclude_id=media.id,
    )
    media.is_primary = True
    media.save(update_fields=["is_primary", "updated_at"])
    return media


@transaction.atomic
def soft_delete_media(*, media: ProductMedia) -> ProductMedia:
    media.upload_status = ProductMedia.UploadStatus.DELETED
    media.is_primary = False
    media.save(update_fields=["upload_status", "is_primary", "updated_at"])
    return media
