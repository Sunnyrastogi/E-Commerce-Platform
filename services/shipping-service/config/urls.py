from django.db import connection
from django.urls import include, path
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from drf_spectacular.views import SpectacularAPIView
from rest_framework import serializers, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.routers import DefaultRouter
from rest_framework.views import APIView

from shipping.models import Shipment, ShipmentTrackingEvent, ShippingRateRule


class ShippingRateRuleSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShippingRateRule
        fields = "__all__"


class TrackingEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShipmentTrackingEvent
        fields = "__all__"


class ShipmentSerializer(serializers.ModelSerializer):
    events = TrackingEventSerializer(many=True, read_only=True)

    class Meta:
        model = Shipment
        fields = "__all__"


class HealthLiveView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        return Response({"service": "shipping-service", "status": "ok"})


class HealthReadyView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        return Response({"service": "shipping-service", "status": "ready"})


class RateQuoteView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def post(self, request):
        country = str(request.data.get("country_code", "IN")).upper()
        subtotal = int(request.data.get("subtotal_minor", 0))
        rules = ShippingRateRule.objects.filter(country_code=country, is_active=True)
        options = []
        for rule in rules:
            free = (
                rule.free_shipping_threshold_minor is not None
                and subtotal >= rule.free_shipping_threshold_minor
            )
            options.append(
                {
                    "carrier": rule.carrier,
                    "service_name": rule.service_name,
                    "currency": rule.currency,
                    "rate_minor": 0 if free else rule.rate_minor,
                    "eta": f"{rule.estimated_days_min}-{rule.estimated_days_max} business days",
                }
            )
        return Response({"country_code": country, "options": options})


class ShippingRateRuleViewSet(viewsets.ModelViewSet):
    serializer_class = ShippingRateRuleSerializer
    queryset = ShippingRateRule.objects.all()


class ShipmentViewSet(viewsets.ModelViewSet):
    serializer_class = ShipmentSerializer
    queryset = Shipment.objects.prefetch_related("events").all()


router = DefaultRouter()
router.register("rates", ShippingRateRuleViewSet, basename="shipping-rate")
router.register("shipments", ShipmentViewSet, basename="shipment")

urlpatterns = [
    path("health/live/", HealthLiveView.as_view()),
    path("health/ready/", HealthReadyView.as_view()),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/v1/shipping/quote/", RateQuoteView.as_view(), name="shipping-quote"),
    path("api/v1/shipping/", include(router.urls)),
]
