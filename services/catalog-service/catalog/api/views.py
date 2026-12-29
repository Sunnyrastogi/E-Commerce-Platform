from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import connection
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from catalog.models import (
    Brand,
    Category,
    CategorySizeTemplate,
    Collection,
    ProductMedia,
    ProductOption,
    ProductOptionValue,
    ProductVariant,
    SizeChart,
    SizeChartRow,
    SizeSystem,
    SizeTemplate,
    SizeTemplateValue,
    Tag,
)
from catalog.selectors.catalog import (
    build_product_facets,
    filter_products,
    get_base_product_queryset,
)
from catalog.services import (
    apply_size_template_to_product,
    complete_media_upload,
    duplicate_product,
    export_products_csv,
    generate_variant_matrix,
    initiate_media_upload,
    preview_and_import_products_csv,
    set_primary_media,
    soft_delete_media,
    transition_product_status,
)

from .permissions import IsCatalogAdmin
from .serializers import (
    AdminProductWriteSerializer,
    ApplySizeTemplateSerializer,
    BrandSerializer,
    CategorySerializer,
    CategorySizeTemplateSerializer,
    CollectionSerializer,
    CsvImportRequestSerializer,
    DuplicateProductSerializer,
    GenerateVariantsSerializer,
    MediaCompleteRequestSerializer,
    MediaPresignRequestSerializer,
    ProductDetailSerializer,
    ProductListSerializer,
    ProductMediaSerializer,
    ProductOptionSerializer,
    ProductOptionValueSerializer,
    ProductVariantSerializer,
    SizeChartRowSerializer,
    SizeChartSerializer,
    SizeSystemSerializer,
    SizeTemplateSerializer,
    SizeTemplateValueSerializer,
    StatusTransitionSerializer,
    TagSerializer,
)


def _validation_error_response(exc: DjangoValidationError) -> Response:
    detail = exc.message_dict if hasattr(exc, "message_dict") else {"detail": exc.messages}
    return Response(detail, status=status.HTTP_400_BAD_REQUEST)


class HealthLiveView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(summary="Liveness probe", responses=OpenApiTypes.OBJECT)
    def get(self, request):
        return Response({"service": "catalog-service", "status": "ok"})


class HealthReadyView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(summary="Readiness probe", responses=OpenApiTypes.OBJECT)
    def get(self, request):
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
        return Response({"service": "catalog-service", "status": "ready", "database": "ok"})


# --- Public Storefront Read Endpoints ---


class PublicProductListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = ProductListSerializer

    def get_queryset(self):
        return filter_products(
            get_base_product_queryset(public_only=True),
            self.request.query_params,
        )


class PublicProductFacetsView(APIView):
    permission_classes = [AllowAny]

    @extend_schema(
        summary="Get catalog facet counts for active filters",
        responses=OpenApiTypes.OBJECT,
    )
    def get(self, request):
        qs = filter_products(get_base_product_queryset(public_only=True), request.query_params)
        return Response(build_product_facets(qs))


class PublicProductDetailView(generics.RetrieveAPIView):
    permission_classes = [AllowAny]
    serializer_class = ProductDetailSerializer
    lookup_field = "slug"

    def get_queryset(self):
        return get_base_product_queryset(public_only=True)


class PublicCategoryListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = CategorySerializer
    pagination_class = None

    def get_queryset(self):
        return Category.objects.filter(is_active=True).select_related("parent")


class PublicCollectionListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = CollectionSerializer
    pagination_class = None

    def get_queryset(self):
        return Collection.objects.filter(is_active=True)


class PublicBrandListView(generics.ListAPIView):
    permission_classes = [AllowAny]
    serializer_class = BrandSerializer
    pagination_class = None

    def get_queryset(self):
        return Brand.objects.filter(is_active=True)


# --- Admin Management Endpoints ---


