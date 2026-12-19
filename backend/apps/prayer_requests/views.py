from django.db.models import Q
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import serializers, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from apps.accounts.member_meta import MEMBER_META_FIELDS, SafeMemberMetaSerializerMixin
from apps.accounts.permissions import PASTORAL_ROLES, IsApprovedMember, IsPastoralAuthorized
from apps.common.pdf import build_report_pdf

from .models import PrayerRequest

# Fields a member may change on their own prayer request. The pastoral status
# and follow-up note stay with the leadership team.
MEMBER_EDITABLE_FIELDS = {"category", "title", "request_text", "is_private"}


class PrayerRequestSerializer(SafeMemberMetaSerializerMixin, serializers.ModelSerializer):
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
            "edited_at",
            "has_updates",
            *MEMBER_META_FIELDS,
        ]
        read_only_fields = ["id", "member", "created_at", "edited_at", "has_updates"]

    def to_representation(self, instance):
        data = super().to_representation(instance)
        # The pastoral follow-up note is only for the leadership team and the author.
        request = self.context.get("request")
        user = getattr(request, "user", None)
        allowed = bool(
            user
            and (
                getattr(user, "is_superuser", False)
                or getattr(user, "is_staff", False)
                or getattr(user, "role", None) in PASTORAL_ROLES
                or instance.member_id == getattr(user, "id", None)
            )
        )
        if not allowed:
            data.pop("admin_followup_note", None)
        return data


class PrayerRequestViewSet(viewsets.ModelViewSet):
    serializer_class = PrayerRequestSerializer

    def get_permissions(self):
        # Members may edit their own requests; deleting stays with pastoral leaders.
        if self.action in {"destroy", "export_pdf"}:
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

    def _is_pastoral(self, user) -> bool:
        return bool(
            getattr(user, "is_superuser", False)
            or getattr(user, "is_staff", False)
            or getattr(user, "role", None) in PASTORAL_ROLES
        )

    def perform_create(self, serializer):
        # Members always start a new request; only pastoral leaders change the status later.
        serializer.save(
            member=self.request.user,
            status=PrayerRequest.Status.SUBMITTED,
            admin_followup_note="",
        )

    def update(self, request, *args, **kwargs):
        return self._handle_update(request, partial=False)

    def partial_update(self, request, *args, **kwargs):
        return self._handle_update(request, partial=True)

    def _handle_update(self, request, partial: bool):
        prayer = self.get_object()
        user = request.user
        pastoral = self._is_pastoral(user)

        # A member may edit only their own request. Edits show up at once,
        # with no new review step.
        if not pastoral and prayer.member_id != user.id:
            raise PermissionDenied('You can only edit your own prayer request.')

        data = request.data if pastoral else {
            key: value for key, value in request.data.items() if key in MEMBER_EDITABLE_FIELDS
        }

        serializer = self.get_serializer(prayer, data=data, partial=True)
        serializer.is_valid(raise_exception=True)
        if prayer.member_id == user.id and any(
            key in data for key in ('category', 'title', 'request_text', 'is_private')
        ):
            # The change shows at once, but the admin console gets a badge.
            prayer.edited_at = timezone.now()
            prayer.has_updates = True
        serializer.save()
        return Response(serializer.data)

    @action(detail=False, methods=['get'], url_path='export-pdf')
    def export_pdf(self, request):
        """Download the prayer requests as a PDF file."""
        qs = self.get_queryset().select_related('member__profile')

        entries = []
        for prayer in qs:
            meta = [
                prayer.member.get_full_name() or prayer.member.username or "Member",
                f"Status: {prayer.get_status_display()}",
                prayer.category,
                timezone.localtime(prayer.created_at).strftime("%d %b %Y"),
                "Private" if prayer.is_private else "Fellowship",
            ]
            entries.append({'title': prayer.title, 'meta': meta, 'text': prayer.request_text})

        pdf = build_report_pdf('Prayer Requests', entries)
        filename = f"prayer-requests-{timezone.localdate().isoformat()}.pdf"
        response = HttpResponse(pdf, content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        return response

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        serializer = self.get_serializer(queryset, many=True)
        # Opening the prayer page in the admin console clears the new badges.
        if self._is_pastoral(request.user):
            PrayerRequest.objects.filter(has_updates=True).update(has_updates=False)
        return Response(serializer.data)
