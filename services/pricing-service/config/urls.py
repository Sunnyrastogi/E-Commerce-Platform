from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import connection
from django.urls import include, path
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from drf_spectacular.views import SpectacularAPIView
from rest_framework import serializers, status, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.routers import DefaultRouter
from rest_framework.views import APIView

from pricing.models import Coupon, PriceEntry, PriceList, Promotion
from pricing.services import calculate_cart_quote


class PriceListSerializer(serializers.ModelSerializer):
    class Meta:
        model = PriceList
        fields = [
            "id",
            "name",
            "code",
            "country_code",
            "currency",
            "tax_rate_bps",
            "is_tax_inclusive",
            "is_default",
            "is_active",
        ]


class PriceEntrySerializer(serializers.ModelSerializer):
    effective_price_minor = serializers.IntegerField(read_only=True)
    discount_percent = serializers.IntegerField(read_only=True)

    class Meta:
        model = PriceEntry
        fields = [
            "id",
            "price_list",
            "sku",
            "category_slug",
            "mrp_minor",
            "selling_price_minor",
            "sale_price_minor",
            "sale_starts_at",
            "sale_ends_at",
            "effective_price_minor",
            "discount_percent",
        ]


class PromotionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Promotion
        fields = "__all__"


class CouponSerializer(serializers.ModelSerializer):
    class Meta:
        model = Coupon
        fields = "__all__"


class QuoteItemSerializer(serializers.Serializer):
    sku = serializers.CharField(max_length=100)
    quantity = serializers.IntegerField(min_value=1)


class QuoteRequestSerializer(serializers.Serializer):
    country_code = serializers.CharField(max_length=2, default="IN")
    coupon_code = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    items = QuoteItemSerializer(many=True)


class HealthLiveView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        return Response({"service": "pricing-service", "status": "ok"})


class HealthReadyView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        return Response({"service": "pricing-service", "status": "ready"})


class QuoteView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(request=QuoteRequestSerializer, responses=OpenApiTypes.OBJECT)
    def post(self, request):
        ser = QuoteRequestSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        try:
            quote = calculate_cart_quote(**ser.validated_data)
        except DjangoValidationError as exc:
            return Response(exc.message_dict, status=status.HTTP_400_BAD_REQUEST)
        return Response(quote)


class PriceListViewSet(viewsets.ModelViewSet):
    serializer_class = PriceListSerializer
    queryset = PriceList.objects.all()


class PriceEntryViewSet(viewsets.ModelViewSet):
    serializer_class = PriceEntrySerializer
    queryset = PriceEntry.objects.select_related("price_list").all()


class PromotionViewSet(viewsets.ModelViewSet):
    serializer_class = PromotionSerializer
    queryset = Promotion.objects.all()


class CouponViewSet(viewsets.ModelViewSet):
    serializer_class = CouponSerializer
    queryset = Coupon.objects.select_related("promotion").all()


router = DefaultRouter()
router.register("price-lists", PriceListViewSet, basename="price-list")
router.register("entries", PriceEntryViewSet, basename="price-entry")
router.register("promotions", PromotionViewSet, basename="promotion")
router.register("coupons", CouponViewSet, basename="coupon")

urlpatterns = [
    path("health/live/", HealthLiveView.as_view()),
    path("health/ready/", HealthReadyView.as_view()),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/v1/pricing/quote/", QuoteView.as_view(), name="pricing-quote"),
    path("api/v1/pricing/", include(router.urls)),
]
