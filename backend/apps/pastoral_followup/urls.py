from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import PastoralFollowUpViewSet

router = DefaultRouter()
router.register("", PastoralFollowUpViewSet, basename="pastoral-followup")
urlpatterns = [path("", include(router.urls))]
