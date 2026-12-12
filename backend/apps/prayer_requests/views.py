from django.db.models import Q
from rest_framework import serializers, viewsets
from apps.accounts.member_meta import MEMBER_META_FIELDS, MemberMetaSerializerMixin
from apps.accounts.permissions import PASTORAL_ROLES, IsApprovedMember, IsPastoralAuthorized
from .models import PrayerRequest


class PrayerRequestSerializer(MemberMetaSerializerMixin, serializers.ModelSerializer):
    class Meta:
        model = PrayerRequest
        fields = [
            "id",
            "member",
            "category",
            "title",
            "request_text",
            "is_private",
            "status",
            "admin_followup_note",
            "created_at",
            *MEMBER_META_FIELDS,
        ]
        read_only_fields = ["id", "member", "created_at"]


class PrayerRequestViewSet(viewsets.ModelViewSet):
    serializer_class = PrayerRequestSerializer

    def get_permissions(self):
        if self.action in ["partial_update", "update", "destroy"]:
            return [IsPastoralAuthorized()]
        return [IsApprovedMember()]

    def get_queryset(self):
        queryset = PrayerRequest.objects.select_related("member__profile__family").all()
        user = self.request.user
        if (
            getattr(user, "role", None) in PASTORAL_ROLES
            or getattr(user, "is_superuser", False)
            or getattr(user, "is_staff", False)
        ):
            return queryset
        return queryset.filter(Q(member=user) | Q(is_private=False))

    def perform_create(self, serializer):
        # Members always start a new request; only pastoral leaders change the status later.
        serializer.save(
            member=self.request.user,
            status=PrayerRequest.Status.SUBMITTED,
            admin_followup_note="",
        )
