"""
Opt-in test settings using in-memory SQLite for environments where PostgreSQL
is unreachable (for example, offline sandboxes). Production and primary dev/CI
always use config.settings with PostgreSQL 17.

Usage:
    uv run pytest --ds=config.settings_test
"""

from .settings import *  # noqa: F403

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": ":memory:",
    }
}

PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.MD5PasswordHasher",
]
