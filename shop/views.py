import json
import re
from datetime import timedelta
from decimal import Decimal
from pathlib import Path

from django.core.exceptions import ValidationError
from django.db import transaction
from django.http import Http404, HttpResponse, JsonResponse
from django.templatetags.static import static
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt, ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST

from .models import Order, OrderItem, Product, SiteSettings, Style

INDEX = Path(__file__).resolve().parent / "templates" / "index.html"


@ensure_csrf_cookie
def react_app(request):
    if not INDEX.exists():
        return HttpResponse("Build the front end first: cd frontend && npm install && npm run build",
                            status=503, content_type="text/plain")
    return HttpResponse(INDEX.read_text(encoding="utf-8"))


def _photo_url(obj, kind):
    """The owner's own upload wins over the picture shipped with the site."""
    if obj.photo_version:
        return f"/photo/{kind}/{obj.pk}/?v={obj.photo_version}"
    return static(f"catalog/{obj.stock_image}") if obj.stock_image else None


def _tile(p):
    """Flat print used to dress the 3D gown."""
    if p.kind != Product.FABRIC:
        return None
    if p.photo_version:
        return _photo_url(p, "product")
    if p.stock_image.startswith("fabric-"):
        return static("catalog/tile-" + p.stock_image[len("fabric-"):])
    return None


def _product(p):
    return {"id": p.pk, "name": p.name, "kind": p.kind, "description": p.description,
            "price": float(p.price), "unit": p.unit, "stock": p.stock, "sizes": p.size_list(),
            "art": p.art, "color": p.color, "pattern": p.pattern, "photo": _photo_url(p, "product"), "category": p.category, "tile": _tile(p)}


def _style(s):
    return {"id": s.pk, "name": s.name, "description": s.description,
            "sewingPrice": float(s.sewing_price), "yards": s.yards_needed, "art": s.art,
            "color": s.color, "pattern": s.pattern, "photo": _photo_url(s, "style")}


@require_GET
def catalogue(request):
    settings = SiteSettings.load()
    return JsonResponse({
        "products": [_product(p) for p in Product.objects.filter(active=True).defer("photo")],
        "styles": [_style(s) for s in Style.objects.filter(active=True).defer("photo")],
        "settings": {"whatsapp": settings.whatsapp_number, "pickupAddress": settings.pickup_address,
                     "deliveryFee": float(settings.delivery_fee)},
    })


@require_GET
def photo(request, kind, pk):
    model = {"product": Product, "style": Style}.get(kind)
    obj = model.objects.filter(pk=pk).first() if model else None
    if not obj or not obj.photo:
        raise Http404
    response = HttpResponse(bytes(obj.photo), content_type="image/jpeg")
    response["Cache-Control"] = "public, max-age=31536000, immutable"
    return response


class Bad(Exception):
    pass


def _text(data, key, limit, required=False, label=None):
    value = str(data.get(key) or "").strip()[:limit]
    if required and not value:
        raise Bad(f"Please add your {label or key}.")
    return value


def _int(value, low, high, label):
    try:
        number = int(value)
    except (TypeError, ValueError):
        raise Bad(f"{label} must be a number.")
    if not low <= number <= high:
        raise Bad(f"{label} must be between {low} and {high}.")
    return number


def _phone(value):
    digits = re.sub(r"\D", "", str(value or ""))
    if not 7 <= len(digits) <= 15:
        raise Bad("Please enter a phone number we can reach you on.")
    return digits


def _find(model, pk, label, **filters):
    try:
        return model.objects.defer("photo").get(pk=int(pk), active=True, **filters)
    except (model.DoesNotExist, TypeError, ValueError):
        raise Bad(f"That {label} is no longer available. Please refresh the page.")


