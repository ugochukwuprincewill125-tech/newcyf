from datetime import date

from rest_framework import serializers, viewsets
from rest_framework.permissions import BasePermission

from apps.accounts.permissions import IsApprovedMember, IsContentEditor, is_content_editor
from apps.accounts.services import log_audit_event
from apps.notifications.services import notify_newly_published

from .models import PrayerPoint


class PrayerPointSerializer(serializers.ModelSerializer):
    class Meta:
        model = PrayerPoint
        fields = ["id", "title", "description", "bible_reference", "prayer_date", "is_published", "created_at"]
        read_only_fields = ["id", "created_at"]


class PrayerPointPermission(BasePermission):
    """Approved members read published points; content editors manage them."""

    def has_permission(self, request, view):
        if request.method in ("GET", "HEAD", "OPTIONS"):
            return IsApprovedMember().has_permission(request, view)
        return IsContentEditor().has_permission(request, view)


class PrayerPointViewSet(viewsets.ModelViewSet):
    """Administrator-posted prayer topics (separate from members' personal prayer requests)."""

    queryset = PrayerPoint.objects.all()
    serializer_class = PrayerPointSerializer
    permission_classes = [PrayerPointPermission]
    pagination_class = None
    filterset_fields = ["is_published"]
    search_fields = ["title", "description", "bible_reference"]

    def get_queryset(self):
        qs = super().get_queryset()
        if is_content_editor(self.request.user):
            return qs
        return qs.filter(is_published=True, prayer_date__lte=date.today())

    def perform_create(self, serializer):
        point = serializer.save(created_by=self.request.user)
        notify_newly_published(False, point, "announcement", f"Prayer focus: {point.title[:120]}", point.description[:200], "/dashboard/spiritual")
        log_audit_event(self.request.user, "prayer_point.created", "PrayerPoint", point.id)

    def perform_update(self, serializer):
        was_published = serializer.instance.is_published
        point = serializer.save()
        notify_newly_published(was_published, point, "announcement", f"Prayer focus: {point.title[:120]}", point.description[:200], "/dashboard/spiritual")
        log_audit_event(self.request.user, "prayer_point.updated", "PrayerPoint", point.id)

    def perform_destroy(self, instance):
        log_audit_event(self.request.user, "prayer_point.deleted", "PrayerPoint", instance.id)
        instance.delete()
