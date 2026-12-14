import json
from io import StringIO

from django.core.management import call_command
from django.test import TestCase

from .models import Order, Product, SiteSettings, Style


class ShopTests(TestCase):
    def setUp(self):
        call_command("seed", stdout=StringIO())
        self.gown = Product.objects.get(name="Jade Shift Dress")
        self.fabric = Product.objects.get(name="Emerald Ankara")
        self.style = Style.objects.get(name="A-line Dress")
        self.who = {"name": "Ada", "phone": "08012345678", "method": "delivery", "address": "1 Test Road"}

    def post(self, path, data):
        return self.client.post(path, json.dumps(data), content_type="application/json")

    def buy(self, **extra):
        data = {**self.who, "kind": "buy", "items": [{"id": self.gown.pk, "size": "M", "quantity": 2}]}
        return self.post("/api/orders/", {**data, **extra})

    def test_catalogue(self):
        data = self.client.get("/api/catalogue/").json()
        kinds = [p["kind"] for p in data["products"]]
        self.assertEqual([kinds.count(k) for k in ("clothing", "fabric", "beads", "accessory")], [37, 18, 14, 4])
        self.assertEqual(len(data["styles"]), 10)

    def test_prices_come_from_database(self):
        response = self.buy(total=1, items=[{"id": self.gown.pk, "size": "M", "quantity": 2, "price": 1}])
        self.assertEqual(response.status_code, 201, response.content)
        self.assertEqual(response.json()["total"], float(self.gown.price) * 2 + 2500)

    def test_sewing_order_and_stock(self):
        response = self.post("/api/orders/", {**self.who, "kind": "sew", "method": "pickup",
                                              "style": self.style.pk, "fabric": self.fabric.pk, "yards": 5})
        self.assertEqual(response.status_code, 201, response.content)
        self.assertEqual(response.json()["total"], 12000 + 5 * 3500)
        order = Order.objects.get()
        order.set_status("confirmed")
        order.set_status("sewing")
        self.fabric.refresh_from_db()
        self.assertEqual(self.fabric.stock, 55)
        order.set_status("cancelled")
        self.fabric.refresh_from_db()
        self.assertEqual(self.fabric.stock, 60)

    def test_own_material(self):
        response = self.post("/api/orders/", {**self.who, "kind": "sew", "style": self.style.pk})
        self.assertEqual(response.json()["total"], 12000 + 2500)

    def test_bad_orders_are_refused(self):
        for extra in ({"items": []}, {"name": ""}, {"phone": "12"}, {"address": ""},
                      {"items": [{"id": self.gown.pk, "size": "M", "quantity": 99}]},
                      {"items": [{"id": self.gown.pk, "quantity": 1}]}, {"items": [None]}):
            self.assertEqual(self.buy(**extra).status_code, 400, extra)
        self.assertFalse(Order.objects.exists())

    def test_tracking_needs_matching_phone(self):
        code = self.buy().json()["code"]
        self.assertEqual(self.post("/api/orders/track/", {"code": code, "phone": "08000000000"}).status_code, 404)
        self.assertEqual(self.post("/api/orders/track/", {"code": code.lower(), "phone": "0801 234 5678"}).status_code, 200)

    def test_owner_pages(self):
        from django.contrib.auth.models import User
        self.client.force_login(User.objects.create_superuser("o", "", "x"))
        self.buy()
        order = Order.objects.get()
        SiteSettings.load()
        for path in ("/admin/", "/admin/shop/order/", f"/admin/shop/order/{order.pk}/change/",
                     "/admin/shop/product/add/", "/admin/shop/style/", "/admin/shop/sitesettings/1/change/"):
            self.assertEqual(self.client.get(path).status_code, 200, path)
        self.client.post("/admin/shop/order/", {"action": "mark_confirmed", "_selected_action": [order.pk]})
        order.refresh_from_db()
        self.assertEqual(order.status, "confirmed")

    def test_photo_upload(self):
        from io import BytesIO
        from django.core.files.uploadedfile import SimpleUploadedFile
        from django.contrib.auth.models import User
        from PIL import Image
        self.client.force_login(User.objects.create_superuser("o", "", "x"))
        out = BytesIO()
        Image.new("RGB", (2000, 2000), "green").save(out, "PNG")
        data = {"name": "New", "kind": "clothing", "price": "10", "stock": "1", "art": "gown", "color": "#000000",
                "pattern": "plain", "active": "on", "upload": SimpleUploadedFile("a.png", out.getvalue(), "image/png")}
        self.assertEqual(self.client.post("/admin/shop/product/add/", data).status_code, 302)
        product = Product.objects.get(name="New")
        self.assertEqual(self.client.get(f"/photo/product/{product.pk}/").status_code, 200)

    def test_every_sample_picture_exists(self):
        from django.conf import settings
        data = self.client.get("/api/catalogue/").json()
        for item in data["products"] + data["styles"]:
            for url in (item["photo"], item.get("tile")):
                if url:
                    self.assertTrue((settings.BASE_DIR / "shop" / url.lstrip("/")).is_file(), url)

    def test_add_many_photos(self):
        from io import BytesIO
        from django.contrib.auth.models import User
        from django.core.files.uploadedfile import SimpleUploadedFile
        from PIL import Image
        self.client.force_login(User.objects.create_superuser("o", "", "x"))
        out = BytesIO()
        Image.new("RGB", (100, 120), "green").save(out, "PNG")
        files = [SimpleUploadedFile(f"red_gown_{i}.png", out.getvalue(), "image/png") for i in (1, 2)]
        self.assertEqual(self.client.get("/admin/shop/product/add-photos/").status_code, 200)
        response = self.client.post("/admin/shop/product/add-photos/", {
            "kind": "clothing", "price": "5000", "stock": "3", "photos": files})
        self.assertEqual(response.status_code, 302)
        self.assertEqual(Product.objects.filter(name__startswith="Red Gown").count(), 2)
