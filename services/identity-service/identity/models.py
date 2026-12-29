import uuid

from django.db import models


class TimeStampedModel(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class Role(TimeStampedModel):
    class Code(models.TextChoices):
        CUSTOMER = "CUSTOMER", "Customer"
        SUPER_ADMIN = "SUPER_ADMIN", "Super Admin"
        ADMIN = "ADMIN", "Admin"
        PRODUCT_MANAGER = "PRODUCT_MANAGER", "Product Manager"
        INVENTORY_MANAGER = "INVENTORY_MANAGER", "Inventory Manager"
        ORDER_MANAGER = "ORDER_MANAGER", "Order Manager"
        MARKETING_MANAGER = "MARKETING_MANAGER", "Marketing Manager"
        CUSTOMER_SUPPORT = "CUSTOMER_SUPPORT", "Customer Support"
        ANALYST = "ANALYST", "Analyst"

    code = models.CharField(max_length=40, choices=Code.choices, unique=True)
    name = models.CharField(max_length=100)
    permissions = models.JSONField(default=list, blank=True)

    class Meta:
        db_table = "identity_roles"


class UserAccount(TimeStampedModel):
    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=150)
    password_hash = models.CharField(max_length=255)
    is_active = models.BooleanField(default=True)
    is_email_verified = models.BooleanField(default=False)
    mfa_enabled = models.BooleanField(default=False)
    mfa_secret = models.CharField(max_length=64, blank=True)
    last_login_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "identity_user_accounts"


class UserRole(TimeStampedModel):
    user = models.ForeignKey(UserAccount, on_delete=models.CASCADE, related_name="user_roles")
    role = models.ForeignKey(Role, on_delete=models.PROTECT, related_name="assigned_users")

    class Meta:
        db_table = "identity_user_roles"
        constraints = [models.UniqueConstraint(fields=["user", "role"], name="unique_user_role")]


class AdminInvitation(TimeStampedModel):
    email = models.EmailField()
    role = models.ForeignKey(Role, on_delete=models.PROTECT)
    token = models.CharField(max_length=128, unique=True)
    invited_by = models.CharField(max_length=150)
    expires_at = models.DateTimeField()
    accepted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "identity_admin_invitations"


class AuditLog(TimeStampedModel):
    actor_id = models.UUIDField(null=True, blank=True)
    actor_email = models.CharField(max_length=150, blank=True)
    action = models.CharField(max_length=120)
    target_type = models.CharField(max_length=100, blank=True)
    target_id = models.CharField(max_length=120, blank=True)
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        db_table = "identity_audit_logs"
        ordering = ["-created_at"]
