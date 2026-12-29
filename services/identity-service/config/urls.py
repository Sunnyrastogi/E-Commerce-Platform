from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import connection
from django.urls import path
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from drf_spectacular.views import SpectacularAPIView
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from config.auth import IsAdminJWT
from identity.models import AuditLog, Role, UserAccount
from identity.services import authenticate_user, register_user, verify_access_token


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    full_name = serializers.CharField(max_length=150)
    password = serializers.CharField(min_length=8, write_only=True)


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)
    mfa_code = serializers.CharField(required=False, allow_blank=True)


class HealthLiveView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        return Response({"service": "identity-service", "status": "ok"})


class HealthReadyView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        return Response({"service": "identity-service", "status": "ready"})


class RegisterView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(request=RegisterSerializer, responses=OpenApiTypes.OBJECT)
    def post(self, request):
        ser = RegisterSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        try:
            user = register_user(**ser.validated_data)
        except DjangoValidationError as exc:
            return Response(exc.message_dict, status=status.HTTP_400_BAD_REQUEST)
        return Response(
            {"id": str(user.id), "email": user.email, "full_name": user.full_name},
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(request=LoginSerializer, responses=OpenApiTypes.OBJECT)
    def post(self, request):
        ser = LoginSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        try:
            user, token = authenticate_user(**ser.validated_data)
        except DjangoValidationError as exc:
            return Response(exc.message_dict, status=status.HTTP_401_UNAUTHORIZED)
        roles = list(user.user_roles.values_list("role__code", flat=True))
        resp = Response(
            {
                "user": {"id": str(user.id), "email": user.email, "full_name": user.full_name, "roles": roles},
                "access_token": token,
            }
        )
        resp.set_cookie("ks_session", token, httponly=True, samesite="Lax", secure=False, max_age=900)
        return resp


class VerifyTokenView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def post(self, request):
        token = request.data.get("token") or request.COOKIES.get("ks_session", "")
        try:
            claims = verify_access_token(token)
        except DjangoValidationError as exc:
            return Response(exc.message_dict, status=status.HTTP_401_UNAUTHORIZED)
        return Response({"valid": True, "claims": claims})


class RolesView(APIView):
    permission_classes = [IsAdminJWT]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        return Response({"roles": list(Role.objects.values("code", "name", "permissions"))})


class AuditLogsView(APIView):
    permission_classes = [IsAdminJWT]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        logs = list(AuditLog.objects.values("id", "actor_email", "action", "target_type", "created_at")[:50])
        return Response({"results": logs, "users_count": UserAccount.objects.count()})


urlpatterns = [
    path("health/live/", HealthLiveView.as_view()),
    path("health/ready/", HealthReadyView.as_view()),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/v1/identity/register/", RegisterView.as_view(), name="register"),
    path("api/v1/identity/login/", LoginView.as_view(), name="login"),
    path("api/v1/identity/verify/", VerifyTokenView.as_view(), name="verify"),
    path("api/v1/identity/roles/", RolesView.as_view(), name="roles"),
    path("api/v1/identity/audit-logs/", AuditLogsView.as_view(), name="audit-logs"),
]
