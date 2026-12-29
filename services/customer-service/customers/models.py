import uuid

from django.db import models


class TimeStampedModel(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class CustomerProfile(TimeStampedModel):
    user_id = models.UUIDField(unique=True)
    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=32, blank=True)
    preferred_currency = models.CharField(max_length=3, default="INR")
    preferred_country = models.CharField(max_length=2, default="IN")
    marketing_opt_in = models.BooleanField(default=False)

    class Meta:
        db_table = "customers_profiles"


class CustomerAddress(TimeStampedModel):
    customer = models.ForeignKey(CustomerProfile, on_delete=models.CASCADE, related_name="addresses")
    label = models.CharField(max_length=60, default="Home")
    recipient_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=32)
    line1 = models.CharField(max_length=255)
    line2 = models.CharField(max_length=255, blank=True)
    city = models.CharField(max_length=120)
    state_province = models.CharField(max_length=120)
    postal_code = models.CharField(max_length=32)
    country_code = models.CharField(max_length=2, default="IN")
    is_default_shipping = models.BooleanField(default=False)
    is_default_billing = models.BooleanField(default=False)

    class Meta:
        db_table = "customers_addresses"
