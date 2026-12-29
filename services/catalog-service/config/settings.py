"""
Django settings for catalog-service.
"""

from pathlib import Path

import environ
from django.core.exceptions import ImproperlyConfigured

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent

env = environ.Env()

# Load monorepo root .env when running locally; containers provide OS env vars directly.
ROOT_ENV_FILE = BASE_DIR.parent.parent / ".env"
if ROOT_ENV_FILE.exists():
    env.read_env(ROOT_ENV_FILE)

_INSECURE_DEFAULT_SECRET_KEY = "django-insecure-suyp7!2(_&0$i3+_3q!nv7zbk2z2&eezzu+6%*%b=55ev7+7cg"

DEBUG = env.bool("DJANGO_DEBUG", default=True)
SECRET_KEY = env("DJANGO_SECRET_KEY", default=_INSECURE_DEFAULT_SECRET_KEY)

if not DEBUG and SECRET_KEY == _INSECURE_DEFAULT_SECRET_KEY:
    raise ImproperlyConfigured(
        "DJANGO_SECRET_KEY must be set to a secure value when DJANGO_DEBUG is false."
    )

ALLOWED_HOSTS = env.list(
    "DJANGO_ALLOWED_HOSTS",
    default=["127.0.0.1", "localhost"] if DEBUG else [],
)

# Application definition
INSTALLED_APPS = [
    # Django apps
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # Third-party apps
    "rest_framework",
    "drf_spectacular",
    # Local apps
    "catalog.apps.CatalogConfig",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "config.cors.LocalDevCorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"

# Database (PostgreSQL — owned exclusively by catalog-service)
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": env("CATALOG_DB_NAME"),
        "USER": env("CATALOG_DB_USER"),
        "PASSWORD": env("CATALOG_DB_PASSWORD"),
        "HOST": env("CATALOG_DB_HOST"),
        "PORT": env("CATALOG_DB_PORT"),
    }
}

# Django REST Framework defaults (public read APIs & auth policies refined in Phase 2)
REST_FRAMEWORK = {
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 24,
}

SPECTACULAR_SETTINGS = {
    "TITLE": "Catalog Service API",
    "DESCRIPTION": "Product catalogue, taxonomy, sizing, variants, and media APIs.",
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
}

# Shared JWT signing secret (must be set explicitly to a strong random secret in production)
IDENTITY_JWT_SECRET = env(
    "IDENTITY_JWT_SECRET",
    default="genswag-local-dev-shared-jwt-secret" if DEBUG else "",
)
if not DEBUG and not IDENTITY_JWT_SECRET:
    raise ImproperlyConfigured("IDENTITY_JWT_SECRET must be set when DJANGO_DEBUG is false.")

# Media storage configuration (S3 / LocalStack / CloudFront)
CATALOG_S3_ENABLED = env.bool("CATALOG_S3_ENABLED", default=False)
CATALOG_S3_ENDPOINT_URL = env("CATALOG_S3_ENDPOINT_URL", default="")
CATALOG_MEDIA_BUCKET = env("CATALOG_MEDIA_BUCKET", default="ecommerce-catalog-media-dev")
CATALOG_MEDIA_CDN_URL = env("CATALOG_MEDIA_CDN_URL", default="")
CATALOG_LOCAL_MEDIA_ROOT = BASE_DIR / "local_media"
CATALOG_PUBLIC_BASE_URL = env("CATALOG_PUBLIC_BASE_URL", default="http://127.0.0.1:8001")

# Password validation
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

# Internationalization
LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

# Static files
STATIC_URL = "static/"

# Default primary key field type
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
