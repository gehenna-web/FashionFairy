from io import BytesIO
from pathlib import Path
from urllib.parse import quote

from django import forms
from django.contrib import admin, messages
from django.core.exceptions import PermissionDenied, ValidationError
from django.shortcuts import redirect, render
from django.templatetags.static import static
from django.urls import path
from django.utils.html import format_html
from PIL import Image, ImageOps

from .models import Order, OrderItem, Product, SiteSettings, Style


def shrink(upload):
    """Make any phone photo small enough to keep in the database."""
    upload.seek(0)
    image = ImageOps.exif_transpose(Image.open(upload)).convert("RGB")
    image.thumbnail((900, 1200))
    out = BytesIO()
    image.save(out, "JPEG", quality=82, optimize=True)
    return out.getvalue()


class ManyFiles(forms.ClearableFileInput):
    allow_multiple_selected = True


class ManyPhotosForm(forms.Form):
    kind = forms.ChoiceField(label="Type", choices=Product.KINDS)
    category = forms.CharField(required=False, max_length=30, help_text="For clothing, e.g. Dresses")
    price = forms.DecimalField(label="Price (₦) for each", min_value=0, max_digits=10, decimal_places=2)
    stock = forms.IntegerField(label="How many of each", min_value=0, initial=5)
    sizes = forms.CharField(required=False, max_length=60, help_text="Clothing only, e.g. S,M,L,XL")


class PhotoForm(forms.ModelForm):
    upload = forms.ImageField(label="Upload photo", required=False)
    remove_photo = forms.BooleanField(required=False)

    def clean_upload(self):
        upload = self.cleaned_data.get("upload")
        if upload and upload.size > 4 * 1024 * 1024:
            raise ValidationError("Choose a photo smaller than 4 MB.")
        return upload

    def save(self, commit=True):
        obj = super().save(commit=False)
        upload = self.cleaned_data.get("upload")
        if upload:
            obj.photo, obj.photo_version = shrink(upload), obj.photo_version + 1
        elif self.cleaned_data.get("remove_photo"):
            obj.photo, obj.photo_version, obj.stock_image = None, 0, ""
        if commit:
            obj.save()
        return obj


class PhotoAdmin(admin.ModelAdmin):
    form = PhotoForm

    @admin.display(description="Photo")
    def preview(self, obj):
        if obj.photo_version:
            kind = obj._meta.model_name
            return format_html('<img src="/photo/{}/{}/?v={}" style="height:56px;border-radius:6px">',
                               kind, obj.pk, obj.photo_version)
        if obj.stock_image:
            return format_html('<img src="{}" style="height:56px;border-radius:6px">',
                               static(f"catalog/{obj.stock_image}"))
        return "drawing"


@admin.register(Product)
class ProductAdmin(PhotoAdmin):
    list_display = ("name", "kind", "price", "stock", "active", "preview")
    list_editable = ("price", "stock", "active")
    list_filter = ("kind", "active")
    search_fields = ("name",)
    change_list_template = "admin/product_list.html"

    def get_urls(self):
        add = path("add-photos/", self.admin_site.admin_view(self.add_photos), name="shop_add_photos")
        return [add, *super().get_urls()]

    def add_photos(self, request):
        """One product per photo, so a whole rail can be listed in one go."""
        if not self.has_add_permission(request):
            raise PermissionDenied
        form = ManyPhotosForm(request.POST or None)
        if request.method == "POST" and form.is_valid():
            added = 0
            for upload in request.FILES.getlist("photos")[:20]:
                try:
                    data = shrink(forms.ImageField().clean(upload))
                except ValidationError:
                    messages.error(request, f"{upload.name} is not a photo we can read.")
                    continue
                label = Path(upload.name).stem.replace("_", " ").replace("-", " ").strip()
                Product.objects.create(name=label[:80].title() or "New item", photo=data,
                                       photo_version=1, **form.cleaned_data)
                added += 1
            if added:
                messages.success(request, f"{added} item(s) added. Tap any name to change it.")
                return redirect("admin:shop_product_changelist")
            messages.error(request, "Choose at least one photo.")
        return render(request, "admin/add_photos.html",
                      {**self.admin_site.each_context(request), "title": "Add many photos", "form": form})


@admin.register(Style)
class StyleAdmin(PhotoAdmin):
    list_display = ("name", "sewing_price", "yards_needed", "active", "preview")
    list_editable = ("sewing_price", "active")


@admin.register(SiteSettings)
class SettingsAdmin(admin.ModelAdmin):
    def has_add_permission(self, request):
        return not SiteSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False


class ItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    can_delete = False
    fields = readonly_fields = ("name", "size", "quantity", "price")

    def has_add_permission(self, request, obj=None):
        return False


def status_action(status, label):
    def run(modeladmin, request, queryset):
        moved = 0
        for order in queryset:
            try:
                order.set_status(status)
                moved += 1
            except ValidationError as error:
                messages.error(request, error.messages[0])
        if moved:
            messages.success(request, f"{moved} order(s) updated.")

    run.__name__ = f"mark_{status}"
    run.short_description = label
    return run


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("code", "kind", "name", "phone", "status", "total", "created", "chat")
    list_filter = ("kind", "status", "method")
    search_fields = ("code", "name", "phone")
    inlines = [ItemInline]
    # Status changes go through the actions below so stock stays correct.
    readonly_fields = ("code", "kind", "status", "style", "fabric", "yards", "delivery_fee",
                       "total", "created", "chat")
    actions = [
        status_action(Order.CONFIRMED, "1. Confirm order"),
        status_action(Order.SEWING, "2. Start sewing"),
        status_action(Order.READY, "3. Mark ready"),
        status_action(Order.SENT, "4. Mark on the way"),
        status_action(Order.DONE, "5. Mark delivered"),
        status_action(Order.CANCELLED, "Cancel order (returns stock)"),
    ]

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False  # Cancel instead, so records and stock stay accurate.

    @admin.display(description="WhatsApp")
    def chat(self, obj):
        phone = obj.phone
        if phone.startswith("0") and len(phone) == 11:
            phone = "234" + phone[1:]
        text = (f"Hello {obj.name}, this is Fashion Fairy about your order {obj.code}. "
                f"Status: {obj.get_status_display()}.")
        return format_html('<a href="https://wa.me/{}?text={}" target="_blank" rel="noopener">'
                           'Message customer</a>', phone, quote(text))
