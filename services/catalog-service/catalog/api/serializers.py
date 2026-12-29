from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from catalog.models import (
    Brand,
    Category,
    CategorySizeTemplate,
    Collection,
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
)
from catalog.selectors.catalog import convert_size_chart_measurements, resolve_size_chart
from catalog.services.media import build_media_url


class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "logo_object_key",
            "website_url",
            "is_active",
        ]


class CategorySerializer(serializers.ModelSerializer):
    parent_slug = serializers.CharField(source="parent.slug", read_only=True, default=None)

    class Meta:
        model = Category
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "parent",
            "parent_slug",
            "default_size_chart",
            "is_active",
            "sort_order",
        ]


class CollectionSerializer(serializers.ModelSerializer):
    banner_url = serializers.SerializerMethodField()

    class Meta:
        model = Collection
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "banner_object_key",
            "banner_url",
            "is_active",
            "sort_order",
            "starts_at",
            "ends_at",
            "seo_title",
            "seo_description",
        ]

    @extend_schema_field(serializers.CharField(allow_null=True))
    def get_banner_url(self, obj: Collection) -> str | None:
        return build_media_url(obj.banner_object_key) if obj.banner_object_key else None


class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ["id", "name", "slug"]


class SizeSystemSerializer(serializers.ModelSerializer):
    class Meta:
        model = SizeSystem
        fields = ["id", "name", "code", "kind", "region", "description", "is_active"]


class SizeTemplateValueSerializer(serializers.ModelSerializer):
    class Meta:
        model = SizeTemplateValue
        fields = ["id", "template", "label", "code", "display_order", "is_active"]


class SizeTemplateSerializer(serializers.ModelSerializer):
    values = SizeTemplateValueSerializer(many=True, read_only=True)
    system_code = serializers.CharField(source="system.code", read_only=True)

    class Meta:
        model = SizeTemplate
        fields = [
            "id",
            "system",
            "system_code",
            "name",
            "code",
            "description",
            "is_active",
            "values",
        ]


class CategorySizeTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = CategorySizeTemplate
        fields = ["id", "category", "template", "is_default"]


class SizeChartRowSerializer(serializers.ModelSerializer):
    class Meta:
        model = SizeChartRow
        fields = ["id", "chart", "size_label", "display_order", "measurements"]


class SizeChartSerializer(serializers.ModelSerializer):
    rows = SizeChartRowSerializer(many=True, read_only=True)

    class Meta:
        model = SizeChart
        fields = [
            "id",
            "name",
            "code",
            "size_system",
            "unit",
            "columns",
            "measurement_notes",
            "fit_guidance",
            "is_active",
            "rows",
        ]


class ProductOptionValueSerializer(serializers.ModelSerializer):
    swatch_url = serializers.SerializerMethodField()

    class Meta:
        model = ProductOptionValue
        fields = [
            "id",
            "option",
            "value",
            "code",
            "display_order",
            "hex_color",
            "swatch_object_key",
            "swatch_url",
            "source_template_value",
        ]

    @extend_schema_field(serializers.CharField(allow_null=True))
    def get_swatch_url(self, obj: ProductOptionValue) -> str | None:
        return build_media_url(obj.swatch_object_key) if obj.swatch_object_key else None


class ProductOptionSerializer(serializers.ModelSerializer):
    values = ProductOptionValueSerializer(many=True, read_only=True)

    class Meta:
        model = ProductOption
        fields = ["id", "product", "name", "code", "option_type", "display_order", "values"]


class ProductMediaSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = ProductMedia
        fields = [
            "id",
            "product",
            "option_value",
            "variant",
            "media_type",
            "role",
            "upload_status",
            "object_key",
            "url",
            "content_type",
            "file_size",
            "width",
            "height",
            "duration_seconds",
            "alt_text",
            "sort_order",
            "is_primary",
            "created_at",
        ]
        read_only_fields = ["storage_bucket", "object_key", "upload_status", "url", "created_at"]

    @extend_schema_field(serializers.CharField())
    def get_url(self, obj: ProductMedia) -> str:
        return build_media_url(obj.object_key)


class ProductVariantSerializer(serializers.ModelSerializer):
    selections = serializers.SerializerMethodField()

    class Meta:
        model = ProductVariant
        fields = [
            "id",
            "product",
            "sku",
            "barcode",
            "combination_key",
            "is_active",
            "selections",
        ]
        read_only_fields = ["combination_key"]

    @extend_schema_field(serializers.ListField(child=serializers.DictField()))
    def get_selections(self, obj: ProductVariant) -> list[dict]:
        return [
            {
                "option_id": str(rel.option_id),
                "option_name": rel.option.name,
                "option_type": rel.option.option_type,
                "option_value_id": str(rel.option_value_id),
                "value": rel.option_value.value,
                "code": rel.option_value.code,
                "hex_color": rel.option_value.hex_color,
            }
            for rel in obj.option_values.all()
        ]


