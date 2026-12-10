from django.db.models import Q
from django.utils import timezone
from rest_framework import permissions, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.accounts.permissions import IsLeaderOrAdmin
from .models import Event, EventRegistration


class EventSerializer(serializers.ModelSerializer):
    family_name = serializers.CharField(source='family.name', read_only=True)
    registration_count = serializers.IntegerField(source='registrations.count', read_only=True)
    banner_url = serializers.SerializerMethodField()

    class Meta:
        model = Event
        fields = [
            'id', 'title', 'slug', 'category', 'description', 'banner', 'banner_url', 'venue',
            'start_at', 'end_at', 'family', 'family_id', 'family_name', 'is_featured', 'registration_required', 'registration_count',
        ]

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
    queryset = Event.objects.select_related('family').all()
    serializer_class = EventSerializer
    lookup_field = 'slug'
    filterset_fields = ['category', 'family__slug', 'is_featured']
    search_fields = ['title', 'description', 'venue']
    pagination_class = None

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'register']:
            return [permissions.AllowAny()]
        return [IsLeaderOrAdmin()]

    def get_queryset(self):
        qs = super().get_queryset()
        timeframe = self.request.query_params.get('timeframe')
        now = timezone.now()
        if timeframe == 'upcoming':
            return qs.filter(end_at__gte=now).order_by('start_at')
        if timeframe == 'past':
            return qs.filter(end_at__lt=now).order_by('-start_at')
        return qs

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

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