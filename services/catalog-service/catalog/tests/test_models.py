from datetime import timedelta

import pytest
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.utils import timezone

from catalog.models import (
    Brand,
    Category,
    CategorySizeTemplate,
    Collection,
    OutboxEvent,
    Product,
    ProductCategory,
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
    VariantOptionValue,
    compute_combination_key,
)


@pytest.mark.django_db
class TestTaxonomyAndMerchandising:
    def test_brand_name_unique_case_insensitive(self):
        Brand.objects.create(name="Kinetik Studio", slug="kinetik-studio")
        with pytest.raises(IntegrityError), transaction.atomic():
            Brand.objects.create(name="kinetik studio", slug="kinetik-studio-2")

    def test_collection_ends_after_starts_constraint(self):
        now = timezone.now()
        with pytest.raises(IntegrityError), transaction.atomic():
            Collection.objects.create(
                name="Winter Drop",
                slug="winter-drop",
                starts_at=now,
                ends_at=now - timedelta(hours=1),
            )

    def test_tag_name_unique_case_insensitive(self):
        Tag.objects.create(name="Oversized", slug="oversized")
        with pytest.raises(IntegrityError), transaction.atomic():
            Tag.objects.create(name="oversized", slug="oversized-2")

    def test_category_rejects_self_parent_and_cycle(self):
        root = Category.objects.create(name="Apparel", slug="apparel")
        child = Category.objects.create(name="Tees", slug="tees", parent=root)

        root.parent = root
        with pytest.raises(ValidationError, match="own parent"):
            root.full_clean()

        root.parent = child
        with pytest.raises(ValidationError, match="cycle"):
            root.full_clean()


@pytest.mark.django_db
class TestProductAndCategoryRules:
    def test_product_excludes_pricing_and_inventory_fields(self):
        field_names = {f.name for f in Product._meta.get_fields()}
        variant_field_names = {f.name for f in ProductVariant._meta.get_fields()}
        forbidden = {"price", "mrp", "sale_price", "stock", "quantity", "stock_on_hand"}
        assert field_names.isdisjoint(forbidden)
        assert variant_field_names.isdisjoint(forbidden)

    def test_product_supports_review_status(self):
        product = Product.objects.create(
            name="Heavyweight Boxy Tee",
            slug="heavyweight-boxy-tee",
            status=Product.Status.REVIEW,
            gender=Product.Gender.UNISEX,
            fabric="100% Organic Cotton",
            fit_type="Oversized",
        )
        assert product.status == Product.Status.REVIEW

    def test_only_one_primary_category_per_product(self):
        product = Product.objects.create(name="Cargo Pant", slug="cargo-pant")
        cat_a = Category.objects.create(name="Bottoms", slug="bottoms")
        cat_b = Category.objects.create(name="Cargos", slug="cargos")

        ProductCategory.objects.create(product=product, category=cat_a, is_primary=True)
        with pytest.raises(IntegrityError), transaction.atomic():
            ProductCategory.objects.create(product=product, category=cat_b, is_primary=True)

        # Secondary non-primary categories are allowed.
        ProductCategory.objects.create(product=product, category=cat_b, is_primary=False)
        assert product.categories.count() == 2


