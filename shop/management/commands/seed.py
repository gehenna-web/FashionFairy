import os

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError

from shop.models import Order, Product, SiteSettings, Style
from shop.sample_data import PRODUCTS, STYLES

class Command(BaseCommand):
    help = "Adds sample items (only into an empty shop) and the owner account."

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true",
                            help="Replace all items with the samples. Only works before any order exists.")

    def handle(self, *args, **options):
        if options["reset"]:
            if Order.objects.exists():
                raise CommandError("There are orders already, so nothing was changed.")
            Product.objects.all().delete()
            Style.objects.all().delete()
        SiteSettings.load()
        if number := "".join(c for c in os.environ.get("WHATSAPP_NUMBER", "") if c.isdigit()):
            SiteSettings.objects.filter(whatsapp_number="").update(whatsapp_number=number)

        if not Product.objects.exists():
            keys = ("name", "kind", "category", "price", "stock", "sizes", "stock_image", "color",
                    "pattern", "description")
            Product.objects.bulk_create([Product(**dict(zip(keys, row))) for row in PRODUCTS])
            self.stdout.write(f"Added {len(PRODUCTS)} sample products.")
        if not Style.objects.exists():
            keys = ("name", "sewing_price", "yards_needed", "stock_image", "description")
            Style.objects.bulk_create([Style(**dict(zip(keys, row))) for row in STYLES])
            self.stdout.write(f"Added {len(STYLES)} sewing styles.")

        username, password = os.environ.get("ADMIN_USERNAME"), os.environ.get("ADMIN_PASSWORD")
        users = get_user_model().objects
        if username and password and not users.filter(username=username).exists():
            users.create_superuser(username=username, password=password, email="")
            self.stdout.write(f"Created owner account '{username}'.")
