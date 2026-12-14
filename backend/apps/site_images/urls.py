from django.urls import path

from .views import SiteImageListView, SiteImageSlotView

urlpatterns = [
    path("", SiteImageListView.as_view(), name="site-image-list"),
    path("<str:key>/", SiteImageSlotView.as_view(), name="site-image-slot"),
]
