from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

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
    SizeChart,
    SizeChartRow,
    SizeSystem,
    SizeTemplate,
    SizeTemplateValue,
    Tag,
)
from catalog.services import apply_size_template_to_product, generate_variant_matrix


class Command(BaseCommand):
    help = "Idempotently seed GENSWAG starter catalog data."

    @transaction.atomic
    def handle(self, *args, **options):
        brand, _ = Brand.objects.get_or_create(
            slug="genswag",
            defaults={
                "name": "GENSWAG",
                "description": "Original international streetwear engineered for everyday motion.",
            },
        )

        # Size systems & templates
        alpha_sys, _ = SizeSystem.objects.get_or_create(
            code="alpha-apparel",
            defaults={"name": "Alpha Apparel", "kind": SizeSystem.Kind.ALPHA, "region": "GLOBAL"},
        )
        numeric_sys, _ = SizeSystem.objects.get_or_create(
            code="numeric-waist",
            defaults={"name": "Numeric Waist", "kind": SizeSystem.Kind.NUMERIC, "region": "GLOBAL"},
        )
        uk_foot_sys, _ = SizeSystem.objects.get_or_create(
            code="uk-footwear",
            defaults={"name": "UK Footwear", "kind": SizeSystem.Kind.FOOTWEAR, "region": "UK"},
        )
        one_size_sys, _ = SizeSystem.objects.get_or_create(
            code="one-size",
            defaults={"name": "One Size", "kind": SizeSystem.Kind.ONE_SIZE, "region": "GLOBAL"},
        )

        alpha_tpl, _ = SizeTemplate.objects.get_or_create(
            code="alpha-standard",
            defaults={"system": alpha_sys, "name": "Standard Alpha (XXS-5XL)"},
        )
        for idx, lbl in enumerate(["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL", "5XL"]):
            SizeTemplateValue.objects.get_or_create(
                template=alpha_tpl,
                code=lbl.lower(),
                defaults={"label": lbl, "display_order": idx},
            )

        numeric_tpl, _ = SizeTemplate.objects.get_or_create(
            code="waist-even",
            defaults={"system": numeric_sys, "name": "Waist Sizing (26-44)"},
        )
        for idx, lbl in enumerate(["26", "28", "30", "32", "34", "36", "38", "40", "42", "44"]):
            SizeTemplateValue.objects.get_or_create(
                template=numeric_tpl,
                code=lbl,
                defaults={"label": lbl, "display_order": idx},
            )

        uk_tpl, _ = SizeTemplate.objects.get_or_create(
            code="footwear-uk-6-12",
            defaults={"system": uk_foot_sys, "name": "UK Footwear (6-12)"},
        )
        for idx, lbl in enumerate(["UK 6", "UK 7", "UK 8", "UK 9", "UK 10", "UK 11", "UK 12"]):
            SizeTemplateValue.objects.get_or_create(
                template=uk_tpl,
                code=lbl.lower().replace(" ", "-"),
                defaults={"label": lbl, "display_order": idx},
            )

        one_tpl, _ = SizeTemplate.objects.get_or_create(
            code="free-size",
            defaults={"system": one_size_sys, "name": "Free / One Size"},
        )
        SizeTemplateValue.objects.get_or_create(
            template=one_tpl,
            code="one-size",
            defaults={"label": "One Size", "display_order": 0},
        )

        # Reusable size chart
        tops_chart, _ = SizeChart.objects.get_or_create(
            code="oversized-tops-in",
            defaults={
                "name": "Oversized Tops Guide",
                "size_system": alpha_sys,
                "unit": SizeChart.Unit.IN,
                "columns": [
                    {"key": "chest", "label": "Chest"},
                    {"key": "shoulder", "label": "Shoulder"},
                    {"key": "length", "label": "Length"},
                ],
                "fit_guidance": "Drop-shoulder relaxed cut. Size down for a closer fit.",
            },
        )
        for idx, (label, meas) in enumerate(
            [
                ("XS", {"chest": 40, "shoulder": 19.5, "length": 27}),
                ("S", {"chest": 42, "shoulder": 20.5, "length": 28}),
                ("M", {"chest": 44, "shoulder": 21.5, "length": 29}),
                ("L", {"chest": 46, "shoulder": 22.5, "length": 30}),
                ("XL", {"chest": 48, "shoulder": 23.5, "length": 31}),
                ("XXL", {"chest": 50, "shoulder": 24.5, "length": 31.5}),
            ]
        ):
            SizeChartRow.objects.get_or_create(
                chart=tops_chart,
                size_label=label,
                defaults={"display_order": idx, "measurements": meas},
            )

        # Categories
        men, _ = Category.objects.get_or_create(
            slug="men", defaults={"name": "Men", "sort_order": 1}
        )
        women, _ = Category.objects.get_or_create(
            slug="women", defaults={"name": "Women", "sort_order": 2}
        )
        unisex, _ = Category.objects.get_or_create(
            slug="unisex", defaults={"name": "Unisex", "sort_order": 3}
        )
        tees, _ = Category.objects.get_or_create(
            slug="oversized-tees",
            defaults={
                "name": "Oversized Tees",
                "parent": unisex,
                "default_size_chart": tops_chart,
                "sort_order": 1,
            },
        )
        hoodies, _ = Category.objects.get_or_create(
            slug="hoodies",
            defaults={
                "name": "Hoodies",
                "parent": unisex,
                "default_size_chart": tops_chart,
                "sort_order": 2,
            },
        )
        cargos, _ = Category.objects.get_or_create(
            slug="cargos-trousers",
            defaults={"name": "Cargos & Trousers", "parent": men, "sort_order": 3},
        )
        footwear, _ = Category.objects.get_or_create(
            slug="footwear",
            defaults={"name": "Footwear", "parent": unisex, "sort_order": 4},
        )
        CategorySizeTemplate.objects.get_or_create(
            category=tees, template=alpha_tpl, defaults={"is_default": True}
        )
        CategorySizeTemplate.objects.get_or_create(
            category=hoodies, template=alpha_tpl, defaults={"is_default": True}
        )
        CategorySizeTemplate.objects.get_or_create(
            category=cargos, template=numeric_tpl, defaults={"is_default": True}
        )
        CategorySizeTemplate.objects.get_or_create(
            category=footwear, template=uk_tpl, defaults={"is_default": True}
        )

        # Collections & tags
        new_drop, _ = Collection.objects.get_or_create(
            slug="drop-01-concrete-pulse",
            defaults={"name": "Drop 01: Concrete Pulse", "sort_order": 1},
        )
        bestsellers, _ = Collection.objects.get_or_create(
            slug="bestsellers",
            defaults={"name": "Bestsellers", "sort_order": 2},
        )
        tag_heavy, _ = Tag.objects.get_or_create(
            slug="heavyweight",
            defaults={"name": "Heavyweight"},
        )

        samples = [
            {
                "name": "Monolith 280GSM Oversized Tee",
                "slug": "monolith-280gsm-oversized-tee",
                "gender": Product.Gender.UNISEX,
                "category": tees,
                "product_type": "Oversized T-Shirt",
                "fabric": "100% Combed Cotton",
                "fit_type": "Oversized",
                "template": alpha_tpl,
                "colors": [("Obsidian", "#111113"), ("Chalk", "#F2EFEA"), ("Slate", "#54606E")],
                "prefix": "MNT",
            },
            {
                "name": "Studio Acid-Wash Graphic Tee",
                "slug": "studio-acid-wash-graphic-tee",
                "gender": Product.Gender.MEN,
                "category": tees,
                "product_type": "Graphic T-Shirt",
                "fabric": "100% Cotton Single Jersey",
                "fit_type": "Relaxed",
                "template": alpha_tpl,
                "colors": [("Charcoal", "#2A2B2E"), ("Oxblood", "#5E2329")],
                "prefix": "SAG",
            },
            {
                "name": "Boxy Loopback Heavy Hoodie",
                "slug": "boxy-loopback-heavy-hoodie",
                "gender": Product.Gender.UNISEX,
                "category": hoodies,
                "product_type": "Hoodie",
                "fabric": "420GSM French Terry",
                "fit_type": "Oversized",
                "template": alpha_tpl,
                "colors": [("Ash Grey", "#9CA3AF"), ("Void Black", "#0D0D0F")],
                "prefix": "BLH",
            },
            {
                "name": "Utility Ripstop Cargo Pant",
                "slug": "utility-ripstop-cargo-pant",
                "gender": Product.Gender.MEN,
                "category": cargos,
                "product_type": "Cargo Trousers",
                "fabric": "Cotton Nylon Ripstop",
                "fit_type": "Relaxed",
                "template": numeric_tpl,
                "colors": [("Olive Drab", "#4A5240"), ("Tarmac", "#1F2124")],
                "prefix": "URC",
            },
            {
                "name": "Apex Low Court Sneaker",
                "slug": "apex-low-court-sneaker",
                "gender": Product.Gender.UNISEX,
                "category": footwear,
                "product_type": "Sneaker",
                "fabric": "Full-Grain Leather & Suede",
                "fit_type": "Regular",
                "template": uk_tpl,
                "colors": [("Bone / Ink", "#E7E1D6"), ("Carbon", "#18181B")],
                "prefix": "ALC",
            },
            {
                "name": "Cropped Ribbed Tech Tank",
                "slug": "cropped-ribbed-tech-tank",
                "gender": Product.Gender.WOMEN,
                "category": women,
                "product_type": "Top",
                "fabric": "Organic Rib Cotton",
                "fit_type": "Slim",
                "template": alpha_tpl,
                "colors": [("Alabaster", "#F6F4EF"), ("Espresso", "#3D2B24")],
                "prefix": "CRT",
            },
        ]

        for spec in samples:
            product, created = Product.objects.get_or_create(
                slug=spec["slug"],
                defaults={
                    "name": spec["name"],
                    "short_description": (
                        f"{spec['fit_type']} fit {spec['product_type'].lower()} "
                        f"crafted in {spec['fabric'].lower()}."
                    ),
                    "description": (
                        f"Designed in Mumbai and Seoul for global street rotation. "
                        f"Constructed from {spec['fabric']} with reinforced double-needle "
                        f"stitching and garment-washed handfeel."
                    ),
                    "status": Product.Status.ACTIVE,
                    "brand": brand,
                    "gender": spec["gender"],
                    "product_type": spec["product_type"],
                    "fabric": spec["fabric"],
                    "fit_type": spec["fit_type"],
                    "season": "AW26",
                    "country_of_origin": "India",
                    "published_at": timezone.now(),
                    "size_chart": tops_chart if spec["template"] == alpha_tpl else None,
                },
            )
            if not created:
                continue
            ProductCategory.objects.create(
                product=product, category=spec["category"], is_primary=True
            )
            ProductCollection.objects.create(product=product, collection=new_drop)
            ProductCollection.objects.create(product=product, collection=bestsellers)
            product.tags.add(tag_heavy)

            apply_size_template_to_product(product=product, template=spec["template"])
            color_opt = ProductOption.objects.create(
                product=product,
                name="Colour",
                code="colour",
                option_type=ProductOption.OptionType.COLOR,
                display_order=1,
            )
            for idx, (cname, hex_code) in enumerate(spec["colors"]):
                ProductOptionValue.objects.create(
                    option=color_opt,
                    value=cname,
                    code=cname.lower().replace(" / ", "-").replace(" ", "-"),
                    hex_color=hex_code,
                    display_order=idx,
                )
            generate_variant_matrix(product=product, sku_prefix=spec["prefix"])

            ProductMedia.objects.create(
                product=product,
                media_type=ProductMedia.MediaType.IMAGE,
                role=ProductMedia.Role.FRONT,
                upload_status=ProductMedia.UploadStatus.READY,
                storage_bucket="ecommerce-catalog-media-dev",
                object_key=f"seed/{product.slug}-front.jpg",
                content_type="image/jpeg",
                file_size=245000,
                alt_text=f"{product.name} front view",
                sort_order=0,
                is_primary=True,
            )

        self.stdout.write(self.style.SUCCESS("Seeded GENSWAG catalog data successfully."))
