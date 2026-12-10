from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import BibleReadingPlanViewSet, DailyMannaViewSet

router = DefaultRouter()
router.register("daily-manna", DailyMannaViewSet, basename="daily-manna")
router.register("reading-plans", BibleReadingPlanViewSet, basename="reading-plans")
urlpatterns = [path("", include(router.urls))]
