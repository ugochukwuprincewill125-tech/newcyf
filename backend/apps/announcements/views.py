from django.db.models import Q
from django.utils import timezone
from rest_framework import permissions, serializers, viewsets
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from apps.accounts.permissions import IsLeaderOrContentEditor, get_led_family_id, is_content_editor
from apps.accounts.services import log_audit_event
from apps.common.public_cache import invalidate_public_cache, public_etag_response
from apps.common.validators import validate_image_upload
from apps.notifications.services import notify_members, notify_users
from .models import Announcement


class AnnouncementSerializer(serializers.ModelSerializer):
    target_family_name = serializers.CharField(source='target_family.name', read_only=True)
    target_family_slug = serializers.CharField(source='target_family.slug', read_only=True)

    class Meta:
        model = Announcement
        fields = [
            'id', 'title', 'category', 'summary', 'body',
            'target_family', 'target_family_id', 'target_family_name', 'target_family_slug',
            'publish_at', 'is_published', 'created_at', 'image', 'image_url',
        ]
        extra_kwargs = {'image': {'required': False, 'allow_null': True}}

    image_url = serializers.SerializerMethodField()

    def validate_image(self, value):
        if value:
            validate_image_upload(value)
        return value

    def get_image_url(self, obj):
        if not obj.image:
            return ''
        try:
            url = obj.image.url
        except Exception:
            return ''
        request = self.context.get('request')
        return request.build_absolute_uri(url) if request and not str(url).startswith('http') else url


class AnnouncementViewSet(viewsets.ModelViewSet):
    queryset = Announcement.objects.select_related('target_family').all()
    serializer_class = AnnouncementSerializer
    filterset_fields = ['category', 'target_family__slug']
    search_fields = ['title', 'summary', 'body']
    pagination_class = None

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.AllowAny()]
        return [IsLeaderOrContentEditor()]

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        serializer = self.get_serializer(queryset, many=True)
        if not request.user.is_authenticated:
            return public_etag_response(request, serializer.data)
        return Response(serializer.data)

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if is_content_editor(user):
            return qs
        if self.action in ['list', 'retrieve']:
            now = timezone.now()
            qs = qs.filter(is_published=True, publish_at__lte=now)
            requested_slug = (self.request.query_params.get('target_family__slug') or '').strip().lower()
            if requested_slug:
                aliases = {
                    'gods-favor': 'lords-favour',
                    'gods-favour': 'lords-favour',
                    'lords-favor': 'lords-favour',
                    'jesus': 'triumphant',
                }
                canonical = aliases.get(requested_slug, requested_slug)
                return qs.filter(target_family__slug=canonical)
            if user.is_authenticated:
                if not getattr(user, 'is_approved', False):
                    return qs.none()
                if getattr(user, 'role', None) == 'family_leader':
                    led_family_id = get_led_family_id(user)
                    if led_family_id:
                        return super().get_queryset().filter(
                            Q(author=user, target_family_id=led_family_id)
                            | (Q(is_published=True, publish_at__lte=now) & Q(target_family__isnull=True))
                        )
                family_id = getattr(getattr(user, 'profile', None), 'family_id', None)
                return qs.filter(Q(target_family__isnull=True) | Q(target_family_id=family_id))
            return qs.filter(target_family__isnull=True)
        if getattr(user, 'role', None) == 'family_leader':
            family_id = get_led_family_id(user)
            return qs.filter(author=user, target_family_id=family_id) if family_id else qs.none()
        return qs

    def get_object(self):
        obj = super().get_object()
        user = self.request.user
        if self.action in ['update', 'partial_update', 'destroy'] and getattr(user, 'role', None) == 'family_leader':
            family_id = get_led_family_id(user)
            if obj.author_id != user.id or obj.target_family_id != family_id:
                raise PermissionDenied('Family leaders can only manage their own family announcements.')
        return obj

    def _notify_published(self, announcement):
        if not announcement.is_published or announcement.publish_at > timezone.now():
            return
        audience = announcement.target_family or 'the fellowship'
        notify_users(
            notify_members(announcement.target_family),
            'announcement',
            f"New announcement: {announcement.title[:120]}",
            announcement.summary or f"{announcement.title} is now available for {audience}.",
            '/announcements',
        )

    def perform_create(self, serializer):
        user = self.request.user
        target = serializer.validated_data.get('target_family')
        if getattr(user, 'role', None) == 'family_leader':
            family_id = get_led_family_id(user)
            if not family_id or target is None or getattr(target, 'id', None) != family_id:
                raise PermissionDenied('Family leaders can only post to their own family.')
        announcement = serializer.save(author=user)
        invalidate_public_cache()
        self._notify_published(announcement)
        log_audit_event(user, 'announcement.created', 'Announcement', announcement.id)

    def perform_update(self, serializer):
        user = self.request.user
        if 'target_family' in serializer.validated_data:
            target = serializer.validated_data.get('target_family')
        else:
            target = serializer.instance.target_family
        if getattr(user, 'role', None) == 'family_leader':
            family_id = get_led_family_id(user)
            if not family_id or target is None or getattr(target, 'id', None) != family_id:
                raise PermissionDenied('Family leaders can only post to their own family.')
        was_live = serializer.instance.is_published and serializer.instance.publish_at <= timezone.now()
        announcement = serializer.save()
        invalidate_public_cache()
        if not was_live:
            self._notify_published(announcement)
        log_audit_event(user, 'announcement.updated', 'Announcement', announcement.id)

    def perform_destroy(self, instance):
        log_audit_event(self.request.user, 'announcement.deleted', 'Announcement', instance.id)
        instance.delete()
        invalidate_public_cache()
