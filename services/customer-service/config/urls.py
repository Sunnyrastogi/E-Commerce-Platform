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

from customers.models import CustomerAddress, CustomerProfile


class CustomerAddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomerAddress
        fields = "__all__"


class CustomerProfileSerializer(serializers.ModelSerializer):
    addresses = CustomerAddressSerializer(many=True, read_only=True)

    class Meta:
        model = CustomerProfile
        fields = "__all__"


class HealthLiveView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        return Response({"service": "customer-service", "status": "ok"})


class HealthReadyView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        return Response({"service": "customer-service", "status": "ready"})


class CustomerProfileViewSet(viewsets.ModelViewSet):
    serializer_class = CustomerProfileSerializer

    def get_queryset(self):
        qs = CustomerProfile.objects.prefetch_related("addresses").all()
        claims = getattr(self.request, "jwt_claims", None) or {}
        roles = set(claims.get("roles") or [])
        if roles & {"SUPER_ADMIN", "ADMIN", "CUSTOMER_SUPPORT", "ANALYST"}:
            return qs
        if self.request.user and self.request.user.is_staff:
            return qs
        sub = claims.get("sub")
        return qs.filter(user_id=sub) if sub else qs.none()


class CustomerAddressViewSet(viewsets.ModelViewSet):
    serializer_class = CustomerAddressSerializer

    def get_queryset(self):
        qs = CustomerAddress.objects.select_related("customer").all()
        claims = getattr(self.request, "jwt_claims", None) or {}
        roles = set(claims.get("roles") or [])
        if roles & {"SUPER_ADMIN", "ADMIN", "CUSTOMER_SUPPORT"}:
            return qs
        if self.request.user and self.request.user.is_staff:
            return qs
        sub = claims.get("sub")
        return qs.filter(customer__user_id=sub) if sub else qs.none()


router = DefaultRouter()
router.register("profiles", CustomerProfileViewSet, basename="customer-profile")
router.register("addresses", CustomerAddressViewSet, basename="customer-address")

urlpatterns = [
    path("health/live/", HealthLiveView.as_view()),
    path("health/ready/", HealthReadyView.as_view()),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/v1/customers/", include(router.urls)),
]
