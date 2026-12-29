from django.core.exceptions import ValidationError
from django.utils import timezone

from .models import Coupon, PriceEntry, PriceList, Promotion


def _compute_promo_discount(promo: Promotion, eligible_subtotal_minor: int) -> int:
    if eligible_subtotal_minor < promo.min_order_minor:
        return 0
    if promo.discount_type == Promotion.DiscountType.PERCENT:
        raw = (eligible_subtotal_minor * min(promo.discount_value, 100)) // 100
    else:
        raw = int(promo.discount_value)
    if promo.max_discount_minor is not None:
        raw = min(raw, promo.max_discount_minor)
    return min(raw, eligible_subtotal_minor)


def calculate_cart_quote(
    *,
    country_code: str,
    items: list[dict],
    coupon_code: str | None = None,
) -> dict:
    """
    Server-authoritative pricing calculation.
    Never trusts any price submitted by the client.
    """
    price_list = (
        PriceList.objects.filter(country_code=country_code.upper(), is_active=True)
        .order_by("-is_default")
        .first()
    )
    if price_list is None:
        raise ValidationError({"country_code": f"No active price list for '{country_code}'."})

    quoted_items: list[dict] = []
    subtotal_minor = 0
    mrp_total_minor = 0

    for req_item in items:
        sku = req_item["sku"]
        qty = int(req_item["quantity"])
        if qty <= 0:
            raise ValidationError({"quantity": f"Invalid quantity for SKU '{sku}'."})
        entry = PriceEntry.objects.filter(price_list=price_list, sku=sku).first()
        if entry is None:
            raise ValidationError({"sku": f"Price not configured for SKU '{sku}' in {price_list.code}."})

        unit_price = entry.effective_price_minor
        line_total = unit_price * qty
        subtotal_minor += line_total
        mrp_total_minor += entry.mrp_minor * qty
        quoted_items.append(
            {
                "sku": sku,
                "category_slug": entry.category_slug,
                "quantity": qty,
                "mrp_minor": entry.mrp_minor,
                "unit_price_minor": unit_price,
                "line_total_minor": line_total,
                "discount_percent": entry.discount_percent,
            }
        )

    now = timezone.now()
    discount_minor = 0
    applied_promotions: list[str] = []

    auto_promos = Promotion.objects.filter(
        is_active=True,
        is_automatic=True,
        starts_at__lte=now,
        ends_at__gte=now,
    )
    for promo in auto_promos:
        eligible = _eligible_subtotal(promo, quoted_items, subtotal_minor)
        amount = _compute_promo_discount(promo, eligible)
        if amount > 0:
            discount_minor += amount
            applied_promotions.append(promo.name)
            if not promo.is_stackable:
                break

    if coupon_code:
        coupon = (
            Coupon.objects.select_related("promotion")
            .filter(code__iexact=coupon_code.strip(), is_active=True)
            .first()
        )
        if coupon is None:
            raise ValidationError({"coupon_code": "Coupon code is invalid or inactive."})
        promo = coupon.promotion
        if not (promo.is_active and promo.starts_at <= now <= promo.ends_at):
            raise ValidationError({"coupon_code": "Coupon has expired."})
        if coupon.usage_limit is not None and coupon.usage_count >= coupon.usage_limit:
            raise ValidationError({"coupon_code": "Coupon usage limit reached."})
        if applied_promotions and not promo.is_stackable:
            raise ValidationError({"coupon_code": "Coupon cannot be stacked with active offers."})
        eligible = _eligible_subtotal(promo, quoted_items, subtotal_minor)
        coupon_disc = _compute_promo_discount(promo, eligible)
        if coupon_disc == 0:
            raise ValidationError({"coupon_code": "Order does not meet coupon minimum conditions."})
        discount_minor = min(discount_minor + coupon_disc, subtotal_minor)
        applied_promotions.append(f"COUPON:{coupon.code.upper()}")

    taxable_amount = max(subtotal_minor - discount_minor, 0)
    if price_list.is_tax_inclusive:
        tax_minor = round(
            taxable_amount * price_list.tax_rate_bps / (10000 + price_list.tax_rate_bps)
        )
        grand_total_minor = taxable_amount
    else:
        tax_minor = round(taxable_amount * price_list.tax_rate_bps / 10000)
        grand_total_minor = taxable_amount + tax_minor

    return {
        "price_list_code": price_list.code,
        "country_code": price_list.country_code,
        "currency": price_list.currency,
        "is_tax_inclusive": price_list.is_tax_inclusive,
        "mrp_total_minor": mrp_total_minor,
        "subtotal_minor": subtotal_minor,
        "discount_minor": discount_minor,
        "tax_minor": tax_minor,
        "grand_total_minor": grand_total_minor,
        "applied_promotions": applied_promotions,
        "items": quoted_items,
    }


def _eligible_subtotal(promo: Promotion, quoted_items: list[dict], subtotal_minor: int) -> int:
    if promo.scope == Promotion.Scope.CART:
        return subtotal_minor
    targets = set(promo.target_values or [])
    if promo.scope == Promotion.Scope.CATEGORY:
        return sum(i["line_total_minor"] for i in quoted_items if i["category_slug"] in targets)
    if promo.scope == Promotion.Scope.SKU:
        return sum(i["line_total_minor"] for i in quoted_items if i["sku"] in targets)
    return 0
