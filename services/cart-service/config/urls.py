from django.db import connection, transaction
from django.shortcuts import get_object_or_404
from django.urls import include, path
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from drf_spectacular.views import SpectacularAPIView
from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.routers import DefaultRouter
from rest_framework.views import APIView

from cart.models import Cart, CartItem, WishlistItem


class CartItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = CartItem
        fields = "__all__"


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)

    class Meta:
        model = Cart
        fields = [
            "id",
            "guest_token",
            "customer_id",
            "country_code",
            "currency",
            "coupon_code",
            "items",
        ]


class WishlistItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = WishlistItem
        fields = "__all__"


class MergeCartSerializer(serializers.Serializer):
    guest_token = serializers.CharField(max_length=128)
    customer_id = serializers.UUIDField()


class HealthLiveView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        return Response({"service": "cart-service", "status": "ok"})


class HealthReadyView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        return Response({"service": "cart-service", "status": "ready"})


class CartViewSet(viewsets.ModelViewSet):
    serializer_class = CartSerializer

    def get_queryset(self):
        qs = Cart.objects.prefetch_related("items").all()
        claims = getattr(self.request, "jwt_claims", None) or {}
        roles = set(claims.get("roles") or [])
        if roles & {"SUPER_ADMIN", "ADMIN"}:
            return qs
        sub = claims.get("sub")
        return qs.filter(customer_id=sub) if sub else qs.none()

    @action(detail=False, methods=["post"])
    @transaction.atomic
    def merge(self, request):
        """Merge a guest cart into a customer's cart upon login."""
        ser = MergeCartSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        guest = get_object_or_404(Cart, guest_token=ser.validated_data["guest_token"])
        customer_cart, _ = Cart.objects.get_or_create(
            customer_id=ser.validated_data["customer_id"],
            defaults={"country_code": guest.country_code, "currency": guest.currency},
        )
        for item in guest.items.all():
            existing = customer_cart.items.filter(sku=item.sku).first()
            if existing:
                existing.quantity += item.quantity
                existing.save(update_fields=["quantity", "updated_at"])
            else:
                item.cart = customer_cart
                item.save(update_fields=["cart", "updated_at"])
        guest.delete()
        return Response(CartSerializer(customer_cart).data, status=status.HTTP_200_OK)


class CartItemViewSet(viewsets.ModelViewSet):
    serializer_class = CartItemSerializer
    queryset = CartItem.objects.all()


class WishlistItemViewSet(viewsets.ModelViewSet):
    serializer_class = WishlistItemSerializer
    queryset = WishlistItem.objects.all()


router = DefaultRouter()
router.register("carts", CartViewSet, basename="cart")
router.register("items", CartItemViewSet, basename="cart-item")
router.register("wishlist", WishlistItemViewSet, basename="wishlist-item")

urlpatterns = [
    path("health/live/", HealthLiveView.as_view()),
    path("health/ready/", HealthReadyView.as_view()),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/v1/cart/", include(router.urls)),
]
