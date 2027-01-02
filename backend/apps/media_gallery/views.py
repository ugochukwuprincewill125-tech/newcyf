from urllib.parse import urlparse
from django.db.models import Prefetch
from rest_framework import permissions, serializers, viewsets
from apps.accounts.permissions import IsContentEditor, is_content_editor
from apps.common.public_cache import get_or_build, invalidate_public_cache, public_etag_response
from apps.common.validators import validate_image_upload, validate_video_upload
from apps.notifications.services import notify_newly_published
from .models import MediaAlbum, MediaItem


class MediaItemSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()
    class Meta:
        model = MediaItem
        fields = ['id', 'album', 'album_id', 'media_type', 'file', 'video_url', 'url', 'caption', 'created_at']
        extra_kwargs = {'file': {'required': False, 'allow_null': True}}

    def validate(self, attrs):
        file = attrs.get('file', getattr(self.instance, 'file', None))
        video_url = attrs.get('video_url', getattr(self.instance, 'video_url', ''))
        if not file and not video_url:
            raise serializers.ValidationError('Upload a file or provide a video link.')
        if video_url and not file:
            attrs['media_type'] = MediaItem.MediaType.VIDEO
        return attrs

    def get_url(self, obj):
        if not obj.file:
            return obj.video_url or ''
        try:
            url = obj.file.url
        except Exception:
            return str(obj.file)
        request = self.context.get('request')
        if url.startswith('http'):
            return url
        return request.build_absolute_uri(url) if request else url

    def validate_file(self, value):
        if value and hasattr(value, 'content_type'):
            if self.initial_data.get('media_type') == MediaItem.MediaType.VIDEO:
                validate_video_upload(value)
            else:
                validate_image_upload(value)
        return value


class MediaAlbumSerializer(serializers.ModelSerializer):
    items = MediaItemSerializer(many=True, read_only=True)
    cover_image_url = serializers.SerializerMethodField()
    class Meta:
        model = MediaAlbum
        fields = ['id', 'title', 'slug', 'category', 'description', 'event', 'cover_image', 'cover_image_url', 'is_published', 'items', 'created_at']
        extra_kwargs = {'cover_image': {'required': False, 'allow_null': True}}

    def get_cover_image_url(self, obj):
        if not obj.cover_image:
            return ''
        try:
            url = obj.cover_image.url
        except Exception:
            return ''
        request = self.context.get('request')
        return request.build_absolute_uri(url) if request else url

    def validate_cover_image(self, value):
        if value and hasattr(value, 'content_type'):
            validate_image_upload(value)
        return value


class MediaAlbumViewSet(viewsets.ModelViewSet):
    queryset = MediaAlbum.objects.prefetch_related(
        Prefetch('items', queryset=MediaItem.objects.order_by('-created_at'))
    ).all()
    serializer_class = MediaAlbumSerializer
    filterset_fields = ['category', 'is_published']
    search_fields = ['title', 'description']
    pagination_class = None
    def get_permissions(self):
        return [permissions.AllowAny()] if self.action in ['list', 'retrieve'] else [IsContentEditor()]

    def list(self, request, *args, **kwargs):
        if not is_content_editor(request.user) and not request.query_params:
            data, etag = get_or_build(
                'gallery_albums_public',
                lambda: self.get_serializer(self.filter_queryset(self.get_queryset()), many=True).data,
            )
            return public_etag_response(request, data, etag)
        return super().list(request, *args, **kwargs)

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        is_admin = is_content_editor(user)
        if not is_admin:
            qs = qs.filter(is_published=True)
        return qs

    def perform_create(self, serializer):
        album = serializer.save()
        invalidate_public_cache()
        notify_newly_published(
            False, album, 'announcement',
            f"New photo album: {album.title[:120]}",
            f"{album.title} is now available.",
            '/memories',
        )

    def perform_update(self, serializer):
        was_published = serializer.instance.is_published
        album = serializer.save()
        invalidate_public_cache()
        notify_newly_published(
            was_published, album, 'announcement',
            f"New photo album: {album.title[:120]}",
            f"{album.title} is now available.",
            '/memories',
        )

    def perform_destroy(self, instance):
        instance.delete()
        invalidate_public_cache()


class MediaItemViewSet(viewsets.ModelViewSet):
    queryset = MediaItem.objects.select_related('album').all()
    serializer_class = MediaItemSerializer
    pagination_class = None

    def get_permissions(self):
        return [permissions.AllowAny()] if self.action in ['list', 'retrieve'] else [IsContentEditor()]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        is_admin = is_content_editor(user)
        if not is_admin:
            qs = qs.filter(album__is_published=True)
        return qs

    def _validated_url(self, value):
        parsed = urlparse(str(value))
        if parsed.scheme not in ('http', 'https', ''):
            raise serializers.ValidationError({'url': 'Enter a valid http(s) URL or upload a file.'})
        return value

    def perform_create(self, serializer):
        url = self.request.data.get('url')
        if url and not self.request.FILES.get('file'):
            serializer.save(
                uploaded_by=self.request.user if self.request.user.is_authenticated else None,
                file=self._validated_url(url),
            )
        else:
            serializer.save(uploaded_by=self.request.user if self.request.user.is_authenticated else None)
        invalidate_public_cache()

    def perform_update(self, serializer):
        url = self.request.data.get('url')
        if url and not self.request.FILES.get('file'):
            serializer.save(file=self._validated_url(url))
        else:
            serializer.save()
        invalidate_public_cache()

    def perform_destroy(self, instance):
        instance.delete()
        invalidate_public_cache()