class AdminBrandViewSet(viewsets.ModelViewSet):
    permission_classes = [IsCatalogAdmin]
    serializer_class = BrandSerializer
    queryset = Brand.objects.all()


class AdminCategoryViewSet(viewsets.ModelViewSet):
    permission_classes = [IsCatalogAdmin]
    serializer_class = CategorySerializer
    queryset = Category.objects.select_related("parent").all()


class AdminCollectionViewSet(viewsets.ModelViewSet):
    permission_classes = [IsCatalogAdmin]
    serializer_class = CollectionSerializer
    queryset = Collection.objects.all()


class AdminTagViewSet(viewsets.ModelViewSet):
    permission_classes = [IsCatalogAdmin]
    serializer_class = TagSerializer
    queryset = Tag.objects.all()


class AdminSizeSystemViewSet(viewsets.ModelViewSet):
    permission_classes = [IsCatalogAdmin]
    serializer_class = SizeSystemSerializer
    queryset = SizeSystem.objects.all()


class AdminSizeTemplateViewSet(viewsets.ModelViewSet):
    permission_classes = [IsCatalogAdmin]
    serializer_class = SizeTemplateSerializer
    queryset = SizeTemplate.objects.select_related("system").prefetch_related("values").all()


class AdminSizeTemplateValueViewSet(viewsets.ModelViewSet):
    permission_classes = [IsCatalogAdmin]
    serializer_class = SizeTemplateValueSerializer
    queryset = SizeTemplateValue.objects.select_related("template").all()


class AdminCategorySizeTemplateViewSet(viewsets.ModelViewSet):
    permission_classes = [IsCatalogAdmin]
    serializer_class = CategorySizeTemplateSerializer
    queryset = CategorySizeTemplate.objects.select_related("category", "template").all()


class AdminSizeChartViewSet(viewsets.ModelViewSet):
    permission_classes = [IsCatalogAdmin]
    serializer_class = SizeChartSerializer
    queryset = SizeChart.objects.prefetch_related("rows").all()


class AdminSizeChartRowViewSet(viewsets.ModelViewSet):
    permission_classes = [IsCatalogAdmin]
    serializer_class = SizeChartRowSerializer
    queryset = SizeChartRow.objects.select_related("chart").all()


class AdminProductOptionViewSet(viewsets.ModelViewSet):
    permission_classes = [IsCatalogAdmin]
    serializer_class = ProductOptionSerializer
    queryset = ProductOption.objects.prefetch_related("values").all()


class AdminProductOptionValueViewSet(viewsets.ModelViewSet):
    permission_classes = [IsCatalogAdmin]
    serializer_class = ProductOptionValueSerializer
    queryset = ProductOptionValue.objects.select_related("option").all()


class AdminProductVariantViewSet(viewsets.ModelViewSet):
    permission_classes = [IsCatalogAdmin]
    serializer_class = ProductVariantSerializer
    queryset = ProductVariant.objects.prefetch_related(
        "option_values__option",
        "option_values__option_value",
    ).all()


class AdminProductMediaViewSet(viewsets.ModelViewSet):
    permission_classes = [IsCatalogAdmin]
    serializer_class = ProductMediaSerializer
    queryset = ProductMedia.objects.exclude(upload_status=ProductMedia.UploadStatus.DELETED)

    @action(detail=True, methods=["post"])
    def complete(self, request, pk=None):
        media = self.get_object()
        serializer = MediaCompleteRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            updated = complete_media_upload(media=media, **serializer.validated_data)
        except DjangoValidationError as exc:
            return _validation_error_response(exc)
        return Response(ProductMediaSerializer(updated).data)

    @action(detail=True, methods=["post"], url_path="set-primary")
    def mark_primary(self, request, pk=None):
        media = self.get_object()
        try:
            updated = set_primary_media(media=media)
        except DjangoValidationError as exc:
            return _validation_error_response(exc)
        return Response(ProductMediaSerializer(updated).data)

    def perform_destroy(self, instance):
        soft_delete_media(media=instance)


