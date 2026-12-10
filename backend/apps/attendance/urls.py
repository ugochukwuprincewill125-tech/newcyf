from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import AttendanceSessionViewSet, ServiceTypeViewSet

router = DefaultRouter()
router.register("service-types", ServiceTypeViewSet, basename="service-types")
router.register("sessions", AttendanceSessionViewSet, basename="attendance-sessions")

urlpatterns = [path("", include(router.urls))]
