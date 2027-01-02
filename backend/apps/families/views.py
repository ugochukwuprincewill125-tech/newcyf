from django.db.models import Count, Sum
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.accounts.permissions import IsAdminRole
from apps.accounts.services import log_audit_event
from apps.announcements.models import Announcement
from apps.announcements.views import AnnouncementSerializer
from apps.attendance.models import AttendanceRecord
from apps.common.public_cache import get_or_build, invalidate_public_cache, public_etag_response
from apps.events.models import Event
from apps.events.serializers import EventSerializer
from apps.members.models import MemberProfile
from .models import Family, FamilyTransferLog
from .serializers import FamilySerializer

LEGACY_FAMILY_SLUG_ALIASES = {
    'gods-favor': 'lords-favour',
    'gods-favour': 'lords-favour',
    'lords-favor': 'lords-favour',
    'jesus': 'triumphant',
}


def resolve_family_slug(slug: str | None) -> str:
    raw = (slug or '').strip().lower()
    return LEGACY_FAMILY_SLUG_ALIASES.get(raw, raw)


class FamilyViewSet(viewsets.ModelViewSet):
    queryset = Family.objects.annotate(
        member_count=Count('members', distinct=True),
        total_points=Sum('members__points'),
    ).select_related('leader')
    serializer_class = FamilySerializer
    lookup_field = 'slug'
    pagination_class = None

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'leaderboard']:
            return [permissions.AllowAny()]
        return [IsAdminRole()]

    def get_object(self):
        lookup = self.kwargs.get(self.lookup_field)
        if lookup:
            canonical = resolve_family_slug(lookup)
            if canonical != lookup and Family.objects.filter(slug=canonical).exists():
                self.kwargs[self.lookup_field] = canonical
        return super().get_object()

    def _build_public_detail(self, family, request=None):
        data = dict(FamilySerializer(family, context={'request': request}).data)
        now = timezone.now()
        events_qs = (
            Event.objects.filter(family=family, is_published=True)
            .select_related('family')
            .annotate(registration_count=Count('registrations'))
            .order_by('-start_at')
        )
        announcements_qs = (
            Announcement.objects.filter(
                target_family=family,
                is_published=True,
                publish_at__lte=now,
            )
            .select_related('target_family')
            .order_by('-publish_at')
        )
        attendance_total = AttendanceRecord.objects.filter(family=family).count()
        data['member_count'] = data.get('member_count') or 0
        data['total_points'] = data.get('total_points') or 0
        data['events'] = EventSerializer(events_qs, many=True, context={'request': request}).data
        data['announcements'] = AnnouncementSerializer(
            announcements_qs, many=True, context={'request': request}
        ).data
        data['attendance_total'] = attendance_total
        data['members'] = []
        return data

    def retrieve(self, request, *args, **kwargs):
        family = self.get_object()
        user = request.user
        is_approved_member = bool(
            user and user.is_authenticated and getattr(user, 'is_approved', False)
        )
        if not is_approved_member:
            data = self._build_public_detail(family, request=request)
            return public_etag_response(request, data)

        data = self._build_public_detail(family, request=request)
        profiles = (
            MemberProfile.objects.filter(family=family)
            .select_related('user')
            .order_by('-points', 'user__first_name', 'user__last_name')
        )
        data['members'] = [
            {
                'id': mp.id,
                'user_id': mp.user_id,
                'full_name': mp.user.get_full_name() or mp.user.username,
                'role': mp.user.role,
                'membership_status': mp.membership_status,
                'department': mp.department,
                'points': mp.points,
            }
            for mp in profiles
        ]
        response = Response(data)
        response['Cache-Control'] = 'private, no-store'
        return response

    def list(self, request, *args, **kwargs):
        data, etag = get_or_build(
            'families_list',
            lambda: FamilySerializer(self.get_queryset(), many=True).data,
        )
        return public_etag_response(request, data, etag)

    def perform_create(self, serializer):
        family = serializer.save()
        invalidate_public_cache()
        log_audit_event(self.request.user, 'family.created', 'Family', family.id, {'slug': family.slug})

    def perform_update(self, serializer):
        family = serializer.save()
        invalidate_public_cache()
        log_audit_event(self.request.user, 'family.updated', 'Family', family.id, {'slug': family.slug})

    def perform_destroy(self, instance):
        log_audit_event(self.request.user, 'family.deleted', 'Family', instance.id, {'slug': instance.slug})
        instance.delete()
        invalidate_public_cache()

    @action(detail=False, methods=['get'])
    def leaderboard(self, request):
        data, etag = get_or_build(
            'families_leaderboard',
            lambda: FamilySerializer(
                self.get_queryset().order_by('-total_points', '-member_count'), many=True
            ).data,
        )
        return public_etag_response(request, data, etag)

    @action(detail=True, methods=['post'], url_path='transfer-member')
    def transfer_member(self, request, slug=None):
        family = self.get_object()
        member_id = request.data.get('member_id')
        if not member_id:
            return Response({'detail': 'member_id is required.'}, status=status.HTTP_400_BAD_REQUEST)
        from apps.members.models import MemberProfile

        profile = MemberProfile.objects.filter(user_id=member_id).select_related('family').first()
        if not profile:
            return Response({'detail': 'Member profile not found.'}, status=status.HTTP_404_NOT_FOUND)
        old_family = profile.family
        profile.family = family
        profile.save(update_fields=['family'])
        FamilyTransferLog.objects.create(
            member=profile.user,
            from_family=old_family,
            to_family=family,
            changed_by=request.user,
            reason=request.data.get('reason', ''),
        )
        invalidate_public_cache()
        log_audit_event(request.user, 'family.member_transferred', 'MemberProfile', profile.id, {'to': family.slug})
        return Response({'detail': 'Member transferred.', 'family': family.slug})