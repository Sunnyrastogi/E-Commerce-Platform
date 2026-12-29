import pytest
from django.contrib.auth import get_user_model
from django.core.management import call_command
from rest_framework.test import APIClient

from catalog.models import (
    Category,
    OutboxEvent,
    Product,
    ProductCategory,
    ProductMedia,
    ProductOption,
    ProductOptionValue,
    SizeSystem,
    SizeTemplate,
    SizeTemplateValue,
)


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def admin_client():
    user_model = get_user_model()
    staff = user_model.objects.create_user(
        username="catalog-admin",
        password="strong-test-password",
        is_staff=True,
    )
    client = APIClient()
    client.force_authenticate(user=staff)
    return client


@pytest.fixture
def sample_product_setup():
    cat = Category.objects.create(name="Tees", slug="tees")
    sys = SizeSystem.objects.create(
        name="Alpha", code="alpha", kind=SizeSystem.Kind.ALPHA
    )
    tpl = SizeTemplate.objects.create(system=sys, name="Alpha Std", code="alpha-std")
    SizeTemplateValue.objects.create(template=tpl, label="M", code="m", display_order=0)
    SizeTemplateValue.objects.create(template=tpl, label="L", code="l", display_order=1)
    product = Product.objects.create(
        name="Drop Shoulder Tee",
        slug="drop-shoulder-tee",
        gender=Product.Gender.UNISEX,
        fit_type="Oversized",
        fabric="Cotton",
    )
    ProductCategory.objects.create(product=product, category=cat, is_primary=True)
    return product, cat, tpl


