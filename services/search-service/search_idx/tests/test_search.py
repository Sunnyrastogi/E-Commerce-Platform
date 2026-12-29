import pytest
from rest_framework.test import APIClient

from search_idx.models import IndexedProduct


@pytest.mark.django_db
def test_search_and_popular_queries():
    import uuid

    IndexedProduct.objects.create(
        product_id=uuid.uuid4(),
        slug="monolith-tee",
        name="Monolith Heavyweight Tee",
        gender="UNISEX",
        fit_type="Oversized",
        fabric="Cotton",
        keywords="boxy streetwear tee",
    )
    client = APIClient()
    res = client.get("/api/v1/search/?q=heavyweight&fit=Oversized")
    assert res.status_code == 200
    assert res.data["count"] == 1
    assert res.data["popular"][0]["query"] == "heavyweight"
