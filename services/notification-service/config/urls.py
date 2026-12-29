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

from config.auth import IsAdminJWT
from notifications.models import NotificationLog, NotificationTemplate


class NotificationTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = NotificationTemplate
        fields = "__all__"


class NotificationLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = NotificationLog
        fields = "__all__"


class HealthLiveView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        return Response({"service": "notification-service", "status": "ok"})


class HealthReadyView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        return Response({"service": "notification-service", "status": "ready"})


class SendNotificationView(APIView):
    permission_classes = [IsAdminJWT]

    @extend_schema(responses=NotificationLogSerializer)
    def post(self, request):
        key = str(request.data["idempotency_key"])
        existing = NotificationLog.objects.filter(idempotency_key=key).first()
        if existing:
            return Response(NotificationLogSerializer(existing).data)
        tpl = NotificationTemplate.objects.filter(
            code=request.data["template_code"], is_active=True
        ).first()
        ctx = request.data.get("context", {})
        subject = tpl.subject.format(**ctx) if tpl else request.data["template_code"]
        body = tpl.body_template.format(**ctx) if tpl else str(ctx)
        log = NotificationLog.objects.create(
            idempotency_key=key,
            template_code=request.data["template_code"],
            recipient=request.data["recipient"],
            channel=request.data.get("channel", "EMAIL"),
            rendered_subject=subject,
            rendered_body=body,
            status="QUEUED",
        )
        return Response(NotificationLogSerializer(log).data, status=status.HTTP_201_CREATED)


class TemplateViewSet(viewsets.ModelViewSet):
    serializer_class = NotificationTemplateSerializer
    queryset = NotificationTemplate.objects.all()


router = DefaultRouter()
router.register("templates", TemplateViewSet, basename="notification-template")

urlpatterns = [
    path("health/live/", HealthLiveView.as_view()),
    path("health/ready/", HealthReadyView.as_view()),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/v1/notifications/send/", SendNotificationView.as_view(), name="notification-send"),
    path("api/v1/notifications/", include(router.urls)),
]
