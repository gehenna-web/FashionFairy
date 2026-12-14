import secrets
from decimal import Decimal

from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator
from django.db import models, transaction
from django.db.models import F

GARMENTS = [
    ("gown", "Ball gown"), ("aline", "A-line dress"), ("mermaid", "Mermaid gown"),
    ("kaftan", "Kaftan / boubou"), ("twopiece", "Skirt and blouse"), ("jumpsuit", "Jumpsuit"),
    ("shirt", "Shirt"),
]
ARTS = GARMENTS + [
    ("fabric", "Fabric roll"), ("lace", "Lace trim"), ("buttons", "Buttons"),
    ("beads", "Beads and stones"), ("zip", "Zip"), ("thread", "Thread"),
]
PATTERNS = [("plain", "Plain"), ("dots", "Dots"), ("stripes", "Stripes"),
            ("ankara", "Ankara circles"), ("adire", "Adire rings"), ("floral", "Flowers")]


class PhotoMixin(models.Model):
    """Photos live in the database because Vercel cannot save uploaded files to disk."""
    photo = models.BinaryField(null=True, blank=True, editable=False)
    photo_version = models.PositiveIntegerField(default=0, editable=False)
    stock_image = models.CharField(max_length=80, blank=True, editable=False)  # picture shipped with the site
    art = models.CharField("drawing", max_length=20, choices=ARTS, default="gown",
                           help_text="Shown until you upload a photo.")
    color = models.CharField(max_length=7, default="#0B6B43", help_text="Colour code, e.g. #0B6B43")
    pattern = models.CharField(max_length=10, choices=PATTERNS, default="plain")
    active = models.BooleanField("show on website", default=True)

    class Meta:
        abstract = True


class Product(PhotoMixin):
    CLOTHING, FABRIC, BEADS, ACCESSORY = "clothing", "fabric", "beads", "accessory"
    KINDS = [(CLOTHING, "Ready-made clothing"), (FABRIC, "Material (unsewn, per yard)"),
             (BEADS, "Beads"), (ACCESSORY, "Accessory")]

    name = models.CharField(max_length=80)
    kind = models.CharField("type", max_length=12, choices=KINDS)
    category = models.CharField(max_length=30, blank=True,
                                help_text="For clothing filters, e.g. Dresses, Skirts, Trousers.")
    description = models.CharField(max_length=240, blank=True)
    price = models.DecimalField("price (₦)", max_digits=10, decimal_places=2,
                                validators=[MinValueValidator(0)])
    stock = models.PositiveIntegerField(default=10, help_text="Pieces, or yards for material.")
    sizes = models.CharField(max_length=60, blank=True, help_text="Clothing only, e.g. S,M,L,XL")

    class Meta:
        ordering = ["kind", "id"]

    def __str__(self):
        return self.name

    @property
    def unit(self):
        return {self.FABRIC: "yard", self.BEADS: "pack"}.get(self.kind, "piece")

    def size_list(self):
        return [s.strip() for s in self.sizes.split(",") if s.strip()]


class Style(PhotoMixin):
    name = models.CharField(max_length=80)
    description = models.CharField(max_length=240, blank=True)
    sewing_price = models.DecimalField("sewing price (₦)", max_digits=10, decimal_places=2,
                                       validators=[MinValueValidator(0)])
    yards_needed = models.PositiveIntegerField(default=4, validators=[MinValueValidator(1)])

    class Meta:
        ordering = ["id"]
        verbose_name = "sewing style"

    def __str__(self):
        return self.name


class SiteSettings(models.Model):
    whatsapp_number = models.CharField(
        max_length=20, blank=True,
        help_text="With country code, digits only. Nigeria: 234 then the number without the first 0.")
    pickup_address = models.CharField(max_length=200, blank=True)
    delivery_fee = models.DecimalField("delivery fee (₦)", max_digits=10, decimal_places=2,
                                       default=Decimal("2500"), validators=[MinValueValidator(0)])

    class Meta:
        verbose_name = verbose_name_plural = "shop settings"

    def __str__(self):
        return "Shop settings"

    def clean(self):
        digits = "".join(c for c in self.whatsapp_number if c.isdigit())
        if digits.startswith("0"):
            raise ValidationError({"whatsapp_number": "Start with the country code (234), not 0."})
        self.whatsapp_number = digits

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def load(cls):
        return cls.objects.get_or_create(pk=1)[0]


