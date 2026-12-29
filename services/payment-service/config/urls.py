import os

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import connection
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

from config.auth import IsAuthenticatedJWT
from payments.models import PaymentRefund, PaymentTransaction
from payments.services import create_payment_intent, handle_provider_webhook, issue_refund


class PaymentTransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentTransaction
        fields = "__all__"


class PaymentRefundSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentRefund
        fields = "__all__"


class IntentSerializer(serializers.Serializer):
    order_number = serializers.CharField(max_length=40)
    amount_minor = serializers.IntegerField(min_value=1)
    currency = serializers.CharField(max_length=3)
    idempotency_key = serializers.CharField(max_length=200)
    provider = serializers.ChoiceField(
        choices=PaymentTransaction.Provider.choices,
        required=False,
    )


class HealthLiveView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        return Response({"service": "payment-service", "status": "ok"})


class HealthReadyView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        return Response({"service": "payment-service", "status": "ready"})


class CreateIntentView(APIView):
    permission_classes = [IsAuthenticatedJWT]

    @extend_schema(request=IntentSerializer, responses=PaymentTransactionSerializer)
    def post(self, request):
        ser = IntentSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        try:
            txn = create_payment_intent(**ser.validated_data)
        except DjangoValidationError as exc:
            return Response(exc.message_dict, status=status.HTTP_400_BAD_REQUEST)
        return Response(PaymentTransactionSerializer(txn).data, status=status.HTTP_201_CREATED)


class WebhookView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def post(self, request, provider: str):
        prov = provider.upper()
        if prov == PaymentTransaction.Provider.RAZORPAY:
            sig = request.headers.get("X-Razorpay-Signature", "")
            secret = os.getenv("RAZORPAY_WEBHOOK_SECRET", "")
        else:
            sig = request.headers.get("Stripe-Signature", "")
            secret = os.getenv("STRIPE_WEBHOOK_SECRET", "")
        try:
            event, duplicate = handle_provider_webhook(
                provider=prov,
                raw_body=request.body,
                signature_header=sig,
                payload=request.data,
                webhook_secret=secret,
            )
        except DjangoValidationError as exc:
            return Response(exc.message_dict, status=status.HTTP_400_BAD_REQUEST)
        return Response({"event_id": event.event_id, "duplicate": duplicate})


class PaymentTransactionViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = PaymentTransactionSerializer
    queryset = PaymentTransaction.objects.all()

    @action(detail=True, methods=["post"])
    def refund(self, request, pk=None):
        try:
            refund = issue_refund(
                transaction_id=pk,
                amount_minor=int(request.data["amount_minor"]),
                idempotency_key=request.data["idempotency_key"],
                reason=request.data.get("reason", ""),
            )
        except DjangoValidationError as exc:
            return Response(exc.message_dict, status=status.HTTP_400_BAD_REQUEST)
        return Response(PaymentRefundSerializer(refund).data, status=status.HTTP_201_CREATED)


router = DefaultRouter()
router.register("transactions", PaymentTransactionViewSet, basename="payment-transaction")

urlpatterns = [
    path("health/live/", HealthLiveView.as_view()),
    path("health/ready/", HealthReadyView.as_view()),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/v1/payments/intents/", CreateIntentView.as_view(), name="payment-intents"),
    path("api/v1/payments/webhooks/<str:provider>/", WebhookView.as_view(), name="payment-webhook"),
    path("api/v1/payments/", include(router.urls)),
]
