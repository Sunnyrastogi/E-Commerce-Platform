from django.contrib import admin

from catalog.models import (
    Brand,
    Category,
    CategorySizeTemplate,
    Collection,
    OutboxEvent,
    Product,
    ProductCategory,
    ProductCollection,
    ProductMedia,
    ProductOption,
    ProductOptionValue,
    ProductTag,
    ProductVariant,
    SizeChart,
    SizeChartRow,
    SizeSystem,
    SizeTemplate,
    SizeTemplateValue,
    Tag,
    VariantOptionValue,
)


@admin.register(Brand)
class BrandAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "is_active", "updated_at")
    list_filter = ("is_active",)
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}


class CategorySizeTemplateInline(admin.TabularInline):
    model = CategorySizeTemplate
    extra = 0


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "parent", "default_size_chart", "is_active", "sort_order")
    list_filter = ("is_active",)
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}
    inlines = [CategorySizeTemplateInline]


@admin.register(Collection)
class CollectionAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "is_active", "sort_order", "starts_at", "ends_at")
    list_filter = ("is_active",)
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Tag)
class TagAdmin(admin.ModelAdmin):
    list_display = ("name", "slug")
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}


class ProductCategoryInline(admin.TabularInline):
    model = ProductCategory
    extra = 0


class ProductCollectionInline(admin.TabularInline):
    model = ProductCollection
    extra = 0


class ProductTagInline(admin.TabularInline):
    model = ProductTag
    extra = 0


class ProductOptionInline(admin.TabularInline):
    model = ProductOption
    extra = 0


class ProductMediaInline(admin.TabularInline):
    model = ProductMedia
    extra = 0
    fields = (
        "media_type",
        "role",
        "upload_status",
        "object_key",
        "option_value",
        "variant",
        "sort_order",
        "is_primary",
    )


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "brand", "gender", "status", "product_type", "published_at")
    list_filter = ("status", "gender", "brand", "fit_type", "season")
    search_fields = ("name", "slug", "product_type", "fabric", "search_keywords")
    prepopulated_fields = {"slug": ("name",)}
    inlines = [
        ProductCategoryInline,
        ProductCollectionInline,
        ProductTagInline,
        ProductOptionInline,
        ProductMediaInline,
    ]


class ProductOptionValueInline(admin.TabularInline):
    model = ProductOptionValue
    extra = 0


@admin.register(ProductOption)
class ProductOptionAdmin(admin.ModelAdmin):
    list_display = ("name", "product", "option_type", "code", "display_order")
    list_filter = ("option_type",)
    search_fields = ("name", "product__name")
    inlines = [ProductOptionValueInline]


@admin.register(ProductOptionValue)
class ProductOptionValueAdmin(admin.ModelAdmin):
    list_display = ("value", "option", "hex_color", "display_order")
    search_fields = ("value", "option__name", "option__product__name")


class VariantOptionValueInline(admin.TabularInline):
    model = VariantOptionValue
    extra = 0


@admin.register(ProductVariant)
class ProductVariantAdmin(admin.ModelAdmin):
    list_display = ("sku", "product", "barcode", "is_active", "updated_at")
    list_filter = ("is_active",)
    search_fields = ("sku", "barcode", "product__name")
    inlines = [VariantOptionValueInline]


@admin.register(ProductMedia)
class ProductMediaAdmin(admin.ModelAdmin):
    list_display = (
        "product",
        "media_type",
        "role",
        "upload_status",
        "is_primary",
        "sort_order",
    )
    list_filter = ("media_type", "role", "upload_status", "is_primary")
    search_fields = ("product__name", "object_key", "alt_text")


class SizeTemplateValueInline(admin.TabularInline):
    model = SizeTemplateValue
    extra = 0


@admin.register(SizeSystem)
class SizeSystemAdmin(admin.ModelAdmin):
    list_display = ("name", "code", "kind", "region", "is_active")
    list_filter = ("kind", "region", "is_active")
    search_fields = ("name", "code")
    prepopulated_fields = {"code": ("name",)}


@admin.register(SizeTemplate)
class SizeTemplateAdmin(admin.ModelAdmin):
    list_display = ("name", "code", "system", "is_active")
    list_filter = ("system", "is_active")
    search_fields = ("name", "code")
    prepopulated_fields = {"code": ("name",)}
    inlines = [SizeTemplateValueInline]


class SizeChartRowInline(admin.TabularInline):
    model = SizeChartRow
    extra = 0


@admin.register(SizeChart)
class SizeChartAdmin(admin.ModelAdmin):
    list_display = ("name", "code", "size_system", "unit", "is_active")
    list_filter = ("unit", "size_system", "is_active")
    search_fields = ("name", "code")
    prepopulated_fields = {"code": ("name",)}
    inlines = [SizeChartRowInline]


@admin.register(OutboxEvent)
class OutboxEventAdmin(admin.ModelAdmin):
    list_display = (
        "event_type",
        "event_version",
        "aggregate_type",
        "status",
        "retry_count",
        "created_at",
    )
    list_filter = ("status", "aggregate_type", "event_type")
    search_fields = ("event_type", "idempotency_key", "aggregate_id")
    readonly_fields = (
        "aggregate_type",
        "aggregate_id",
        "event_type",
        "event_version",
        "idempotency_key",
        "payload",
        "created_at",
        "updated_at",
    )