class ProductListSerializer(serializers.ModelSerializer):
    brand_name = serializers.CharField(source="brand.name", read_only=True, default=None)
    brand_slug = serializers.CharField(source="brand.slug", read_only=True, default=None)
    primary_image_url = serializers.SerializerMethodField()
    hover_image_url = serializers.SerializerMethodField()
    color_swatches = serializers.SerializerMethodField()
    available_sizes = serializers.SerializerMethodField()
    categories = CategorySerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "slug",
            "short_description",
            "status",
            "gender",
            "product_type",
            "fit_type",
            "fabric",
            "season",
            "brand_name",
            "brand_slug",
            "primary_image_url",
            "hover_image_url",
            "color_swatches",
            "available_sizes",
            "categories",
            "published_at",
            "created_at",
        ]

    @extend_schema_field(serializers.CharField(allow_null=True))
    def get_primary_image_url(self, obj: Product) -> str | None:
        images = [m for m in obj.media.all() if m.media_type == ProductMedia.MediaType.IMAGE]
        if not images:
            return None
        primary = next((m for m in images if m.is_primary), images[0])
        return build_media_url(primary.object_key)

    @extend_schema_field(serializers.CharField(allow_null=True))
    def get_hover_image_url(self, obj: Product) -> str | None:
        images = [m for m in obj.media.all() if m.media_type == ProductMedia.MediaType.IMAGE]
        if len(images) < 2:
            return None
        primary = next((m for m in images if m.is_primary), images[0])
        secondary = next((m for m in images if m.id != primary.id), None)
        return build_media_url(secondary.object_key) if secondary else None

    @extend_schema_field(serializers.ListField(child=serializers.DictField()))
    def get_color_swatches(self, obj: Product) -> list[dict]:
        swatches = []
        for opt in obj.options.all():
            if opt.option_type == ProductOption.OptionType.COLOR:
                for val in opt.values.all():
                    swatches.append(
                        {
                            "id": str(val.id),
                            "value": val.value,
                            "code": val.code,
                            "hex_color": val.hex_color,
                            "swatch_url": (
                                build_media_url(val.swatch_object_key)
                                if val.swatch_object_key
                                else None
                            ),
                        }
                    )
        return swatches

    @extend_schema_field(serializers.ListField(child=serializers.CharField()))
    def get_available_sizes(self, obj: Product) -> list[str]:
        sizes = []
        for opt in obj.options.all():
            if opt.option_type == ProductOption.OptionType.SIZE:
                for val in opt.values.all():
                    sizes.append(val.value)
        return sizes


class ProductDetailSerializer(ProductListSerializer):
    brand = BrandSerializer(read_only=True)
    collections = CollectionSerializer(many=True, read_only=True)
    tags = TagSerializer(many=True, read_only=True)
    options = ProductOptionSerializer(many=True, read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)
    media = ProductMediaSerializer(many=True, read_only=True)
    resolved_size_chart = serializers.SerializerMethodField()

    class Meta(ProductListSerializer.Meta):
        fields = [
            *ProductListSerializer.Meta.fields,
            "description",
            "brand",
            "collections",
            "tags",
            "material_composition",
            "pattern",
            "neck_type",
            "sleeve_type",
            "occasion",
            "care_instructions",
            "country_of_origin",
            "manufacturer_info",
            "extra_attributes",
            "size_chart",
            "fit_guidance",
            "resolved_size_chart",
            "seo_title",
            "seo_description",
            "search_keywords",
            "scheduled_publish_at",
            "options",
            "variants",
            "media",
            "updated_at",
        ]

    @extend_schema_field(serializers.DictField(allow_null=True))
    def get_resolved_size_chart(self, obj: Product) -> dict | None:
        chart = resolve_size_chart(obj)
        if chart is None:
            return None
        request = self.context.get("request")
        target_unit = (request.query_params.get("unit") if request else None) or chart.unit
        target_unit = target_unit.upper()
        if target_unit not in {SizeChart.Unit.CM, SizeChart.Unit.IN}:
            target_unit = chart.unit
        return {
            "id": str(chart.id),
            "name": chart.name,
            "code": chart.code,
            "unit": target_unit,
            "base_unit": chart.unit,
            "columns": chart.columns,
            "measurement_notes": chart.measurement_notes,
            "fit_guidance": obj.fit_guidance or chart.fit_guidance,
            "rows": convert_size_chart_measurements(chart, target_unit),
        }