class AdminProductViewSet(viewsets.ModelViewSet):
    permission_classes = [IsCatalogAdmin]

    def get_queryset(self):
        return filter_products(
            get_base_product_queryset(public_only=False),
            self.request.query_params,
        )

    def get_serializer_class(self):
        if self.action in {"create", "update", "partial_update"}:
            return AdminProductWriteSerializer
        if self.action == "list":
            return ProductListSerializer
        return ProductDetailSerializer

    @action(detail=True, methods=["post"])
    def transition(self, request, pk=None):
        product = self.get_object()
        serializer = StatusTransitionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            updated = transition_product_status(
                product=product,
                new_status=serializer.validated_data["status"],
            )
        except DjangoValidationError as exc:
            return _validation_error_response(exc)
        return Response(ProductDetailSerializer(updated, context={"request": request}).data)

    @action(detail=True, methods=["post"])
    def duplicate(self, request, pk=None):
        product = self.get_object()
        serializer = DuplicateProductSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        copy = duplicate_product(product=product, new_name=serializer.validated_data.get("name"))
        copy = get_base_product_queryset(public_only=False).get(pk=copy.pk)
        return Response(
            ProductDetailSerializer(copy, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=["post"], url_path="apply-size-template")
    def apply_size_template(self, request, pk=None):
        product = self.get_object()
        serializer = ApplySizeTemplateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        template = get_object_or_404(SizeTemplate, pk=serializer.validated_data["template_id"])
        option = apply_size_template_to_product(
            product=product,
            template=template,
            option_name=serializer.validated_data["option_name"],
            selected_value_ids=serializer.validated_data.get("selected_value_ids"),
        )
        return Response(ProductOptionSerializer(option).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=["post"], url_path="generate-variants")
    def generate_variants(self, request, pk=None):
        product = self.get_object()
        serializer = GenerateVariantsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            created, skipped = generate_variant_matrix(
                product=product,
                sku_prefix=serializer.validated_data.get("sku_prefix"),
                excluded_combinations=serializer.validated_data.get("excluded_combinations"),
                option_ids=serializer.validated_data.get("option_ids"),
            )
        except DjangoValidationError as exc:
            return _validation_error_response(exc)
        return Response(
            {
                "created_count": len(created),
                "skipped_count": len(skipped),
                "created": ProductVariantSerializer(created, many=True).data,
            },
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=["post"], url_path="media/presign")
    def presign_media(self, request, pk=None):
        product = self.get_object()
        serializer = MediaPresignRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        option_value = (
            get_object_or_404(ProductOptionValue, pk=data["option_value_id"])
            if data.get("option_value_id")
            else None
        )
        variant = (
            get_object_or_404(ProductVariant, pk=data["variant_id"])
            if data.get("variant_id")
            else None
        )
        try:
            media, upload = initiate_media_upload(
                product=product,
                filename=data["filename"],
                content_type=data["content_type"],
                file_size=data["file_size"],
                role=data["role"],
                option_value=option_value,
                variant=variant,
                alt_text=data["alt_text"],
                sort_order=data["sort_order"],
                is_primary=data["is_primary"],
            )
        except DjangoValidationError as exc:
            return _validation_error_response(exc)
        return Response(
            {"media": ProductMediaSerializer(media).data, "upload": upload},
            status=status.HTTP_201_CREATED,
        )

    @action(detail=False, methods=["post"], url_path="import-csv")
    def import_csv(self, request):
        serializer = CsvImportRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        report = preview_and_import_products_csv(
            csv_content=serializer.validated_data["csv_content"],
            dry_run=serializer.validated_data["dry_run"],
        )
        return Response(report)

    @action(detail=False, methods=["get"], url_path="export-csv")
    def export_csv(self, request):
        csv_body = export_products_csv()
        response = HttpResponse(csv_body, content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="catalog-products.csv"'
        return response