def new_code():
    alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
    return "FF-" + "".join(secrets.choice(alphabet) for _ in range(8))


class Order(models.Model):
    BUY, SEW = "buy", "sew"
    KINDS = [(BUY, "Buy and deliver"), (SEW, "Sew for me")]
    DELIVERY, PICKUP = "delivery", "pickup"
    METHODS = [(DELIVERY, "Deliver to me"), (PICKUP, "I will pick up")]
    NEW, CONFIRMED, SEWING, READY, SENT, DONE, CANCELLED = (
        "new", "confirmed", "sewing", "ready", "sent", "done", "cancelled")
    STATUSES = [(NEW, "Waiting for confirmation"), (CONFIRMED, "Confirmed"), (SEWING, "Being sewn"),
                (READY, "Ready"), (SENT, "On the way"), (DONE, "Delivered"), (CANCELLED, "Cancelled")]
    TAKES_STOCK = (CONFIRMED, SEWING, READY, SENT, DONE)

    code = models.CharField(max_length=12, unique=True, default=new_code, editable=False)
    kind = models.CharField("order type", max_length=4, choices=KINDS)
    status = models.CharField(max_length=10, choices=STATUSES, default=NEW)
    name = models.CharField("customer", max_length=80)
    phone = models.CharField(max_length=20)
    method = models.CharField(max_length=8, choices=METHODS, default=DELIVERY)
    address = models.CharField(max_length=240, blank=True)
    note = models.TextField(blank=True, max_length=600)

    style = models.ForeignKey(Style, null=True, blank=True, on_delete=models.PROTECT)
    fabric = models.ForeignKey(Product, null=True, blank=True, on_delete=models.PROTECT,
                               related_name="sew_orders",
                               help_text="Empty on a sewing order means the customer brings material.")
    yards = models.PositiveIntegerField(default=0)
    bust = models.CharField(max_length=10, blank=True)
    waist = models.CharField(max_length=10, blank=True)
    hips = models.CharField(max_length=10, blank=True)
    shoulder = models.CharField(max_length=10, blank=True)
    length = models.CharField(max_length=10, blank=True)

    delivery_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total = models.DecimalField("total (₦)", max_digits=12, decimal_places=2, default=0)
    stock_taken = models.BooleanField(default=False, editable=False)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created"]

    def __str__(self):
        return f"{self.code} · {self.name}"

    def _needed(self):
        need = {}
        for item in self.items.all():
            need[item.product_id] = need.get(item.product_id, 0) + item.quantity
        if self.fabric_id:
            need[self.fabric_id] = need.get(self.fabric_id, 0) + self.yards
        return need

    @transaction.atomic
    def set_status(self, status):
        """Move the order on. Stock leaves on confirmation and returns on cancellation."""
        order = Order.objects.select_for_update().get(pk=self.pk)
        take = status in self.TAKES_STOCK
        if take and not order.stock_taken:
            for pk, qty in order._needed().items():
                if not Product.objects.filter(pk=pk, stock__gte=qty).update(stock=F("stock") - qty):
                    raise ValidationError(
                        f"{order.code}: not enough stock of {Product.objects.get(pk=pk).name}.")
        elif not take and order.stock_taken:
            for pk, qty in order._needed().items():
                Product.objects.filter(pk=pk).update(stock=F("stock") + qty)
        order.status, order.stock_taken = status, take
        order.save(update_fields=["status", "stock_taken"])
        self.status, self.stock_taken = status, take


class OrderItem(models.Model):
    order = models.ForeignKey(Order, related_name="items", on_delete=models.CASCADE)
    product = models.ForeignKey(Product, on_delete=models.PROTECT)
    name = models.CharField(max_length=80)
    size = models.CharField(max_length=10, blank=True)
    quantity = models.PositiveIntegerField()
    price = models.DecimalField(max_digits=10, decimal_places=2)

    def __str__(self):
        return f"{self.quantity} × {self.name}"
