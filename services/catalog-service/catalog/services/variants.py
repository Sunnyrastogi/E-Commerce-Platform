from collections.abc import Iterable
from itertools import product as cartesian_product

from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils.text import slugify

from catalog.models import (
    Product,
    ProductOption,
    ProductOptionValue,
    ProductVariant,
    SizeTemplate,
    VariantOptionValue,
    compute_combination_key,
)

from .products import emit_outbox_event


@transaction.atomic
def apply_size_template_to_product(
    *,
    product: Product,
    template: SizeTemplate,
    option_name: str = "Size",
    selected_value_ids: Iterable[str] | None = None,
) -> ProductOption:
    """
    Copy ordered size values from a reusable SizeTemplate onto a product's own
    ProductOption so later template edits never mutate live historical products.
    """
    option, _ = ProductOption.objects.get_or_create(
        product=product,
        name=option_name,
        defaults={
            "code": slugify(option_name) or "size",
            "option_type": ProductOption.OptionType.SIZE,
            "display_order": 0,
        },
    )

    qs = template.values.filter(is_active=True).order_by("display_order", "label")
    if selected_value_ids is not None:
        id_set = {str(v) for v in selected_value_ids}
        qs = [v for v in qs if str(v.id) in id_set]

    for tv in qs:
        ProductOptionValue.objects.get_or_create(
            option=option,
            value=tv.label,
            defaults={
                "code": tv.code or slugify(tv.label),
                "display_order": tv.display_order,
                "source_template_value": tv,
            },
        )
    return option


@transaction.atomic
def generate_variant_matrix(
    *,
    product: Product,
    sku_prefix: str | None = None,
    excluded_combinations: Iterable[Iterable[str]] | None = None,
    option_ids: Iterable[str] | None = None,
) -> tuple[list[ProductVariant], list[ProductVariant]]:
    """
    Automatically generate all valid variant combinations across the product's options.
    Returns (created_variants, skipped_existing_variants).
    """
    options_qs = product.options.prefetch_related("values").order_by("display_order", "name")
    if option_ids is not None:
        options_qs = options_qs.filter(id__in=list(option_ids))

    options = [opt for opt in options_qs if opt.values.exists()]
    if not options:
        raise ValidationError(
            {"options": "Add at least one product option with values before generating variants."}
        )

    value_lists = [list(opt.values.all().order_by("display_order", "value")) for opt in options]
    excluded_keys = {
        compute_combination_key(combo) for combo in (excluded_combinations or [])
    }

    prefix = slugify(sku_prefix or product.slug).upper().replace("-", "")[:18] or "SKU"
    created: list[ProductVariant] = []
    skipped: list[ProductVariant] = []

    existing_by_key = {
        v.combination_key: v
        for v in product.variants.all()
        if v.combination_key
    }

    for combo in cartesian_product(*value_lists):
        combo_key = compute_combination_key([val.id for val in combo])
        if combo_key in excluded_keys:
            continue
        if combo_key in existing_by_key:
            skipped.append(existing_by_key[combo_key])
            continue

        suffix_parts = [
            (slugify(val.code or val.value).upper().replace("-", "")[:6] or "VAL")
            for val in combo
        ]
        base_sku = f"{prefix}-{'-'.join(suffix_parts)}"[:94]
        sku = base_sku
        counter = 1
        while ProductVariant.objects.filter(sku=sku).exists():
            counter += 1
            sku = f"{base_sku[:90]}-{counter}"

        variant = ProductVariant.objects.create(
            product=product,
            sku=sku,
            combination_key=combo_key,
            is_active=True,
        )
        for val in combo:
            selection = VariantOptionValue(
                variant=variant,
                option=val.option,
                option_value=val,
            )
            selection.full_clean()
            selection.save()

        existing_by_key[combo_key] = variant
        created.append(variant)

    if created:
        emit_outbox_event(
            aggregate_type="Product",
            aggregate_id=product.id,
            event_type="catalog.variants.generated",
            payload={
                "product_id": str(product.id),
                "created_count": len(created),
                "skus": [v.sku for v in created],
            },
        )

    return created, skipped
