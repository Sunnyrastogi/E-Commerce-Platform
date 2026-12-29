from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from pricing.models import Coupon, PriceEntry, PriceList, Promotion


@pytest.mark.django_db
def test_quote_computes_server_authoritative_inr_and_coupon():
    pl = PriceList.objects.create(
        name="India INR",
        code="in-inr",
        country_code="IN",
        currency="INR",
        tax_rate_bps=1200,
        is_tax_inclusive=True,
        is_default=True,
    )
    PriceEntry.objects.create(
        price_list=pl,
        sku="MNT-BLK-M",
        category_slug="oversized-tees",
        mrp_minor=199900,
        selling_price_minor=149900,
    )
    now = timezone.now()
    promo = Promotion.objects.create(
        name="Drop 10% Off",
        discount_type=Promotion.DiscountType.PERCENT,
        discount_value=10,
        scope=Promotion.Scope.CART,
        min_order_minor=100000,
        starts_at=now - timedelta(hours=1),
        ends_at=now + timedelta(days=7),
    )
    Coupon.objects.create(code="DROP10", promotion=promo)

    client = APIClient()
    res = client.post(
        "/api/v1/pricing/quote/",
        {
            "country_code": "IN",
            "coupon_code": "drop10",
            "items": [{"sku": "MNT-BLK-M", "quantity": 2}],
        },
        format="json",
    )
    assert res.status_code == 200
    assert res.data["currency"] == "INR"
    assert res.data["subtotal_minor"] == 299800
    assert res.data["discount_minor"] == 29980
    assert res.data["grand_total_minor"] == 269820
