import csv
import io

from django.db import transaction
from django.utils.text import slugify

from catalog.models import Brand, Category, Product, ProductCategory

CSV_EXPORT_COLUMNS = [
    "name",
    "slug",
    "short_description",
    "status",
    "gender",
    "brand",
    "primary_category",
    "product_type",
    "fabric",
    "fit_type",
    "pattern",
    "occasion",
    "season",
    "country_of_origin",
]


def preview_and_import_products_csv(*, csv_content: str, dry_run: bool = True) -> dict:
    """
    Parse a CSV of catalog products, validate every row, and either return a preview
    report (dry_run=True) or persist valid rows inside a transaction.
    """
    reader = csv.DictReader(io.StringIO(csv_content))
    rows_report: list[dict] = []
    created_ids: list[str] = []
    error_count = 0

    with transaction.atomic():
        for line_num, raw_row in enumerate(reader, start=2):
            name = (raw_row.get("name") or "").strip()
            slug = slugify((raw_row.get("slug") or name).strip())[:280]
            gender = (raw_row.get("gender") or Product.Gender.UNISEX).strip().upper()
            brand_name = (raw_row.get("brand") or "").strip()
            category_slug = slugify((raw_row.get("primary_category") or "").strip())

            row_errors: list[str] = []
            if not name:
                row_errors.append("Missing required column 'name'.")
            if not slug:
                row_errors.append("Could not derive a valid slug.")
            if Product.objects.filter(slug=slug).exists():
                row_errors.append(f"Product with slug '{slug}' already exists.")
            if gender not in Product.Gender.values:
                row_errors.append(f"Invalid gender '{gender}'.")

            category = None
            if category_slug:
                category = Category.objects.filter(slug=category_slug).first()
                if category is None:
                    row_errors.append(f"Category slug '{category_slug}' not found.")

            if row_errors:
                error_count += 1
                rows_report.append(
                    {"row": line_num, "slug": slug, "valid": False, "errors": row_errors}
                )
                continue

            if not dry_run:
                brand = None
                if brand_name:
                    brand, _ = Brand.objects.get_or_create(
                        slug=slugify(brand_name),
                        defaults={"name": brand_name},
                    )
                product = Product.objects.create(
                    name=name,
                    slug=slug,
                    short_description=(raw_row.get("short_description") or "").strip()[:500],
                    status=Product.Status.DRAFT,
                    gender=gender,
                    brand=brand,
                    product_type=(raw_row.get("product_type") or "").strip()[:100],
                    fabric=(raw_row.get("fabric") or "").strip()[:120],
                    fit_type=(raw_row.get("fit_type") or "").strip()[:100],
                    pattern=(raw_row.get("pattern") or "").strip()[:100],
                    occasion=(raw_row.get("occasion") or "").strip()[:120],
                    season=(raw_row.get("season") or "").strip()[:80],
                    country_of_origin=(raw_row.get("country_of_origin") or "").strip()[:100],
                )
                if category is not None:
                    ProductCategory.objects.create(
                        product=product,
                        category=category,
                        is_primary=True,
                    )
                created_ids.append(str(product.id))

            rows_report.append({"row": line_num, "slug": slug, "valid": True, "errors": []})

    return {
        "dry_run": dry_run,
        "total_rows": len(rows_report),
        "valid_rows": len(rows_report) - error_count,
        "error_rows": error_count,
        "created_product_ids": created_ids,
        "rows": rows_report,
    }


def export_products_csv() -> str:
    buffer = io.StringIO()
    writer = csv.DictWriter(buffer, fieldnames=CSV_EXPORT_COLUMNS)
    writer.writeheader()
    qs = Product.objects.select_related("brand").prefetch_related(
        "product_categories__category"
    )
    for product in qs:
        primary_rel = next(
            (rel for rel in product.product_categories.all() if rel.is_primary),
            None,
        )
        writer.writerow(
            {
                "name": product.name,
                "slug": product.slug,
                "short_description": product.short_description,
                "status": product.status,
                "gender": product.gender,
                "brand": product.brand.name if product.brand else "",
                "primary_category": primary_rel.category.slug if primary_rel else "",
                "product_type": product.product_type,
                "fabric": product.fabric,
                "fit_type": product.fit_type,
                "pattern": product.pattern,
                "occasion": product.occasion,
                "season": product.season,
                "country_of_origin": product.country_of_origin,
            }
        )
    return buffer.getvalue()
