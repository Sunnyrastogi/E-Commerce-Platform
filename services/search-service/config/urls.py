from django.db import connection
from django.db.models import Count, Q
from django.urls import include, path
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from drf_spectacular.views import SpectacularAPIView
from rest_framework import serializers, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.routers import DefaultRouter
from rest_framework.views import APIView

from config.auth import IsAdminJWT
from search_idx.models import IndexedProduct, SearchQueryLog


class IndexedProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = IndexedProduct
        fields = "__all__"


class HealthLiveView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        return Response({"service": "search-service", "status": "ok"})


class HealthReadyView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        return Response({"service": "search-service", "status": "ready"})


class SearchView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        q = (request.query_params.get("q") or "").strip()
        qs = IndexedProduct.objects.all()
        if q:
            qs = qs.filter(
                Q(name__icontains=q)
                | Q(keywords__icontains=q)
                | Q(category_slug__icontains=q)
                | Q(fabric__icontains=q)
            )
            SearchQueryLog.objects.create(query=q.lower(), result_count=qs.count())
        if gender := request.query_params.get("gender"):
            qs = qs.filter(gender=gender.upper())
        if fit := request.query_params.get("fit"):
            qs = qs.filter(fit_type__iexact=fit)
        results = IndexedProductSerializer(qs[:40], many=True).data
        popular = list(
            SearchQueryLog.objects.values("query")
            .annotate(hits=Count("id"))
            .order_by("-hits")[:8]
        )
        return Response({"query": q, "count": qs.count(), "results": results, "popular": popular})


class IndexedProductViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdminJWT]
    serializer_class = IndexedProductSerializer
    queryset = IndexedProduct.objects.all()


router = DefaultRouter()
router.register("index", IndexedProductViewSet, basename="indexed-product")

urlpatterns = [
    path("health/live/", HealthLiveView.as_view()),
    path("health/ready/", HealthReadyView.as_view()),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/v1/search/", SearchView.as_view(), name="search"),
    path("api/v1/search/admin/", include(router.urls)),
]
