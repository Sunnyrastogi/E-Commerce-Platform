import uuid

from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone
from django.utils.text import slugify

from catalog.models import (
    OutboxEvent,
    Product,
    ProductCategory,
    ProductCollection,
    ProductOption,
    ProductOptionValue,
    ProductTag,
    ProductVariant,
    VariantOptionValue,
    compute_combination_key,
)

ALLOWED_STATUS_TRANSITIONS: dict[str, set[str]] = {
    Product.Status.DRAFT: {Product.Status.REVIEW, Product.Status.ACTIVE, Product.Status.ARCHIVED},
    Product.Status.REVIEW: {Product.Status.DRAFT, Product.Status.ACTIVE, Product.Status.ARCHIVED},
    Product.Status.ACTIVE: {Product.Status.DRAFT, Product.Status.ARCHIVED},
    Product.Status.ARCHIVED: {Product.Status.DRAFT},
}


def emit_outbox_event(
    *,
    aggregate_type: str,
    aggregate_id: uuid.UUID,
    event_type: str,
    payload: dict,
    event_version: int = 1,
    idempotency_key: str | None = None,
) -> OutboxEvent:
    key = idempotency_key or f"{event_type}:v{event_version}:{aggregate_id}:{uuid.uuid4()}"
    return OutboxEvent.objects.create(
        aggregate_type=aggregate_type,
        aggregate_id=aggregate_id,
        event_type=event_type,
        event_version=event_version,
        idempotency_key=key,
        payload=payload,
    )


def _unique_product_slug(base_slug: str) -> str:
    slug = slugify(base_slug)[:260] or "product"
    candidate = slug
    counter = 1
    while Product.objects.filter(slug=candidate).exists():
        counter += 1
        candidate = f"{slug}-{counter}"
    return candidate


def validate_product_publishable(product: Product) -> None:
    """Ensure a product satisfies business integrity rules before becoming ACTIVE."""
    errors: dict[str, list[str]] = {}
    if not product.name.strip():
        errors["name"] = ["Product name is required to publish."]
    if not product.product_categories.exists():
        errors["categories"] = ["Assign at least one category before publishing."]

    active_variants = list(
        product.variants.filter(is_active=True).prefetch_related("option_values__option_value")
    )
    if not active_variants:
        errors["variants"] = ["Create at least one active variant before publishing."]
    else:
        seen_keys: set[str] = set()
        for variant in active_variants:
            if not variant.sku.strip():
                errors.setdefault("variants", []).append("Every active variant must have a SKU.")
            if variant.combination_key:
                if variant.combination_key in seen_keys:
                    errors.setdefault("variants", []).append(
                        f"Duplicate option combination detected on SKU '{variant.sku}'."
                    )
                seen_keys.add(variant.combination_key)

    if errors:
        raise ValidationError(errors)


@transaction.atomic
def transition_product_status(*, product: Product, new_status: str) -> Product:
    if new_status not in Product.Status.values:
        raise ValidationError({"status": f"Unsupported status '{new_status}'."})

    if product.status == new_status:
        return product

    allowed = ALLOWED_STATUS_TRANSITIONS.get(product.status, set())
    if new_status not in allowed:
        raise ValidationError(
            {
                "status": (
                    f"Cannot transition product from '{product.status}' to '{new_status}'."
                )
            }
        )

    if new_status == Product.Status.ACTIVE:
        validate_product_publishable(product)
        if not product.published_at:
            product.published_at = timezone.now()

    previous_status = product.status
    product.status = new_status
    product.save(update_fields=["status", "published_at", "updated_at"])

    emit_outbox_event(
        aggregate_type="Product",
        aggregate_id=product.id,
        event_type=f"catalog.product.{new_status.lower()}",
        payload={
            "product_id": str(product.id),
            "slug": product.slug,
            "previous_status": previous_status,
            "status": new_status,
            "published_at": product.published_at.isoformat() if product.published_at else None,
        },
    )
    return product


@transaction.atomic
def duplicate_product(*, product: Product, new_name: str | None = None) -> Product:
    """
    Deep-copy a product into a new DRAFT with its taxonomy links, options, values,
    and inactive/cloned variants with newly generated unique SKUs.
    """
    copy_name = new_name or f"{product.name} (Copy)"
    copy = Product.objects.create(
        name=copy_name,
        slug=_unique_product_slug(f"{product.slug}-copy"),
        short_description=product.short_description,
        description=product.description,
        status=Product.Status.DRAFT,
        brand=product.brand,
        gender=product.gender,
        product_type=product.product_type,
        fabric=product.fabric,
        material_composition=product.material_composition,
        pattern=product.pattern,
        fit_type=product.fit_type,
        neck_type=product.neck_type,
        sleeve_type=product.sleeve_type,
        occasion=product.occasion,
        season=product.season,
        care_instructions=product.care_instructions,
        country_of_origin=product.country_of_origin,
        manufacturer_info=product.manufacturer_info,
        extra_attributes=dict(product.extra_attributes),
        size_chart=product.size_chart,
        fit_guidance=product.fit_guidance,
        seo_title=product.seo_title,
        seo_description=product.seo_description,
        search_keywords=product.search_keywords,
    )

    for rel in product.product_categories.all():
        ProductCategory.objects.create(
            product=copy,
            category=rel.category,
            is_primary=rel.is_primary,
        )
    for rel in product.product_collections.all():
        ProductCollection.objects.create(
            product=copy,
            collection=rel.collection,
            sort_order=rel.sort_order,
        )
    for rel in product.product_tags.all():
        ProductTag.objects.create(product=copy, tag=rel.tag)

    option_map: dict[uuid.UUID, ProductOption] = {}
    value_map: dict[uuid.UUID, ProductOptionValue] = {}
    for option in product.options.prefetch_related("values"):
        new_option = ProductOption.objects.create(
            product=copy,
            name=option.name,
            code=option.code,
            option_type=option.option_type,
            display_order=option.display_order,
        )
        option_map[option.id] = new_option
        for val in option.values.all():
            new_val = ProductOptionValue.objects.create(
                option=new_option,
                value=val.value,
                code=val.code,
                display_order=val.display_order,
                hex_color=val.hex_color,
                swatch_object_key=val.swatch_object_key,
                source_template_value=val.source_template_value,
            )
            value_map[val.id] = new_val

    suffix = uuid.uuid4().hex[:6].upper()
    for variant in product.variants.prefetch_related("option_values"):
        old_value_ids = list(variant.option_values.values_list("option_value_id", flat=True))
        new_values = [value_map[vid] for vid in old_value_ids if vid in value_map]
        new_key = compute_combination_key([v.id for v in new_values])
        new_variant = ProductVariant.objects.create(
            product=copy,
            sku=f"{variant.sku[:88]}-COPY-{suffix}",
            barcode="",
            combination_key=new_key,
            is_active=variant.is_active,
        )
        for new_val in new_values:
            VariantOptionValue.objects.create(
                variant=new_variant,
                option=new_val.option,
                option_value=new_val,
            )

    emit_outbox_event(
        aggregate_type="Product",
        aggregate_id=copy.id,
        event_type="catalog.product.duplicated",
        payload={"product_id": str(copy.id), "source_product_id": str(product.id)},
    )
    return copy
