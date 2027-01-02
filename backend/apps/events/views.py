from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import permissions, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from django.core.exceptions import ValidationError as _DjangoValidationError  # noqa: F401
from django.utils.text import slugify
from apps.accounts.permissions import IsLeaderOrContentEditor, get_led_family_id, is_content_editor
from apps.common.public_cache import invalidate_public_cache, public_etag_response
from apps.common.validators import validate_document_upload, validate_image_upload
from apps.accounts.services import log_audit_event
from apps.notifications.services import notify_members, notify_users
from .models import Event, EventRegistration


class EventSerializer(serializers.ModelSerializer):
    family_name = serializers.CharField(source='family.name', read_only=True)
    registration_count = serializers.SerializerMethodField()
    banner_url = serializers.SerializerMethodField()

    def get_registration_count(self, obj):
        annotated = getattr(obj, 'registration_count', None)
        if annotated is not None:
            return annotated
        return obj.registrations.count()

    class Meta:
        model = Event
        fields = [
            'id', 'title', 'slug', 'category', 'description', 'banner', 'banner_url', 'venue',
            'start_at', 'end_at', 'family', 'family_id', 'family_name', 'is_featured', 'registration_required', 'is_published', 'registration_count',
            'flyer', 'flyer_url',
        ]
        extra_kwargs = {'slug': {'required': False}, 'flyer': {'required': False, 'allow_null': True}}

    flyer_url = serializers.SerializerMethodField()

    def validate_banner(self, value):
        if value:
            validate_image_upload(value)
        return value

    def validate_flyer(self, value):
        if value:
            if getattr(value, 'content_type', '') == 'application/pdf':
                validate_document_upload(value)
            else:
                validate_image_upload(value)
        return value

    def validate(self, attrs):
        start = attrs.get('start_at', getattr(self.instance, 'start_at', None))
        end = attrs.get('end_at', getattr(self.instance, 'end_at', None))
        if start and end and end <= start:
            raise serializers.ValidationError({'end_at': 'The end time must be after the start time.'})
        if not self.instance and not attrs.get('slug'):
            base = slugify(attrs.get('title', ''))[:180] or 'event'
            slug, n = base, 2
            while Event.objects.filter(slug=slug).exists():
                slug, n = f'{base}-{n}', n + 1
            attrs['slug'] = slug
        return attrs

    def get_flyer_url(self, obj):
        if not obj.flyer:
            return ''
        try:
            url = obj.flyer.url
        except Exception:
            return ''
        request = self.context.get('request')
        return request.build_absolute_uri(url) if request else url

    def get_banner_url(self, obj):
        if not obj.banner:
            return ''
        try:
            url = obj.banner.url
        except Exception:
            return ''
        request = self.context.get('request')
        return request.build_absolute_uri(url) if request else url


class EventRegistrationSerializer(serializers.ModelSerializer):
    class Meta:
        model = EventRegistration
        fields = ['id', 'event', 'guest_name', 'guest_email', 'registered_at']
        read_only_fields = ['id', 'event', 'registered_at']


class EventViewSet(viewsets.ModelViewSet):
    queryset = Event.objects.select_related('family').annotate(
        registration_count=Count('registrations')
    ).all()
    serializer_class = EventSerializer
    lookup_field = 'slug'
    filterset_fields = ['category', 'family__slug', 'is_featured', 'is_published']
    search_fields = ['title', 'description', 'venue']
    pagination_class = None

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'register']:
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
        is_admin = is_content_editor(user)
        if not is_admin:
            if self.action in ['list', 'retrieve', 'register']:
                qs = qs.filter(is_published=True)
                if user.is_authenticated and not getattr(user, 'is_approved', False):
                    qs = qs.filter(family__isnull=True)
                elif user.is_authenticated:
                    family_id = getattr(getattr(user, 'profile', None), 'family_id', None)
                    qs = qs.filter(Q(family__isnull=True) | Q(family_id=family_id))
                else:
                    qs = qs.filter(family__isnull=True)
            elif getattr(user, 'role', None) == 'family_leader':
                led_family_id = get_led_family_id(user)
                qs = qs.filter(family_id=led_family_id) if led_family_id else qs.none()
        timeframe = self.request.query_params.get('timeframe')
        now = timezone.now()
        if timeframe == 'upcoming':
            return qs.filter(end_at__gte=now).order_by('start_at')
        if timeframe == 'past':
            return qs.filter(end_at__lt=now).order_by('-start_at')
        return qs

    def _validate_family_scope(self, serializer, require=False):
        user = self.request.user
        if getattr(user, 'role', None) != 'family_leader':
            return
        led_family_id = get_led_family_id(user)
        if not led_family_id:
            raise PermissionDenied('Family leaders can only manage events for their own family.')
        family = serializer.validated_data.get('family')
        family_value = getattr(family, 'id', family)
        if family_value is None:
            family_value = serializer.validated_data.get('family_id')
        if family_value is None:
            if require:
                raise PermissionDenied('Family leaders must choose their own family.')
            return
        if str(family_value) != str(led_family_id):
            raise PermissionDenied('Family leaders can only manage events for their own family.')

    def _notify_published(self, event):
        if not event.is_published:
            return
        when = timezone.localtime(event.start_at).strftime('%d %b %Y, %H:%M') if event.start_at else 'soon'
        notify_users(
            notify_members(event.family),
            'event',
            f"New event: {event.title[:120]}",
            f"{event.title} is scheduled for {when}.",
            f"/events/{event.slug}",
        )

    def perform_create(self, serializer):
        self._validate_family_scope(serializer, require=True)
        event = serializer.save(created_by=self.request.user)
        invalidate_public_cache()
        self._notify_published(event)
        log_audit_event(self.request.user, 'event.created', 'Event', event.id)

    def perform_update(self, serializer):
        self._validate_family_scope(serializer)
        was_live = serializer.instance.is_published
        event = serializer.save()
        invalidate_public_cache()
        if not was_live:
            self._notify_published(event)
        log_audit_event(self.request.user, 'event.updated', 'Event', event.id)

    def perform_destroy(self, instance):
        log_audit_event(self.request.user, 'event.deleted', 'Event', instance.id)
        instance.delete()
        invalidate_public_cache()

    @action(detail=True, methods=['post'])
    def register(self, request, slug=None):
        event = self.get_object()
        if request.user.is_authenticated:
            reg, created = EventRegistration.objects.get_or_create(event=event, user=request.user)
            if not created:
                return Response({'detail': 'You are already registered for this event.'}, status=status.HTTP_409_CONFLICT)
            return Response(EventRegistrationSerializer(reg).data, status=status.HTTP_201_CREATED)
        serializer = EventRegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        reg = serializer.save(event=event)
        return Response(EventRegistrationSerializer(reg).data, status=status.HTTP_201_CREATED)