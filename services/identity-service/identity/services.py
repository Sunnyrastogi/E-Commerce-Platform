import base64
import hashlib
import hmac
import json
import secrets
import struct
import time

from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone

from .models import AuditLog, Role, UserAccount, UserRole


def _b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def issue_access_token(user: UserAccount, ttl_seconds: int = 900) -> str:
    """Issue a signed HS256 JWT containing user ID and server-verified role codes."""
    header = _b64url(json.dumps({"alg": "HS256", "typ": "JWT"}).encode("utf-8"))
    roles = list(user.user_roles.select_related("role").values_list("role__code", flat=True))
    now = int(time.time())
    payload = _b64url(
        json.dumps(
            {
                "sub": str(user.id),
                "email": user.email,
                "roles": roles,
                "iat": now,
                "exp": now + ttl_seconds,
            }
        ).encode("utf-8")
    )
    signing_input = f"{header}.{payload}".encode("ascii")
    jwt_secret = getattr(settings, "IDENTITY_JWT_SECRET", settings.SECRET_KEY).encode("utf-8")
    sig = hmac.new(jwt_secret, signing_input, hashlib.sha256).digest()
    return f"{header}.{payload}.{_b64url(sig)}"


def verify_access_token(token: str) -> dict:
    parts = token.split(".")
    if len(parts) != 3:
        raise ValidationError({"token": "Malformed token."})
    header, payload, sig = parts
    jwt_secret = getattr(settings, "IDENTITY_JWT_SECRET", settings.SECRET_KEY).encode("utf-8")
    expected = _b64url(
        hmac.new(
            jwt_secret,
            f"{header}.{payload}".encode("ascii"),
            hashlib.sha256,
        ).digest()
    )
    if not hmac.compare_digest(expected, sig):
        raise ValidationError({"token": "Invalid token signature."})
    padded = payload + "=" * (-len(payload) % 4)
    claims = json.loads(base64.urlsafe_b64decode(padded.encode("ascii")).decode("utf-8"))
    if claims.get("exp", 0) < int(time.time()):
        raise ValidationError({"token": "Token expired."})
    return claims


def generate_totp_code(secret_b32: str, timestamp: int | None = None) -> str:
    key = base64.b32decode(secret_b32.upper() + "=" * (-len(secret_b32) % 8))
    counter = int((timestamp or time.time()) // 30)
    digest = hmac.new(key, struct.pack(">Q", counter), hashlib.sha1).digest()
    offset = digest[-1] & 0x0F
    code = (struct.unpack(">I", digest[offset : offset + 4])[0] & 0x7FFFFFFF) % 1_000_000
    return f"{code:06d}"


def verify_totp_code(secret_b32: str, code: str) -> bool:
    now = int(time.time())
    for drift in (-30, 0, 30):
        if hmac.compare_digest(generate_totp_code(secret_b32, now + drift), code.strip()):
            return True
    return False


@transaction.atomic
def register_user(*, email: str, full_name: str, password: str, role_code: str = Role.Code.CUSTOMER):
    normalized_email = email.strip().lower()
    if UserAccount.objects.filter(email=normalized_email).exists():
        raise ValidationError({"email": "Account with this email already exists."})
    role, _ = Role.objects.get_or_create(
        code=role_code,
        defaults={"name": role_code.replace("_", " ").title()},
    )
    user = UserAccount.objects.create(
        email=normalized_email,
        full_name=full_name.strip(),
        password_hash=make_password(password),
    )
    UserRole.objects.create(user=user, role=role)
    AuditLog.objects.create(
        actor_id=user.id,
        actor_email=user.email,
        action="identity.user.registered",
        target_type="UserAccount",
        target_id=str(user.id),
    )
    return user


def authenticate_user(*, email: str, password: str, mfa_code: str | None = None) -> tuple[UserAccount, str]:
    user = UserAccount.objects.filter(email=email.strip().lower(), is_active=True).first()
    if user is None or not check_password(password, user.password_hash):
        raise ValidationError({"credentials": "Invalid email or password."})
    if user.mfa_enabled:
        if not mfa_code or not verify_totp_code(user.mfa_secret, mfa_code):
            raise ValidationError({"mfa_code": "Valid 6-digit MFA code required."})
    user.last_login_at = timezone.now()
    user.save(update_fields=["last_login_at", "updated_at"])
    token = issue_access_token(user)
    AuditLog.objects.create(
        actor_id=user.id,
        actor_email=user.email,
        action="identity.user.logged_in",
    )
    return user, token


def enable_mfa(user: UserAccount) -> str:
    secret = base64.b32encode(secrets.token_bytes(20)).decode("ascii").rstrip("=")
    user.mfa_secret = secret
    user.mfa_enabled = True
    user.save(update_fields=["mfa_secret", "mfa_enabled", "updated_at"])
    AuditLog.objects.create(
        actor_id=user.id,
        actor_email=user.email,
        action="identity.mfa.enabled",
    )
    return secret
