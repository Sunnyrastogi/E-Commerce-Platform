import mimetypes
from pathlib import Path

from django.conf import settings
from django.contrib import admin
from django.http import FileResponse, Http404, HttpResponse, JsonResponse
from django.urls import include, path
from django.views.decorators.csrf import csrf_exempt
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from catalog.api.views import HealthLiveView, HealthReadyView


@csrf_exempt
def local_media_view(request, object_key: str):
    """Serve/store local media objects safely during local dev (replaces S3 when unconfigured)."""
    root: Path = Path(settings.CATALOG_LOCAL_MEDIA_ROOT).resolve()
    target = (root / object_key).resolve()
    if root not in target.parents:
        raise Http404("Invalid object key")

    if request.method == "PUT":
        if not request.body:
            return HttpResponse("Empty upload body", status=400)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(request.body)
        return HttpResponse(status=200)

    if not target.exists() or not target.is_file():
        raise Http404("Media object not found")
    content_type, _ = mimetypes.guess_type(str(target))
    return FileResponse(open(target, "rb"), content_type=content_type or "application/octet-stream")


def service_index(request):
    return JsonResponse(
        {
            "service": "catalog-service",
            "status": "ok",
            "endpoints": {
                "docs": "/api/docs/",
                "schema": "/api/schema/",
                "products": "/api/v1/catalog/products/",
                "categories": "/api/v1/catalog/categories/",
                "collections": "/api/v1/catalog/collections/",
                "brands": "/api/v1/catalog/brands/",
                "admin": "/admin/",
                "health_live": "/health/live/",
                "health_ready": "/health/ready/",
                "media_local": "/media-local/<object_key>",
            },
        }
    )


urlpatterns = [
    path("", service_index, name="service-index"),
    path("media-local/<path:object_key>", local_media_view, name="local-media"),
    path("admin/", admin.site.urls),
    path("health/live/", HealthLiveView.as_view(), name="health-live"),
    path("health/ready/", HealthReadyView.as_view(), name="health-ready"),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/v1/", include("catalog.api.urls")),
]
