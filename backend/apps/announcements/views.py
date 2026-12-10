from django.db.models import Q
from django.utils import timezone
from rest_framework import permissions, serializers, viewsets
from apps.accounts.permissions import IsLeaderOrAdmin
from .models import Announcement


class AnnouncementSerializer(serializers.ModelSerializer):
    target_family_name = serializers.CharField(source='target_family.name', read_only=True)
    target_family_slug = serializers.CharField(source='target_family.slug', read_only=True)

    class Meta:
        model = Announcement
        fields = [
            'id', 'title', 'category', 'summary', 'body',
            'target_family', 'target_family_id', 'target_family_name', 'target_family_slug',
            'publish_at', 'is_published', 'created_at',
        ]


class AnnouncementViewSet(viewsets.ModelViewSet):
    queryset = Announcement.objects.select_related('target_family').all()
    serializer_class = AnnouncementSerializer
    filterset_fields = ['category', 'target_family__slug']
    search_fields = ['title', 'summary', 'body']
    pagination_class = None

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.AllowAny()]
        return [IsLeaderOrAdmin()]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if user.is_authenticated and user.role in {'admin', 'super_admin'}:
            return qs
        now = timezone.now()
        qs = qs.filter(is_published=True, publish_at__lte=now)
        if user.is_authenticated:
            family_id = getattr(getattr(user, 'profile', None), 'family_id', None)
            return qs.filter(Q(target_family__isnull=True) | Q(target_family_id=family_id))
        return qs.filter(target_family__isnull=True)

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)