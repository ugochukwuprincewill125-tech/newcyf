from django.db.models import Q
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from apps.accounts.permissions import ADMIN_ROLES, IsAdminRole, IsApprovedMember
from apps.accounts.services import log_audit_event
from apps.common.pdf import build_report_pdf

from .models import Testimony
from .serializers import TestimonySerializer

# Fields a member may change on their own testimony. Moderation fields stay
# under the control of the review flow.
MEMBER_EDITABLE_FIELDS = {"title", "story", "is_public_submission"}


class TestimonyViewSet(viewsets.ModelViewSet):
    serializer_class = TestimonySerializer
    pagination_class = None

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [permissions.AllowAny()]
        if self.action in ["approve", "reject", "moderate", "export_pdf"] or self.action == "destroy":
            return [IsAdminRole()]
        return [IsApprovedMember()]

    def get_queryset(self):
        queryset = Testimony.objects.select_related("member__profile__family", "reviewed_by").all()
        user = self.request.user
        if user.is_authenticated and (
            user.role in ADMIN_ROLES or user.is_superuser or user.is_staff
        ):
            return queryset
        approved_public = Q(moderation_status=Testimony.ModerationStatus.APPROVED, is_public_submission=True)
        if user.is_authenticated:
            return queryset.filter(approved_public | Q(member=user))
        return queryset.filter(approved_public)

    def list(self, request, *args, **kwargs):
        qs = self.filter_queryset(self.get_queryset())
        serializer = self.get_serializer(qs, many=True)
        payload = serializer.data
        # Opening the testimonies page marks new activity as read, so the
        # sidebar badge clears. A later member edit sets it again.
        if self._is_reviewer(request.user):
            Testimony.objects.filter(admin_seen=False).update(admin_seen=True)
        return Response({'results': payload, 'count': len(payload)})

    def perform_create(self, serializer):
        serializer.save(member=self.request.user, moderation_status=Testimony.ModerationStatus.PENDING)

    def _is_reviewer(self, user) -> bool:
        return bool(
            getattr(user, 'is_superuser', False)
            or getattr(user, 'is_staff', False)
            or getattr(user, 'role', None) in ADMIN_ROLES
        )

    def update(self, request, *args, **kwargs):
        return self._handle_content_update(request, partial=False)

    def partial_update(self, request, *args, **kwargs):
        return self._handle_content_update(request, partial=True)

    def _handle_content_update(self, request, partial: bool):
        testimony = self.get_object()
        user = request.user
        reviewer = self._is_reviewer(user)

        # A member may edit only their own testimony. Nobody can delete one.
        if not reviewer and testimony.member_id != user.id:
            raise PermissionDenied('You can only edit your own testimony.')

        data = request.data if reviewer else {
            key: value for key, value in request.data.items() if key in MEMBER_EDITABLE_FIELDS
        }

        serializer = self.get_serializer(testimony, data=data, partial=True)
        serializer.is_valid(raise_exception=True)

        # An owner editing their own testimony always sends it back for review,
        # even when the owner also holds an admin role.
        content_changed = any(key in data for key in ('title', 'story', 'is_public_submission'))
        if testimony.member_id == user.id and content_changed:
            # Keep the words being replaced so the admin sees a red/green diff.
            testimony.previous_title = testimony.title
            testimony.previous_story = testimony.story
            testimony.edited_at = timezone.now()
            # Every resubmission goes back to the review queue.
            testimony.moderation_status = Testimony.ModerationStatus.PENDING
            testimony.reviewed_by = None
            testimony.reviewed_at = None
            testimony.admin_seen = False

        serializer.save()
        log_audit_event(user, 'testimony.updated', 'Testimony', testimony.id)
        return Response(serializer.data)

    @action(detail=False, methods=['get'], url_path='export-pdf')
    def export_pdf(self, request):
        """Download the testimonies as a PDF file."""
        status_filter = request.query_params.get('status')
        qs = self.get_queryset().select_related('member__profile')
        if status_filter in dict(Testimony.ModerationStatus.choices):
            qs = qs.filter(moderation_status=status_filter)

        entries = []
        for testimony in qs:
            meta = [
                testimony.member.get_full_name() or testimony.member.username or "Member",
                f"Status: {testimony.get_moderation_status_display()}",
                timezone.localtime(testimony.created_at).strftime("%d %b %Y"),
            ]
            if testimony.is_public_submission:
                meta.append('Public')
            entries.append({'title': testimony.title, 'meta': meta, 'text': testimony.story})

        pdf = build_report_pdf('Testimonies', entries)
        filename = f"testimonies-{timezone.localdate().isoformat()}.pdf"
        response = HttpResponse(pdf, content_type='application/pdf')
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        return response

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        testimony = self.get_object()
        testimony.moderation_status = Testimony.ModerationStatus.APPROVED
        testimony.reviewed_by = request.user
        testimony.reviewed_at = timezone.now()
        testimony.save(update_fields=['moderation_status', 'reviewed_by', 'reviewed_at'])
        log_audit_event(request.user, 'testimony.approved', 'Testimony', testimony.id)
        return Response(TestimonySerializer(testimony, context=self.get_serializer_context()).data)

    @action(detail=True, methods=['post'])
    def reject(self, request, pk=None):
        testimony = self.get_object()
        testimony.moderation_status = Testimony.ModerationStatus.REJECTED
        testimony.reviewed_by = request.user
        testimony.reviewed_at = timezone.now()
        testimony.save(update_fields=['moderation_status', 'reviewed_by', 'reviewed_at'])
        log_audit_event(request.user, 'testimony.rejected', 'Testimony', testimony.id)
        return Response(TestimonySerializer(testimony, context=self.get_serializer_context()).data)

    @action(detail=True, methods=['post'])
    def moderate(self, request, pk=None):
        status_val = request.data.get('status')
        if status_val == 'approved':
            return self.approve(request, pk=pk)
        if status_val == 'rejected':
            return self.reject(request, pk=pk)
        return Response({'detail': 'Invalid status'}, status=400)
