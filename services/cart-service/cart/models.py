import uuid

from django.db import models


class TimeStampedModel(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class Cart(TimeStampedModel):
    guest_token = models.CharField(max_length=128, blank=True, db_index=True)
    customer_id = models.UUIDField(null=True, blank=True, db_index=True)
    country_code = models.CharField(max_length=2, default="IN")
    currency = models.CharField(max_length=3, default="INR")
    coupon_code = models.CharField(max_length=64, blank=True)

    class Meta:
        db_table = "cart_carts"


class CartItem(TimeStampedModel):
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name="items")
    sku = models.CharField(max_length=100)
    product_slug = models.CharField(max_length=280)
    product_name = models.CharField(max_length=255)
    size_label = models.CharField(max_length=50, blank=True)
    color_name = models.CharField(max_length=80, blank=True)
    image_url = models.CharField(max_length=512, blank=True)
    quantity = models.PositiveIntegerField(default=1)

    class Meta:
        db_table = "cart_items"
        constraints = [
            models.UniqueConstraint(fields=["cart", "sku"], name="unique_sku_per_cart"),
        ]


class WishlistItem(TimeStampedModel):
    customer_id = models.UUIDField(db_index=True)
    sku = models.CharField(max_length=100)
    product_slug = models.CharField(max_length=280)
    product_name = models.CharField(max_length=255)
    image_url = models.CharField(max_length=512, blank=True)

    class Meta:
        db_table = "cart_wishlist_items"
        constraints = [
            models.UniqueConstraint(
                fields=["customer_id", "sku"], name="unique_wishlist_sku_per_customer"
            )
        ]
