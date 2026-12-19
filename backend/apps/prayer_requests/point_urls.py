from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .points import PrayerPointViewSet

router = DefaultRouter()
router.register("", PrayerPointViewSet, basename="prayer-points")
urlpatterns = [path("", include(router.urls))]