@transaction.atomic
def _create(data):
    """Prices always come from the database, never from the browser."""
    kind = data.get("kind")
    if kind not in (Order.BUY, Order.SEW):
        raise Bad("Choose what you would like to order.")
    method = data.get("method")
    if method not in (Order.DELIVERY, Order.PICKUP):
        raise Bad("Choose delivery or pick up.")

    phone = _phone(data.get("phone"))
    recent = timezone.now() - timedelta(minutes=10)
    if Order.objects.filter(phone=phone, created__gte=recent).count() >= 5:
        raise Bad("You have sent several orders just now. Please wait a few minutes or chat with us.")

    order = Order(
        kind=kind, method=method, phone=phone,
        name=_text(data, "name", 80, True, "name"),
        address=_text(data, "address", 240, method == Order.DELIVERY, "delivery address"),
        note=_text(data, "note", 600),
    )
    if method == Order.DELIVERY:
        order.delivery_fee = SiteSettings.load().delivery_fee

    lines, total = [], Decimal(0)
    if kind == Order.BUY:
        items = data.get("items")
        if not isinstance(items, list) or not 1 <= len(items) <= 30:
            raise Bad("Your bag is empty.")
        wanted = {}
        for raw in items:
            if not isinstance(raw, dict):
                raise Bad("Your bag could not be read. Please refresh the page.")
            product = _find(Product, raw.get("id"), "item")
            qty = _int(raw.get("quantity"), 1, 100, "Quantity")
            size = str(raw.get("size") or "")
            if product.size_list() and size not in product.size_list():
                raise Bad(f"Choose a size for {product.name}.")
            wanted[product.pk] = wanted.get(product.pk, 0) + qty
            if wanted[product.pk] > product.stock:
                raise Bad(f"Only {product.stock} {product.unit}(s) of {product.name} left.")
            lines.append(OrderItem(product=product, name=product.name, size=size[:10],
                                   quantity=qty, price=product.price))
            total += product.price * qty
    else:
        order.style = _find(Style, data.get("style"), "style")
        total += order.style.sewing_price
        if data.get("fabric"):
            fabric = _find(Product, data["fabric"], "material", kind=Product.FABRIC)
            yards = _int(data.get("yards") or order.style.yards_needed,
                         order.style.yards_needed, 50, "Yards")
            if yards > fabric.stock:
                raise Bad(f"Only {fabric.stock} yards of {fabric.name} left.")
            order.fabric, order.yards = fabric, yards
            total += fabric.price * yards
        for key in ("bust", "waist", "hips", "shoulder", "length"):
            setattr(order, key, _text(data, key, 10))

    order.total = total + order.delivery_fee
    order.save()
    for line in lines:
        line.order = order
    OrderItem.objects.bulk_create(lines)
    return order


def _summary(order):
    items = [{"name": i.name, "size": i.size, "quantity": i.quantity} for i in order.items.all()]
    return {"code": order.code, "kind": order.kind, "status": order.status,
            "statusLabel": order.get_status_display(), "total": float(order.total),
            "method": order.method, "name": order.name, "items": items,
            "style": order.style.name if order.style else None,
            "fabric": order.fabric.name if order.fabric else None, "yards": order.yards}


@csrf_exempt  # Public guest checkout: no login or cookie is trusted here.
@require_POST
def place_order(request):
    if request.content_type != "application/json":
        return JsonResponse({"error": "Send the order as JSON."}, status=415)
    try:
        data = json.loads(request.body)
        if not isinstance(data, dict):
            raise ValueError
        order = _create(data)
    except Bad as error:
        return JsonResponse({"error": str(error)}, status=400)
    except (ValueError, ValidationError):
        return JsonResponse({"error": "We could not read that order. Please try again."}, status=400)
    return JsonResponse(_summary(order), status=201)


@csrf_exempt
@require_POST
def track_order(request):
    """An order is shown only to someone who knows both its code and its phone number."""
    try:
        data = json.loads(request.body)
        code = str(data.get("code", "")).strip().upper()
        phone = re.sub(r"\D", "", str(data.get("phone", "")))
    except (ValueError, AttributeError):
        code = phone = ""
    order = Order.objects.filter(code=code, phone=phone).first() if code and phone else None
    if not order:
        return JsonResponse({"error": "No order matches that code and phone number."}, status=404)
    return JsonResponse(_summary(order))