@pytest.mark.django_db
class TestSizingModels:
    def test_size_template_value_case_insensitive_unique(self):
        system = SizeSystem.objects.create(
            name="Alpha Apparel",
            code="alpha-apparel",
            kind=SizeSystem.Kind.ALPHA,
        )
        template = SizeTemplate.objects.create(
            system=system,
            name="Standard Tops",
            code="standard-tops",
        )
        SizeTemplateValue.objects.create(template=template, label="XL", code="xl")
        with pytest.raises(IntegrityError), transaction.atomic():
            SizeTemplateValue.objects.create(template=template, label="xl", code="xl-2")

    def test_only_one_default_template_per_category(self):
        system = SizeSystem.objects.create(
            name="Footwear UK",
            code="footwear-uk",
            kind=SizeSystem.Kind.FOOTWEAR,
            region="UK",
        )
        cat = Category.objects.create(name="Sneakers", slug="sneakers")
        t1 = SizeTemplate.objects.create(system=system, name="UK Men", code="uk-men")
        t2 = SizeTemplate.objects.create(system=system, name="UK Women", code="uk-women")

        CategorySizeTemplate.objects.create(category=cat, template=t1, is_default=True)
        with pytest.raises(IntegrityError), transaction.atomic():
            CategorySizeTemplate.objects.create(category=cat, template=t2, is_default=True)

    def test_size_chart_and_row_validation(self):
        chart = SizeChart(
            name="Oversized Tee Chart",
            code="oversized-tee-chart",
            unit=SizeChart.Unit.IN,
            columns=[
                {"key": "chest", "label": "Chest"},
                {"key": "length", "label": "Length"},
            ],
        )
        chart.full_clean()
        chart.save()

        valid_row = SizeChartRow(
            chart=chart,
            size_label="M",
            measurements={"chest": 42, "length": 28.5},
        )
        valid_row.full_clean()
        valid_row.save()

        bad_key_row = SizeChartRow(
            chart=chart,
            size_label="L",
            measurements={"waist": 36},
        )
        with pytest.raises(ValidationError, match="Unknown measurement key"):
            bad_key_row.full_clean()

        bad_val_row = SizeChartRow(
            chart=chart,
            size_label="XL",
            measurements={"chest": -1},
        )
        with pytest.raises(ValidationError, match="positive number"):
            bad_val_row.full_clean()


@pytest.mark.django_db
class TestOptionsAndVariantsIntegrity:
    def _create_product_with_options(self, slug="hoodie-01"):
        product = Product.objects.create(name=f"Hoodie {slug}", slug=slug)
        size = ProductOption.objects.create(
            product=product,
            name="Size",
            code="size",
            option_type=ProductOption.OptionType.SIZE,
        )
        color = ProductOption.objects.create(
            product=product,
            name="Colour",
            code="colour",
            option_type=ProductOption.OptionType.COLOR,
        )
        size_m = ProductOptionValue.objects.create(option=size, value="M", code="m")
        size_l = ProductOptionValue.objects.create(option=size, value="L", code="l")
        black = ProductOptionValue.objects.create(
            option=color,
            value="Jet Black",
            code="jet-black",
            hex_color="#111111",
        )
        return product, size, color, size_m, size_l, black

    def test_option_and_value_case_insensitive_uniqueness(self):
        product, size, *_ = self._create_product_with_options()
        with pytest.raises(IntegrityError), transaction.atomic():
            ProductOption.objects.create(product=product, name="size", code="size-2")
        with pytest.raises(IntegrityError), transaction.atomic():
            ProductOptionValue.objects.create(option=size, value="m", code="m-2")

    def test_invalid_hex_color_rejected(self):
        _, _, color, *_ = self._create_product_with_options()
        bad_value = ProductOptionValue(option=color, value="Neon", code="neon", hex_color="red")
        with pytest.raises(ValidationError, match="Hex colour"):
            bad_value.full_clean()

    def test_variant_barcode_allows_multiple_blanks_but_blocks_duplicates(self):
        product, *_ = self._create_product_with_options()
        ProductVariant.objects.create(product=product, sku="SKU-1", barcode="")
        ProductVariant.objects.create(product=product, sku="SKU-2", barcode="")
        ProductVariant.objects.create(product=product, sku="SKU-3", barcode="8901234567890")
        with pytest.raises(IntegrityError), transaction.atomic():
            ProductVariant.objects.create(product=product, sku="SKU-4", barcode="8901234567890")

    def test_variant_combination_key_prevents_duplicate_combinations(self):
        product, _, _, size_m, _, black = self._create_product_with_options()
        key_a = compute_combination_key([size_m.id, black.id])
        key_b = compute_combination_key([black.id, size_m.id])
        assert key_a == key_b

        ProductVariant.objects.create(product=product, sku="SKU-BLK-M-1", combination_key=key_a)
        with pytest.raises(IntegrityError), transaction.atomic():
            ProductVariant.objects.create(product=product, sku="SKU-BLK-M-2", combination_key=key_b)

    def test_variant_cannot_have_two_values_for_same_option(self):
        product, _, _, size_m, size_l, _ = self._create_product_with_options()
        variant = ProductVariant.objects.create(product=product, sku="SKU-DUP-OPT")

        first = VariantOptionValue(variant=variant, option_value=size_m)
        first.full_clean()
        first.save()

        with pytest.raises(IntegrityError), transaction.atomic():
            VariantOptionValue.objects.create(variant=variant, option_value=size_l)

    def test_variant_rejects_cross_product_option_value_and_mismatched_option(self):
        product_a, size_a, color_a, _, _, _ = self._create_product_with_options("hoodie-a")
        _, _, _, size_m_b, _, _ = self._create_product_with_options("hoodie-b")
        variant_a = ProductVariant.objects.create(product=product_a, sku="SKU-A")

        cross_product = VariantOptionValue(variant=variant_a, option_value=size_m_b)
        with pytest.raises(ValidationError) as exc_info:
            cross_product.full_clean()
        assert "option_value" in exc_info.value.message_dict
        assert "option" not in exc_info.value.message_dict

        size_m_a = ProductOptionValue.objects.create(option=size_a, value="S", code="s")
        mismatched = VariantOptionValue(
            variant=variant_a,
            option=color_a,
            option_value=size_m_a,
        )
        with pytest.raises(ValidationError, match="Option must match"):
            mismatched.full_clean()


