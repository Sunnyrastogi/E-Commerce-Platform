from django.db.models import Count, Prefetch, Q, QuerySet

from catalog.models import (
    Category,
    Collection,
    Product,
    ProductMedia,
    ProductOption,
    ProductVariant,
    SizeChart,
)


def resolve_size_chart(product: Product) -> SizeChart | None:
    """Return the product's override chart, or fall back to its primary category's chart."""
    if product.size_chart_id:
        return product.size_chart
    primary = (
        product.product_categories.select_related("category__default_size_chart")
        .filter(is_primary=True)
        .first()
    )
    if primary and primary.category.default_size_chart_id:
        return primary.category.default_size_chart
    any_cat = (
        product.product_categories.select_related("category__default_size_chart")
        .filter(category__default_size_chart__isnull=False)
        .first()
    )
    return any_cat.category.default_size_chart if any_cat else None


def convert_size_chart_measurements(chart: SizeChart, target_unit: str) -> list[dict]:
    """Return chart rows converted cleanly to CM or IN without duplicating DB storage."""
    target = target_unit.upper()
    if target not in {SizeChart.Unit.CM, SizeChart.Unit.IN}:
        target = chart.unit

    factor = 1.0
    if chart.unit == SizeChart.Unit.IN and target == SizeChart.Unit.CM:
        factor = 2.54
    elif chart.unit == SizeChart.Unit.CM and target == SizeChart.Unit.IN:
        factor = 1 / 2.54

    rows = []
    for row in chart.rows.all().order_by("display_order", "size_label"):
        converted = {
            k: round(float(v) * factor, 1) if factor != 1.0 else v
            for k, v in row.measurements.items()
        }
        rows.append(
            {
                "id": str(row.id),
                "size_label": row.size_label,
                "display_order": row.display_order,
                "measurements": converted,
            }
        )
    return rows


def get_base_product_queryset(*, public_only: bool = True) -> QuerySet[Product]:
    media_qs = ProductMedia.objects.exclude(
        upload_status=ProductMedia.UploadStatus.DELETED
    ).order_by("sort_order", "created_at")
    if public_only:
        media_qs = media_qs.filter(upload_status=ProductMedia.UploadStatus.READY)

    variants_qs = ProductVariant.objects.prefetch_related(
        "option_values__option",
        "option_values__option_value",
    )
    if public_only:
        variants_qs = variants_qs.filter(is_active=True)

    qs = Product.objects.select_related("brand", "size_chart").prefetch_related(
        "categories",
        "collections",
        "tags",
        Prefetch("options", queryset=ProductOption.objects.prefetch_related("values")),
        Prefetch("variants", queryset=variants_qs),
        Prefetch("media", queryset=media_qs),
    )
    if public_only:
        qs = qs.filter(status=Product.Status.ACTIVE)
    return qs


def filter_products(qs: QuerySet[Product], params: dict) -> QuerySet[Product]:
    """Apply structured storefront/admin filters and sorting."""
    search = (params.get("q") or "").strip()
    if search:
        qs = qs.filter(
            Q(name__icontains=search)
            | Q(short_description__icontains=search)
            | Q(description__icontains=search)
            | Q(search_keywords__icontains=search)
            | Q(product_type__icontains=search)
            | Q(fabric__icontains=search)
            | Q(brand__name__icontains=search)
        )

    if status := params.get("status"):
        qs = qs.filter(status=status.upper())
    if gender := params.get("gender"):
        qs = qs.filter(gender=gender.upper())
    if category := params.get("category"):
        qs = qs.filter(Q(categories__slug=category) | Q(categories__parent__slug=category))
    if collection := params.get("collection"):
        qs = qs.filter(collections__slug=collection)
    if brand := params.get("brand"):
        qs = qs.filter(brand__slug=brand)
    if fit := params.get("fit"):
        qs = qs.filter(fit_type__iexact=fit)
    if fabric := params.get("fabric"):
        qs = qs.filter(fabric__icontains=fabric)
    if size := params.get("size"):
        qs = qs.filter(
            options__option_type=ProductOption.OptionType.SIZE,
            options__values__value__iexact=size,
        )
    if color := params.get("color"):
        qs = qs.filter(
            options__option_type=ProductOption.OptionType.COLOR,
            options__values__code__iexact=color,
        )

    sort_map = {
        "newest": "-published_at",
        "oldest": "created_at",
        "name_asc": "name",
        "name_desc": "-name",
        "updated": "-updated_at",
    }
    ordering = sort_map.get(params.get("sort", "newest"), "-created_at")
    return qs.distinct().order_by(ordering, "-created_at")


def build_product_facets(qs: QuerySet[Product]) -> dict:
    """Compute facet counts matching the currently filtered catalog queryset."""
    return {
        "genders": list(
            qs.values("gender").annotate(count=Count("id", distinct=True)).order_by("gender")
        ),
        "fits": list(
            qs.exclude(fit_type="")
            .values("fit_type")
            .annotate(count=Count("id", distinct=True))
            .order_by("fit_type")
        ),
        "fabrics": list(
            qs.exclude(fabric="")
            .values("fabric")
            .annotate(count=Count("id", distinct=True))
            .order_by("fabric")
        ),
        "categories": list(
            Category.objects.filter(products__in=qs, is_active=True)
            .values("name", "slug")
            .annotate(count=Count("products", distinct=True))
            .order_by("name")
        ),
        "collections": list(
            Collection.objects.filter(products__in=qs, is_active=True)
            .values("name", "slug")
            .annotate(count=Count("products", distinct=True))
            .order_by("name")
        ),
    }
