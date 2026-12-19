from rest_framework import permissions, serializers, viewsets
from apps.accounts.permissions import IsContentEditor, is_content_editor
from apps.common.validators import validate_audio_upload, validate_image_upload
from apps.notifications.services import notify_newly_published
from .models import Sermon


class SermonSerializer(serializers.ModelSerializer):
    class Meta:
        model = Sermon
        fields = [
            'id', 'title', 'speaker', 'sermon_date', 'scripture_references', 'series', 'description',
            'audio_file', 'video_url', 'audio_url', 'image', 'image_url', 'duration_minutes', 'is_published',
        ]
        extra_kwargs = {'audio_file': {'required': False, 'allow_null': True}, 'image': {'required': False, 'allow_null': True}}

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

    def validate_audio_file(self, value):
        validate_audio_upload(value)
        return value


class SermonViewSet(viewsets.ModelViewSet):
    queryset = Sermon.objects.all()
    serializer_class = SermonSerializer
    filterset_fields = ['speaker', 'series', 'is_published']
    search_fields = ['title', 'speaker', 'scripture_references', 'description']
    pagination_class = None
    def get_permissions(self):
        return [permissions.AllowAny()] if self.action in ['list', 'retrieve'] else [IsContentEditor()]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        is_admin = is_content_editor(user)
        if not is_admin:
            qs = qs.filter(is_published=True)
        return qs

    def perform_create(self, serializer):
        sermon = serializer.save()
        notify_newly_published(
            False, sermon, 'announcement',
            f"New sermon: {sermon.title[:120]}",
            f"{sermon.title} is now available.",
            '/sermons',
        )

    def perform_update(self, serializer):
        was_published = serializer.instance.is_published
        sermon = serializer.save()
        notify_newly_published(
            was_published, sermon, 'announcement',
            f"New sermon: {sermon.title[:120]}",
            f"{sermon.title} is now available.",
            '/sermons',
        )
