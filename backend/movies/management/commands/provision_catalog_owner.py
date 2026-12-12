from django.contrib.auth.models import User
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from accounts.models import CatalogOwner


class Command(BaseCommand):
    help = "Reserve shubh7705 and assign the sole catalog owner. Set a password with changepassword."

    def add_arguments(self, parser):
        parser.add_argument("--existing-user-id", type=int)

    @transaction.atomic
    def handle(self, *args, **options):
        user = User.objects.filter(username__iexact="shubh7705").first()
        expected = options["existing_user_id"]
        if user is None:
            if expected is not None:
                raise CommandError("The supplied account ID does not match.")
            user = User.objects.create_user(username="shubh7705")
        elif not CatalogOwner.can_add(user) and user.pk != expected:
            raise CommandError("Verify ownership of the existing account and pass --existing-user-id.")
        CatalogOwner.objects.update_or_create(pk=1, defaults={"user": user})
        self.stdout.write("Catalog owner assigned to shubh7705.")
