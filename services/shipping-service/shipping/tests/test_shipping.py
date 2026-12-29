import pytest
from rest_framework.test import APIClient

from shipping.models import ShippingRateRule


@pytest.mark.django_db
def test_shipping_rate_quote_and_free_threshold():
    ShippingRateRule.objects.create(
        country_code="IN",
        carrier="SHIPROCKET",
        service_name="Express Air",
        currency="INR",
        rate_minor=9900,
        free_shipping_threshold_minor=199900,
        estimated_days_min=2,
        estimated_days_max=4,
    )
    client = APIClient()
    res = client.post(
        "/api/v1/shipping/quote/",
        {"country_code": "IN", "subtotal_minor": 249900},
        format="json",
    )
    assert res.status_code == 200
    assert res.data["options"][0]["rate_minor"] == 0
