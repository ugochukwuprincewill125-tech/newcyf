from django.urls import path
from .views import AdminOverviewView, CelebrationsView

urlpatterns = [
    path("admin-overview/", AdminOverviewView.as_view(), name="admin-overview"),
    path("celebrations/", CelebrationsView.as_view(), name="celebrations"),
]
