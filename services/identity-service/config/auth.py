import base64
import hashlib
import hmac
import json
import time

from django.conf import settings
from django.core.exceptions import ValidationError
from rest_framework.permissions import SAFE_METHODS, BasePermission

ADMIN_ROLES = {
    "SUPER_ADMIN",
    "ADMIN",
    "PRODUCT_MANAGER",
    "INVENTORY_MANAGER",
    "ORDER_MANAGER",
    "MARKETING_MANAGER",
    "CUSTOMER_SUPPORT",
    "ANALYST",
}


def verify_hs256_jwt(token: str) -> dict:
    parts = token.split(".")
    if len(parts) != 3:
        raise ValidationError("Malformed JWT token.")
    header, payload, sig = parts
    secret = getattr(settings, "IDENTITY_JWT_SECRET", settings.SECRET_KEY).encode("utf-8")
    expected_raw = hmac.new(
        secret,
        f"{header}.{payload}".encode("ascii"),
        hashlib.sha256,
    ).digest()
    expected = base64.urlsafe_b64encode(expected_raw).rstrip(b"=").decode("ascii")
    if not hmac.compare_digest(expected, sig):
        raise ValidationError("Invalid JWT signature.")
    padded = payload + "=" * (-len(payload) % 4)
    claims = json.loads(base64.urlsafe_b64decode(padded.encode("ascii")).decode("utf-8"))
    if claims.get("exp", 0) < int(time.time()):
        raise ValidationError("JWT token expired.")
    return claims


def extract_verified_claims(request) -> dict | None:
    auth_header = request.headers.get("Authorization", "")
    token = ""
    if auth_header.startswith("Bearer "):
        token = auth_header[7:].strip()
    elif cookie_token := request.COOKIES.get("ks_session"):
        token = cookie_token
    if not token:
        return None
    try:
        claims = verify_hs256_jwt(token)
        request.jwt_claims = claims
        return claims
    except (ValidationError, ValueError, KeyError):
        return None


class IsAuthenticatedJWT(BasePermission):
    """Allows any authenticated Django user or verified identity-service JWT."""

    def has_permission(self, request, view) -> bool:
        user = getattr(request, "user", None)
        if user and user.is_authenticated:
            return True
        return extract_verified_claims(request) is not None


class IsAdminJWT(BasePermission):
    """Allows Django staff/superuser or verified JWT carrying an admin RBAC role."""

    def has_permission(self, request, view) -> bool:
        user = getattr(request, "user", None)
        if user and user.is_authenticated and (user.is_staff or user.is_superuser):
            return True
        claims = extract_verified_claims(request)
        if claims:
            return bool(set(claims.get("roles") or []) & ADMIN_ROLES)
        return False


class IsAdminJWTOrReadOnly(IsAdminJWT):
    def has_permission(self, request, view) -> bool:
        if request.method in SAFE_METHODS:
            return True
        return super().has_permission(request, view)