@pytest.mark.django_db
class TestCatalogAPIs:
    def test_health_endpoints(self, api_client):
        assert api_client.get("/health/live/").status_code == 200
        assert api_client.get("/health/ready/").status_code == 200

    def test_admin_endpoints_reject_unauthenticated(self, api_client):
        assert api_client.get("/api/v1/admin/catalog/products/").status_code in {401, 403}

    def test_apply_template_generate_variants_and_publish_workflow(
        self, admin_client, api_client, sample_product_setup
    ):
        product, _, tpl = sample_product_setup

        # Publishing before variants exist must fail cleanly with 400.
        fail_pub = admin_client.post(
            f"/api/v1/admin/catalog/products/{product.id}/transition/",
            {"status": "ACTIVE"},
            format="json",
        )
        assert fail_pub.status_code == 400
        assert "variants" in fail_pub.data

        # Apply size template + add colour option.
        res_tpl = admin_client.post(
            f"/api/v1/admin/catalog/products/{product.id}/apply-size-template/",
            {"template_id": str(tpl.id), "option_name": "Size"},
            format="json",
        )
        assert res_tpl.status_code == 200
        color_opt = ProductOption.objects.create(
            product=product,
            name="Colour",
            code="colour",
            option_type=ProductOption.OptionType.COLOR,
        )
        black = ProductOptionValue.objects.create(
            option=color_opt, value="Black", code="black", hex_color="#111111"
        )
        white = ProductOptionValue.objects.create(
            option=color_opt, value="White", code="white", hex_color="#FFFFFF"
        )

        # Generate variants excluding (M, White).
        size_m = ProductOptionValue.objects.get(option__product=product, value="M")
        res_gen = admin_client.post(
            f"/api/v1/admin/catalog/products/{product.id}/generate-variants/",
            {
                "sku_prefix": "DST",
                "excluded_combinations": [[str(size_m.id), str(white.id)]],
            },
            format="json",
        )
        assert res_gen.status_code == 201
        assert res_gen.data["created_count"] == 3  # 2x2 minus 1 excluded

        # Re-running generation is idempotent.
        res_gen_2 = admin_client.post(
            f"/api/v1/admin/catalog/products/{product.id}/generate-variants/",
            {
                "sku_prefix": "DST",
                "excluded_combinations": [[str(size_m.id), str(white.id)]],
            },
            format="json",
        )
        assert res_gen_2.status_code == 201
        assert res_gen_2.data["created_count"] == 0
        assert res_gen_2.data["skipped_count"] == 3

        # Transition DRAFT -> REVIEW -> ACTIVE.
        assert (
            admin_client.post(
                f"/api/v1/admin/catalog/products/{product.id}/transition/",
                {"status": "REVIEW"},
                format="json",
            ).status_code
            == 200
        )
        assert (
            admin_client.post(
                f"/api/v1/admin/catalog/products/{product.id}/transition/",
                {"status": "ACTIVE"},
                format="json",
            ).status_code
            == 200
        )
        assert OutboxEvent.objects.filter(event_type="catalog.product.active").exists()

        # Public listing + detail + facets now expose the active product.
        list_res = api_client.get("/api/v1/catalog/products/?fit=Oversized&size=L")
        assert list_res.status_code == 200
        assert list_res.data["count"] == 1

        detail_res = api_client.get(f"/api/v1/catalog/products/{product.slug}/")
        assert detail_res.status_code == 200
        assert len(detail_res.data["variants"]) == 3
        assert len(detail_res.data["color_swatches"]) == 2
        assert black.code in {s["code"] for s in detail_res.data["color_swatches"]}

        facets_res = api_client.get("/api/v1/catalog/products/facets/")
        assert facets_res.status_code == 200
        assert facets_res.data["fits"][0]["fit_type"] == "Oversized"

    def test_duplicate_product_and_csv_import_preview(self, admin_client, sample_product_setup):
        product, _, _ = sample_product_setup
        dup_res = admin_client.post(
            f"/api/v1/admin/catalog/products/{product.id}/duplicate/",
            {"name": "Drop Shoulder Tee V2"},
            format="json",
        )
        assert dup_res.status_code == 201
        assert dup_res.data["status"] == Product.Status.DRAFT
        assert dup_res.data["name"] == "Drop Shoulder Tee V2"

        csv_data = (
            "name,slug,gender,brand,primary_category,fabric,fit_type\n"
            "New Graphic Tee,new-graphic-tee,UNISEX,Kinetik Supply,tees,Cotton,Oversized\n"
            ",bad-row,INVALID,Kinetik Supply,missing-cat,Cotton,Slim\n"
        )
        preview = admin_client.post(
            "/api/v1/admin/catalog/products/import-csv/",
            {"csv_content": csv_data, "dry_run": True},
            format="json",
        )
        assert preview.status_code == 200
        assert preview.data["valid_rows"] == 1
        assert preview.data["error_rows"] == 1
        assert not Product.objects.filter(slug="new-graphic-tee").exists()

    def test_media_presign_complete_and_reject_invalid_type(
        self, admin_client, sample_product_setup
    ):
        product, _, _ = sample_product_setup
        bad = admin_client.post(
            f"/api/v1/admin/catalog/products/{product.id}/media/presign/",
            {"filename": "hack.exe", "content_type": "application/x-msdownload", "file_size": 100},
            format="json",
        )
        assert bad.status_code == 400

        presign = admin_client.post(
            f"/api/v1/admin/catalog/products/{product.id}/media/presign/",
            {
                "filename": "front shot.webp",
                "content_type": "image/webp",
                "file_size": 250000,
                "role": "FRONT",
                "is_primary": True,
            },
            format="json",
        )
        assert presign.status_code == 201
        media_id = presign.data["media"]["id"]
        assert presign.data["media"]["upload_status"] == ProductMedia.UploadStatus.PENDING
        assert presign.data["upload"]["object_key"].startswith(f"catalog/products/{product.id}/")

        complete = admin_client.post(
            f"/api/v1/admin/catalog/media/{media_id}/complete/",
            {"verified_file_size": 250000, "width": 1200, "height": 1600},
            format="json",
        )
        assert complete.status_code == 200
        assert complete.data["upload_status"] == ProductMedia.UploadStatus.READY

    def test_seed_catalog_command_is_idempotent(self):
        call_command("seed_catalog")
        count_1 = Product.objects.count()
        call_command("seed_catalog")
        assert Product.objects.count() == count_1
        assert count_1 >= 6

    def test_admin_accepts_verified_jwt_and_rejects_forged_jwt(self, api_client):
        import base64
        import hashlib
        import hmac
        import json
        import time

        from django.conf import settings

        def _sign(roles, secret):
            h = base64.urlsafe_b64encode(b'{"alg":"HS256","typ":"JWT"}').rstrip(b"=").decode()
            body = json.dumps(
                {"sub": "u1", "roles": roles, "exp": int(time.time()) + 300}
            ).encode()
            p = base64.urlsafe_b64encode(body).rstrip(b"=").decode()
            sig = hmac.new(secret.encode(), f"{h}.{p}".encode(), hashlib.sha256).digest()
            s = base64.urlsafe_b64encode(sig).rstrip(b"=").decode()
            return f"{h}.{p}.{s}"

        forged = _sign(["SUPER_ADMIN"], "wrong-secret")
        assert (
            api_client.get(
                "/api/v1/admin/catalog/products/",
                HTTP_AUTHORIZATION=f"Bearer {forged}",
            ).status_code
            in {401, 403}
        )

        customer = _sign(["CUSTOMER"], settings.IDENTITY_JWT_SECRET)
        assert (
            api_client.get(
                "/api/v1/admin/catalog/products/",
                HTTP_AUTHORIZATION=f"Bearer {customer}",
            ).status_code
            in {401, 403}
        )

        valid_pm = _sign(["PRODUCT_MANAGER"], settings.IDENTITY_JWT_SECRET)
        assert (
            api_client.get(
                "/api/v1/admin/catalog/products/",
                HTTP_AUTHORIZATION=f"Bearer {valid_pm}",
            ).status_code
            == 200
        )

    def test_local_media_put_get_and_path_traversal_blocked(self, api_client):
        res_put = api_client.put(
            "/media-local/tests/sample-pixel.png",
            data=b"PNGDATA123",
            content_type="image/png",
        )
        assert res_put.status_code == 200
        res_get = api_client.get("/media-local/tests/sample-pixel.png")
        assert res_get.status_code == 200
        bad = api_client.get("/media-local/../../config/settings.py")
        assert bad.status_code == 404
