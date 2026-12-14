from django.contrib import admin
from django.urls import include, path, re_path

from shop import views

admin.site.site_header = "Fashion Fairy"
admin.site.site_title = "Fashion Fairy"
admin.site.index_title = "Manage your shop"

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("shop.urls")),
    path("photo/<str:kind>/<int:pk>/", views.photo, name="photo"),
    # Every other address belongs to the React app.
    re_path(r"^(?!api/|admin|static/|photo/).*$", views.react_app),
]
