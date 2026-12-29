from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import connection
from django.db.models import F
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

from inventory.models import InventoryItem, StockLocation, StockMovement, StockReservation, Warehouse
from inventory.services import adjust_stock, commit_reservation, release_reservation, reserve_stock


class WarehouseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Warehouse
        fields = ["id", "name", "code", "country_code", "city", "is_active", "priority"]


class StockLocationSerializer(serializers.ModelSerializer):
    class Meta:
        model = StockLocation
        fields = ["id", "warehouse", "code", "zone", "is_active"]


class InventoryItemSerializer(serializers.ModelSerializer):
    available_stock = serializers.IntegerField(read_only=True)
    is_low_stock = serializers.BooleanField(read_only=True)
    warehouse_code = serializers.CharField(source="warehouse.code", read_only=True)

    class Meta:
        model = InventoryItem
        fields = [
            "id",
            "sku",
            "warehouse",
            "warehouse_code",
            "location",
            "stock_on_hand",
            "reserved_stock",
            "damaged_stock",
            "available_stock",
            "low_stock_threshold",
            "is_low_stock",
            "updated_at",
        ]


class StockMovementSerializer(serializers.ModelSerializer):
    class Meta:
        model = StockMovement
        fields = [
            "id",
            "item",
            "delta_on_hand",
            "delta_reserved",
            "reason",
            "reference_id",
            "actor",
            "note",
            "created_at",
        ]


class StockReservationSerializer(serializers.ModelSerializer):
    class Meta:
        model = StockReservation
        fields = [
            "id",
            "idempotency_key",
            "order_reference",
            "item",
            "quantity",
            "status",
            "expires_at",
        ]


class ReserveSerializer(serializers.Serializer):
    sku = serializers.CharField(max_length=100)
    quantity = serializers.IntegerField(min_value=1)
    order_reference = serializers.CharField(max_length=120)
    idempotency_key = serializers.CharField(max_length=200)
    warehouse_code = serializers.CharField(required=False, allow_blank=True)
    ttl_minutes = serializers.IntegerField(min_value=1, max_value=120, default=15)


class AdjustSerializer(serializers.Serializer):
    delta_on_hand = serializers.IntegerField()
    reason = serializers.ChoiceField(
        choices=StockMovement.Reason.choices,
        default=StockMovement.Reason.ADJUSTMENT,
    )
    reference_id = serializers.CharField(required=False, allow_blank=True, default="")
    actor = serializers.CharField(required=False, allow_blank=True, default="")
    note = serializers.CharField(required=False, allow_blank=True, default="")


class HealthLiveView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        return Response({"service": "inventory-service", "status": "ok"})


class HealthReadyView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        return Response({"service": "inventory-service", "status": "ready"})


class WarehouseViewSet(viewsets.ModelViewSet):
    serializer_class = WarehouseSerializer
    queryset = Warehouse.objects.all()


class StockLocationViewSet(viewsets.ModelViewSet):
    serializer_class = StockLocationSerializer
    queryset = StockLocation.objects.select_related("warehouse").all()


class InventoryItemViewSet(viewsets.ModelViewSet):
    serializer_class = InventoryItemSerializer

    def get_queryset(self):
        qs = InventoryItem.objects.select_related("warehouse", "location").all()
        if sku := self.request.query_params.get("sku"):
            qs = qs.filter(sku=sku)
        if self.request.query_params.get("low_stock") == "true":
            qs = qs.filter(stock_on_hand__lte=F("reserved_stock") + F("low_stock_threshold"))
        return qs.order_by("sku")

    @action(detail=True, methods=["post"])
    def adjust(self, request, pk=None):
        ser = AdjustSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        try:
            item = adjust_stock(item_id=pk, **ser.validated_data)
        except DjangoValidationError as exc:
            return Response(exc.message_dict, status=status.HTTP_400_BAD_REQUEST)
        return Response(InventoryItemSerializer(item).data)


class StockMovementViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = StockMovementSerializer
    queryset = StockMovement.objects.select_related("item").all()


class StockReservationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = StockReservationSerializer
    queryset = StockReservation.objects.select_related("item").all()

    @action(detail=False, methods=["post"])
    def reserve(self, request):
        ser = ReserveSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        data = dict(ser.validated_data)
        if not data.get("warehouse_code"):
            data.pop("warehouse_code", None)
        try:
            res = reserve_stock(**data)
        except DjangoValidationError as exc:
            return Response(exc.message_dict, status=status.HTTP_409_CONFLICT)
        return Response(StockReservationSerializer(res).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def release(self, request, pk=None):
        res = release_reservation(reservation_id=pk)
        return Response(StockReservationSerializer(res).data)

    @action(detail=True, methods=["post"])
    def commit(self, request, pk=None):
        try:
            res = commit_reservation(reservation_id=pk)
        except DjangoValidationError as exc:
            return Response(exc.message_dict, status=status.HTTP_400_BAD_REQUEST)
        return Response(StockReservationSerializer(res).data)


router = DefaultRouter()
router.register("warehouses", WarehouseViewSet, basename="warehouse")
router.register("locations", StockLocationViewSet, basename="location")
router.register("items", InventoryItemViewSet, basename="inventory-item")
router.register("movements", StockMovementViewSet, basename="stock-movement")
router.register("reservations", StockReservationViewSet, basename="stock-reservation")

urlpatterns = [
    path("health/live/", HealthLiveView.as_view()),
    path("health/ready/", HealthReadyView.as_view()),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/v1/inventory/", include(router.urls)),
]
