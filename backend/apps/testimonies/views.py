from django.db.models import Q
from django.utils import timezone
from rest_framework import permissions, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.accounts.permissions import ADMIN_ROLES, IsAdminRole, IsApprovedMember
from apps.accounts.services import log_audit_event
from .models import Testimony


class TestimonySerializer(serializers.ModelSerializer):
    member_name = serializers.SerializerMethodField()
    class Meta:
        model = Testimony
        fields = ['id', 'member_id', 'member_name', 'title', 'story', 'is_public_submission', 'moderation_status', 'created_at']
        read_only_fields = ['id', 'moderation_status', 'created_at', 'member_id']
    def get_member_name(self, obj):
        return obj.member.get_full_name() or obj.member.username


class TestimonyViewSet(viewsets.ModelViewSet):
    queryset = Testimony.objects.select_related('member').all()
    serializer_class = TestimonySerializer
    pagination_class = None

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.AllowAny()]
        if self.action in ['approve', 'reject', 'moderate']:
            return [IsAdminRole()]
        return [IsApprovedMember()]

    def get_queryset(self):
        user = self.request.user
        if user.is_authenticated and (user.role in ADMIN_ROLES or user.is_superuser):
            return super().get_queryset()
        approved_public = Q(moderation_status=Testimony.ModerationStatus.APPROVED, is_public_submission=True)
        if user.is_authenticated:
            return super().get_queryset().filter(approved_public | Q(member=user))
        return super().get_queryset().filter(approved_public)

    def list(self, request, *args, **kwargs):
        qs = self.filter_queryset(self.get_queryset())
        serializer = self.get_serializer(qs, many=True)
        return Response({'results': serializer.data, 'count': len(serializer.data)})

    def perform_create(self, serializer):
        serializer.save(member=self.request.user, moderation_status=Testimony.ModerationStatus.PENDING)

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        testimony = self.get_object()
        testimony.moderation_status = Testimony.ModerationStatus.APPROVED
        testimony.reviewed_by = request.user
        testimony.reviewed_at = timezone.now()
        testimony.save(update_fields=['moderation_status', 'reviewed_by', 'reviewed_at'])
        log_audit_event(request.user, 'testimony.approved', 'Testimony', testimony.id)
        return Response(TestimonySerializer(testimony).data)

    @action(detail=True, methods=['post'])
    def reject(self, request, pk=None):
        testimony = self.get_object()
        testimony.moderation_status = Testimony.ModerationStatus.REJECTED
        testimony.reviewed_by = request.user
        testimony.reviewed_at = timezone.now()
        testimony.save(update_fields=['moderation_status', 'reviewed_by', 'reviewed_at'])
        log_audit_event(request.user, 'testimony.rejected', 'Testimony', testimony.id)
        return Response(TestimonySerializer(testimony).data)

    @action(detail=True, methods=['post'])
    def moderate(self, request, pk=None):
        status_val = request.data.get('status')
        if status_val == 'approved':
            return self.approve(request, pk=pk)
        if status_val == 'rejected':
            return self.reject(request, pk=pk)
        return Response({'detail':'Invalid status'}, status=400)