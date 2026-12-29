import base64
import hashlib
import hmac
import json
import time
import uuid

import pytest
from django.conf import settings
from rest_framework.test import APIClient


def _jwt(sub, roles):
    h = base64.urlsafe_b64encode(b'{"alg":"HS256","typ":"JWT"}').rstrip(b"=").decode()
    p = base64.urlsafe_b64encode(
        json.dumps({"sub": str(sub), "roles": roles, "exp": int(time.time()) + 300}).encode()
    ).rstrip(b"=").decode()
    sig = hmac.new(settings.IDENTITY_JWT_SECRET.encode(), f"{h}.{p}".encode(), hashlib.sha256).digest()
    return f"{h}.{p}.{base64.urlsafe_b64encode(sig).rstrip(b'=').decode()}"


@pytest.mark.django_db
def test_customer_profile_ownership_isolation_and_jwt():
    client = APIClient()
    assert client.get("/api/v1/customers/profiles/").status_code in {401, 403}

    owner_id = str(uuid.uuid4())
    other_id = str(uuid.uuid4())
    owner_hdr = {"HTTP_AUTHORIZATION": f"Bearer {_jwt(owner_id, ['CUSTOMER'])}"}
    other_hdr = {"HTTP_AUTHORIZATION": f"Bearer {_jwt(other_id, ['CUSTOMER'])}"}

    prof = client.post(
        "/api/v1/customers/profiles/",
        {
            "user_id": owner_id,
            "email": "kabir@example.com",
            "full_name": "Kabir Nair",
            "preferred_currency": "GBP",
            "preferred_country": "GB",
        },
        format="json",
        **owner_hdr,
    )
    assert prof.status_code == 201

    # Another customer cannot view Kabir's profile (returns 404 via scoped queryset)
    assert client.get(f"/api/v1/customers/profiles/{prof.data['id']}/", **other_hdr).status_code == 404

    addr = client.post(
        "/api/v1/customers/addresses/",
        {
            "customer": prof.data["id"],
            "recipient_name": "Kabir Nair",
            "phone": "+44 20 7946 0958",
            "line1": "22 Shoreditch High St",
            "city": "London",
            "state_province": "Greater London",
            "postal_code": "E1 6PG",
            "country_code": "GB",
            "is_default_shipping": True,
        },
        format="json",
        **owner_hdr,
    )
    assert addr.status_code == 201
