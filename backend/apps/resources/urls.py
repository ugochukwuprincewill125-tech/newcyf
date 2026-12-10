from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import ResourceItemViewSet

router = DefaultRouter()
router.register("", ResourceItemViewSet, basename="resources")
urlpatterns = [path("", include(router.urls))]
