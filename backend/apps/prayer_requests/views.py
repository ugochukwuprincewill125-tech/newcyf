from django.db.models import Q
from rest_framework import serializers, viewsets
from apps.accounts.permissions import PASTORAL_ROLES, IsApprovedMember, IsPastoralAuthorized
from .models import PrayerRequest


class PrayerRequestSerializer(serializers.ModelSerializer):
    member_name = serializers.SerializerMethodField()

    class Meta:
        model = PrayerRequest
        fields = ["id", "member", "member_name", "category", "title", "request_text", "is_private", "status", "admin_followup_note", "created_at"]
        read_only_fields = ["id", "member", "status", "admin_followup_note", "created_at"]

    def get_member_name(self, obj):
        return obj.member.get_full_name() or obj.member.username


class PrayerRequestViewSet(viewsets.ModelViewSet):
    queryset = PrayerRequest.objects.select_related("member").all()
    serializer_class = PrayerRequestSerializer

    def get_permissions(self):
        if self.action in ["partial_update", "update", "destroy"]:
            return [IsPastoralAuthorized()]
        return [IsApprovedMember()]

    def get_queryset(self):
        user = self.request.user
        if user.role in PASTORAL_ROLES or user.is_superuser:
            return super().get_queryset()
        return super().get_queryset().filter(Q(member=user) | Q(is_private=False))

    def perform_create(self, serializer):
        serializer.save(member=self.request.user)
