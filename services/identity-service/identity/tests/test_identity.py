import pytest
from rest_framework.test import APIClient

from identity.models import Role
from identity.services import enable_mfa, generate_totp_code, register_user, verify_access_token


@pytest.mark.django_db
def test_register_login_jwt_and_mfa():
    client = APIClient()
    reg = client.post(
        "/api/v1/identity/register/",
        {"email": "aarya@example.com", "full_name": "Aarya Mehta", "password": "Password123!"},
        format="json",
    )
    assert reg.status_code == 201
    login = client.post(
        "/api/v1/identity/login/",
        {"email": "aarya@example.com", "password": "Password123!"},
        format="json",
    )
    assert login.status_code == 200
    claims = verify_access_token(login.data["access_token"])
    assert claims["roles"] == [Role.Code.CUSTOMER]

    admin_user = register_user(
        email="ops@kinetik.test",
        full_name="Ops Admin",
        password="StrongAdminPassword!",
        role_code=Role.Code.PRODUCT_MANAGER,
    )
    secret = enable_mfa(admin_user)
    no_mfa = client.post(
        "/api/v1/identity/login/",
        {"email": "ops@kinetik.test", "password": "StrongAdminPassword!"},
        format="json",
    )
    assert no_mfa.status_code == 401
    with_mfa = client.post(
        "/api/v1/identity/login/",
        {
            "email": "ops@kinetik.test",
            "password": "StrongAdminPassword!",
            "mfa_code": generate_totp_code(secret),
        },
        format="json",
    )
    assert with_mfa.status_code == 200
