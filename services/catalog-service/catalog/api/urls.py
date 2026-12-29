from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AdminBrandViewSet,
    AdminCategorySizeTemplateViewSet,
    AdminCategoryViewSet,
    AdminCollectionViewSet,
    AdminProductMediaViewSet,
    AdminProductOptionValueViewSet,
    AdminProductOptionViewSet,
    AdminProductVariantViewSet,
    AdminProductViewSet,
    AdminSizeChartRowViewSet,
    AdminSizeChartViewSet,
    AdminSizeSystemViewSet,
    AdminSizeTemplateValueViewSet,
    AdminSizeTemplateViewSet,
    AdminTagViewSet,
    PublicBrandListView,
    PublicCategoryListView,
    PublicCollectionListView,
    PublicProductDetailView,
    PublicProductFacetsView,
    PublicProductListView,
)

admin_router = DefaultRouter()
admin_router.register("brands", AdminBrandViewSet, basename="admin-brand")
admin_router.register("categories", AdminCategoryViewSet, basename="admin-category")
admin_router.register("collections", AdminCollectionViewSet, basename="admin-collection")
admin_router.register("tags", AdminTagViewSet, basename="admin-tag")
admin_router.register("size-systems", AdminSizeSystemViewSet, basename="admin-size-system")
admin_router.register("size-templates", AdminSizeTemplateViewSet, basename="admin-size-template")
admin_router.register(
    "size-template-values", AdminSizeTemplateValueViewSet, basename="admin-size-template-value"
)
admin_router.register(
    "category-size-templates",
    AdminCategorySizeTemplateViewSet,
    basename="admin-category-size-template",
)
admin_router.register("size-charts", AdminSizeChartViewSet, basename="admin-size-chart")
admin_router.register("size-chart-rows", AdminSizeChartRowViewSet, basename="admin-size-chart-row")
admin_router.register("products", AdminProductViewSet, basename="admin-product")
admin_router.register("options", AdminProductOptionViewSet, basename="admin-option")
admin_router.register(
    "option-values",
    AdminProductOptionValueViewSet,
    basename="admin-option-value",
)
admin_router.register("variants", AdminProductVariantViewSet, basename="admin-variant")
admin_router.register("media", AdminProductMediaViewSet, basename="admin-media")

urlpatterns = [
    # Public storefront read APIs
    path("catalog/products/", PublicProductListView.as_view(), name="public-product-list"),
    path(
        "catalog/products/facets/",
        PublicProductFacetsView.as_view(),
        name="public-product-facets",
    ),
    path(
        "catalog/products/<slug:slug>/",
        PublicProductDetailView.as_view(),
        name="public-product-detail",
    ),
    path("catalog/categories/", PublicCategoryListView.as_view(), name="public-category-list"),
    path("catalog/collections/", PublicCollectionListView.as_view(), name="public-collection-list"),
    path("catalog/brands/", PublicBrandListView.as_view(), name="public-brand-list"),
    # Admin management APIs
    path("admin/catalog/", include(admin_router.urls)),
]
