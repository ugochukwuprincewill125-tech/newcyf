from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import SermonViewSet

router = DefaultRouter()
router.register("", SermonViewSet, basename="sermons")
urlpatterns = [path("", include(router.urls))]
