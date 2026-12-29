from django.db import connection
from django.db.models import Count, Sum
from django.urls import path
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from drf_spectacular.views import SpectacularAPIView
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from config.auth import IsAdminJWT
from analytics.models import AnalyticsEvent


class AnalyticsEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = AnalyticsEvent
        fields = "__all__"


class HealthLiveView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        return Response({"service": "analytics-service", "status": "ok"})


class HealthReadyView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        return Response({"service": "analytics-service", "status": "ready"})


class EventIngestView(APIView):
    permission_classes = [IsAdminJWT]

    @extend_schema(request=AnalyticsEventSerializer, responses=AnalyticsEventSerializer)
    def post(self, request):
        ser = AnalyticsEventSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        ev = ser.save()
        return Response(AnalyticsEventSerializer(ev).data, status=status.HTTP_201_CREATED)


class DashboardSummaryView(APIView):
    permission_classes = [IsAdminJWT]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        orders = AnalyticsEvent.objects.filter(event_type="order.completed")
        agg = orders.aggregate(total_orders=Count("id"), total_revenue_minor=Sum("revenue_minor"))
        return Response(
            {
                "total_events": AnalyticsEvent.objects.count(),
                "total_orders": agg["total_orders"] or 0,
                "total_revenue_minor": agg["total_revenue_minor"] or 0,
            }
        )


urlpatterns = [
    path("health/live/", HealthLiveView.as_view()),
    path("health/ready/", HealthReadyView.as_view()),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/v1/analytics/events/", EventIngestView.as_view(), name="analytics-events"),
    path("api/v1/analytics/summary/", DashboardSummaryView.as_view(), name="analytics-summary"),
]
