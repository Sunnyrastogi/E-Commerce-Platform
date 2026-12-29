from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import connection, transaction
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

from config.auth import IsAdminJWT
from orders.models import Order, OrderItem, OrderStatusHistory, ReturnRequest

ALLOWED_TRANSITIONS = {
    Order.Status.PENDING: {Order.Status.CONFIRMED, Order.Status.CANCELLED},
    Order.Status.CONFIRMED: {Order.Status.PROCESSING, Order.Status.CANCELLED},
    Order.Status.PROCESSING: {Order.Status.PACKED, Order.Status.CANCELLED},
    Order.Status.PACKED: {Order.Status.SHIPPED},
    Order.Status.SHIPPED: {Order.Status.DELIVERED},
    Order.Status.DELIVERED: {Order.Status.RETURN_REQUESTED},
    Order.Status.RETURN_REQUESTED: {Order.Status.RETURNED, Order.Status.DELIVERED},
    Order.Status.RETURNED: {Order.Status.REFUNDED},
    Order.Status.CANCELLED: set(),
    Order.Status.REFUNDED: set(),
}


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = "__all__"


class OrderStatusHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderStatusHistory
        fields = "__all__"


class ReturnRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReturnRequest
        fields = "__all__"


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    history = OrderStatusHistorySerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = "__all__"


class HealthLiveView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        return Response({"service": "order-service", "status": "ok"})


class HealthReadyView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        return Response({"service": "order-service", "status": "ready"})


class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer

    def get_queryset(self):
        qs = Order.objects.prefetch_related("items", "history").all()
        claims = getattr(self.request, "jwt_claims", None) or {}
        roles = set(claims.get("roles") or [])
        if roles & {"SUPER_ADMIN", "ADMIN", "ORDER_MANAGER", "CUSTOMER_SUPPORT"}:
            return qs
        if self.request.user and self.request.user.is_staff:
            return qs
        sub = claims.get("sub")
        return qs.filter(customer_id=sub) if sub else qs.none()

    @action(detail=True, methods=["post"], permission_classes=[IsAdminJWT])
    @transaction.atomic
    def transition(self, request, pk=None):
        order = self.get_object()
        next_status = request.data.get("status", "")
        if next_status not in ALLOWED_TRANSITIONS.get(order.status, set()):
            return Response(
                {"status": f"Cannot transition order from {order.status} to {next_status}."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        prev = order.status
        order.status = next_status
        order.save(update_fields=["status", "updated_at"])
        OrderStatusHistory.objects.create(
            order=order,
            from_status=prev,
            to_status=next_status,
            note=request.data.get("note", ""),
            actor=request.data.get("actor", "admin"),
        )
        return Response(OrderSerializer(order).data)

    @action(detail=True, methods=["post"], url_path="request-return")
    @transaction.atomic
    def request_return(self, request, pk=None):
        order = self.get_object()
        if order.status != Order.Status.DELIVERED:
            raise DjangoValidationError({"status": "Returns are allowed only for delivered orders."})
        rr = ReturnRequest.objects.create(
            order=order,
            reason=request.data.get("reason", "Size issue"),
            refund_amount_minor=order.grand_total_minor,
        )
        order.status = Order.Status.RETURN_REQUESTED
        order.save(update_fields=["status", "updated_at"])
        OrderStatusHistory.objects.create(
            order=order,
            from_status=Order.Status.DELIVERED,
            to_status=Order.Status.RETURN_REQUESTED,
            note=rr.reason,
        )
        return Response(ReturnRequestSerializer(rr).data, status=status.HTTP_201_CREATED)


router = DefaultRouter()
router.register("orders", OrderViewSet, basename="order")

urlpatterns = [
    path("health/live/", HealthLiveView.as_view()),
    path("health/ready/", HealthReadyView.as_view()),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/v1/orders/", include(router.urls)),
]
