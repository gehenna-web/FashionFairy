from django.urls import path

from . import views

urlpatterns = [
    path("catalogue/", views.catalogue),
    path("orders/", views.place_order),
    path("orders/track/", views.track_order),
]
