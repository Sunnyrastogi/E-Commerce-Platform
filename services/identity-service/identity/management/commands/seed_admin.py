import os

from django.core.management.base import BaseCommand

from identity.models import Role, UserAccount
from identity.services import register_user


class Command(BaseCommand):
    help = "Idempotently create a local SUPER_ADMIN user for GENSWAG Commerce OS."

    def handle(self, *args, **options):
        email = os.getenv("GENSWAG_ADMIN_EMAIL", "admin@genswag.in")
        password = os.getenv("GENSWAG_ADMIN_PASSWORD", "GenswagAdmin123!")
        full_name = os.getenv("GENSWAG_ADMIN_NAME", "GENSWAG Super Admin")

        if UserAccount.objects.filter(email=email).exists():
            self.stdout.write(self.style.WARNING(f"Admin user already exists: {email}"))
            return

        register_user(
            email=email,
            full_name=full_name,
            password=password,
            role_code=Role.Code.SUPER_ADMIN,
        )
        self.stdout.write(self.style.SUCCESS(f"Created SUPER_ADMIN: {email}"))