@pytest.mark.django_db
class TestProductMediaAndOutbox:
    def test_media_primary_uniqueness_and_deleted_reuse(self):
        product = Product.objects.create(name="Graphic Tee", slug="graphic-tee")
        m1 = ProductMedia.objects.create(
            product=product,
            storage_bucket="bucket",
            object_key="products/graphic-tee/front-1.webp",
            content_type="image/webp",
            file_size=12000,
            is_primary=True,
            upload_status=ProductMedia.UploadStatus.READY,
        )
        with pytest.raises(IntegrityError), transaction.atomic():
            ProductMedia.objects.create(
                product=product,
                storage_bucket="bucket",
                object_key="products/graphic-tee/front-2.webp",
                content_type="image/webp",
                file_size=14000,
                is_primary=True,
                upload_status=ProductMedia.UploadStatus.READY,
            )

        m1.upload_status = ProductMedia.UploadStatus.DELETED
        m1.save(update_fields=["upload_status"])

        # After soft deletion, a new primary image can be assigned cleanly.
        m2 = ProductMedia.objects.create(
            product=product,
            storage_bucket="bucket",
            object_key="products/graphic-tee/front-3.webp",
            content_type="image/webp",
            file_size=15000,
            is_primary=True,
            upload_status=ProductMedia.UploadStatus.READY,
        )
        assert m2.is_primary is True

    def test_media_video_duration_constraint_and_cross_product_validation(self):
        p1 = Product.objects.create(name="Tee One", slug="tee-one")
        p2 = Product.objects.create(name="Tee Two", slug="tee-two")
        v2 = ProductVariant.objects.create(product=p2, sku="SKU-P2")

        with pytest.raises(IntegrityError), transaction.atomic():
            ProductMedia.objects.create(
                product=p1,
                media_type=ProductMedia.MediaType.IMAGE,
                storage_bucket="bucket",
                object_key="products/tee-one/bad-img.webp",
                content_type="image/webp",
                duration_seconds=12,
            )

        bad_variant_media = ProductMedia(
            product=p1,
            variant=v2,
            storage_bucket="bucket",
            object_key="products/tee-one/wrong-variant.webp",
            content_type="image/webp",
        )
        with pytest.raises(ValidationError, match="same product"):
            bad_variant_media.full_clean()

    def test_outbox_event_idempotency_key_unique(self):
        product = Product.objects.create(name="Track Jacket", slug="track-jacket")
        OutboxEvent.objects.create(
            aggregate_type="Product",
            aggregate_id=product.id,
            event_type="catalog.product.published",
            event_version=1,
            idempotency_key=f"product.published:{product.id}:v1",
            payload={"product_id": str(product.id)},
        )
        with pytest.raises(IntegrityError), transaction.atomic():
            OutboxEvent.objects.create(
                aggregate_type="Product",
                aggregate_id=product.id,
                event_type="catalog.product.published",
                event_version=1,
                idempotency_key=f"product.published:{product.id}:v1",
                payload={"product_id": str(product.id)},
            )