class AdminProductWriteSerializer(serializers.ModelSerializer):
    category_ids = serializers.ListField(
        child=serializers.UUIDField(),
        required=False,
        write_only=True,
    )
    primary_category_id = serializers.UUIDField(required=False, allow_null=True, write_only=True)
    collection_ids = serializers.ListField(
        child=serializers.UUIDField(),
        required=False,
        write_only=True,
    )
    tag_ids = serializers.ListField(
        child=serializers.UUIDField(),
        required=False,
        write_only=True,
    )

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "slug",
            "short_description",
            "description",
            "status",
            "brand",
            "gender",
            "product_type",
            "fabric",
            "material_composition",
            "pattern",
            "fit_type",
            "neck_type",
            "sleeve_type",
            "occasion",
            "season",
            "care_instructions",
            "country_of_origin",
            "manufacturer_info",
            "extra_attributes",
            "size_chart",
            "fit_guidance",
            "seo_title",
            "seo_description",
            "search_keywords",
            "scheduled_publish_at",
            "category_ids",
            "primary_category_id",
            "collection_ids",
            "tag_ids",
        ]
        read_only_fields = ["id", "status"]

    def _sync_relations(self, product: Product, validated_data: dict) -> None:
        category_ids = validated_data.pop("category_ids", None)
        primary_category_id = validated_data.pop("primary_category_id", None)
        collection_ids = validated_data.pop("collection_ids", None)
        tag_ids = validated_data.pop("tag_ids", None)

        if category_ids is not None:
            ProductCategory.objects.filter(product=product).delete()
            primary_id = primary_category_id or (category_ids[0] if category_ids else None)
            for cid in dict.fromkeys(category_ids):
                ProductCategory.objects.create(
                    product=product,
                    category_id=cid,
                    is_primary=(primary_id is not None and str(cid) == str(primary_id)),
                )

        if collection_ids is not None:
            ProductCollection.objects.filter(product=product).delete()
            for idx, cid in enumerate(dict.fromkeys(collection_ids)):
                ProductCollection.objects.create(product=product, collection_id=cid, sort_order=idx)

        if tag_ids is not None:
            ProductTag.objects.filter(product=product).delete()
            for tid in dict.fromkeys(tag_ids):
                ProductTag.objects.create(product=product, tag_id=tid)

    def create(self, validated_data: dict) -> Product:
        rel_keys = ("category_ids", "primary_category_id", "collection_ids", "tag_ids")
        rel_data = {k: validated_data.pop(k) for k in rel_keys if k in validated_data}
        product = super().create(validated_data)
        self._sync_relations(product, rel_data)
        return product

    def update(self, instance: Product, validated_data: dict) -> Product:
        rel_keys = ("category_ids", "primary_category_id", "collection_ids", "tag_ids")
        rel_data = {k: validated_data.pop(k) for k in rel_keys if k in validated_data}
        product = super().update(instance, validated_data)
        self._sync_relations(product, rel_data)
        return product


class StatusTransitionSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Product.Status.choices)


class DuplicateProductSerializer(serializers.Serializer):
    name = serializers.CharField(required=False, max_length=255)


class ApplySizeTemplateSerializer(serializers.Serializer):
    template_id = serializers.UUIDField()
    option_name = serializers.CharField(default="Size", max_length=100)
    selected_value_ids = serializers.ListField(child=serializers.UUIDField(), required=False)


class GenerateVariantsSerializer(serializers.Serializer):
    sku_prefix = serializers.CharField(required=False, max_length=32)
    excluded_combinations = serializers.ListField(
        child=serializers.ListField(child=serializers.UUIDField()),
        required=False,
    )
    option_ids = serializers.ListField(child=serializers.UUIDField(), required=False)


class MediaPresignRequestSerializer(serializers.Serializer):
    filename = serializers.CharField(max_length=255)
    content_type = serializers.CharField(max_length=128)
    file_size = serializers.IntegerField(min_value=1)
    role = serializers.ChoiceField(
        choices=ProductMedia.Role.choices,
        default=ProductMedia.Role.FRONT,
    )
    option_value_id = serializers.UUIDField(required=False, allow_null=True)
    variant_id = serializers.UUIDField(required=False, allow_null=True)
    alt_text = serializers.CharField(max_length=255, required=False, allow_blank=True, default="")
    sort_order = serializers.IntegerField(min_value=0, required=False, default=0)
    is_primary = serializers.BooleanField(required=False, default=False)


class MediaCompleteRequestSerializer(serializers.Serializer):
    verified_file_size = serializers.IntegerField(min_value=1, required=False)
    width = serializers.IntegerField(min_value=1, required=False)
    height = serializers.IntegerField(min_value=1, required=False)
    duration_seconds = serializers.IntegerField(min_value=1, required=False)
    checksum_sha256 = serializers.CharField(
        max_length=64,
        required=False,
        allow_blank=True,
        default="",
    )


class CsvImportRequestSerializer(serializers.Serializer):
    csv_content = serializers.CharField()
    dry_run = serializers.BooleanField(default=True)
