from django.db.models import Count, Sum
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.accounts.permissions import IsAdminRole
from apps.accounts.services import log_audit_event
from .models import Family, FamilyTransferLog
from .serializers import FamilySerializer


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

    def perform_update(self, serializer):
        family = serializer.save()
        log_audit_event(self.request.user, 'family.updated', 'Family', family.id, {'slug': family.slug})

    @action(detail=False, methods=['get'])
    def leaderboard(self, request):
        families = self.get_queryset().order_by('-total_points', '-member_count')
        return Response(FamilySerializer(families, many=True).data)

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
        log_audit_event(request.user, 'family.member_transferred', 'MemberProfile', profile.id, {'to': family.slug})
        return Response({'detail': 'Member transferred.', 'family': family.slug})