from pathlib import Path

import environ
from django.core.exceptions import ImproperlyConfigured

BASE_DIR = Path(__file__).resolve().parent.parent
env = environ.Env()

ROOT_ENV_FILE = BASE_DIR.parent.parent / ".env"
if ROOT_ENV_FILE.exists():
    env.read_env(ROOT_ENV_FILE)

_DEFAULT_KEY = "django-insecure-local-dev-only-notification-service"
DEBUG = env.bool("DJANGO_DEBUG", default=True)
SECRET_KEY = env("DJANGO_SECRET_KEY", default=_DEFAULT_KEY)
if not DEBUG and SECRET_KEY == _DEFAULT_KEY:
    raise ImproperlyConfigured("DJANGO_SECRET_KEY must be set in production.")

ALLOWED_HOSTS = env.list("DJANGO_ALLOWED_HOSTS", default=["127.0.0.1", "localhost"] if DEBUG else [])

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "drf_spectacular",
    "notifications.apps.NotificationsConfig",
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
WSGI_APPLICATION = "config.wsgi.application"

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

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": env("NOTIFICATION_DB_NAME", default="notification_service"),
        "USER": env("NOTIFICATION_DB_USER", default="ecommerce_dev"),
        "PASSWORD": env("NOTIFICATION_DB_PASSWORD", default="local_dev_only_change_me"),
        "HOST": env("NOTIFICATION_DB_HOST", default="127.0.0.1"),
        "PORT": env("NOTIFICATION_DB_PORT", default="5432"),
    }
}

REST_FRAMEWORK = {
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_PERMISSION_CLASSES": ["config.auth.IsAdminJWT"],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 25,
}

SPECTACULAR_SETTINGS = {
    "TITLE": "Notification Service API",
    "DESCRIPTION": "Templates, Mailpit/SES email delivery, and transactional alerts.",
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
}

SERVICE_NAME = "notification-service"
SERVICE_PORT = 8011
LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True
STATIC_URL = "static/"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

IDENTITY_JWT_SECRET = env(
    "IDENTITY_JWT_SECRET",
    default="genswag-local-dev-shared-jwt-secret" if DEBUG else "",
)
if not DEBUG and not IDENTITY_JWT_SECRET:
    raise ImproperlyConfigured("IDENTITY_JWT_SECRET must be set when DJANGO_DEBUG is false.")
