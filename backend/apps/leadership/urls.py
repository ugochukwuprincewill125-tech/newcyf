from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import CurrentChaplainRetireView, CurrentChaplainView, HistoricalLeadershipViewSet

router = DefaultRouter()
router.register("archive", HistoricalLeadershipViewSet, basename="leadership-archive")

urlpatterns = [
    path("current-chaplain/", CurrentChaplainView.as_view(), name="current-chaplain"),
    path("current-chaplain/retire/", CurrentChaplainRetireView.as_view(), name="current-chaplain-retire"),
    path("", include(router.urls)),
]
