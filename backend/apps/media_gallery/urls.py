from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import MediaAlbumViewSet, MediaItemViewSet

router = DefaultRouter()
router.register("albums", MediaAlbumViewSet, basename="media-albums")
router.register("items", MediaItemViewSet, basename="media-items")
urlpatterns = [path("", include(router.urls))]
