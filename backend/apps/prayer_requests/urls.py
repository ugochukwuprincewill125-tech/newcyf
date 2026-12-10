from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import PrayerRequestViewSet

router = DefaultRouter()
router.register("", PrayerRequestViewSet, basename="prayer-requests")
urlpatterns = [path("", include(router.urls))]
