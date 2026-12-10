from rest_framework import permissions, serializers, viewsets
from apps.accounts.permissions import IsAdminRole
from .models import MediaAlbum, MediaItem


class MediaItemSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()
    class Meta:
        model = MediaItem
        fields = ['id', 'album', 'album_id', 'media_type', 'file', 'url', 'caption', 'created_at']
    def get_url(self, obj):
        if not obj.file:
            return ''
        try:
            url = obj.file.url
        except Exception:
            return str(obj.file)
        request = self.context.get('request')
        if url.startswith('http'):
            return url
        return request.build_absolute_uri(url) if request else url


class MediaAlbumSerializer(serializers.ModelSerializer):
    items = MediaItemSerializer(many=True, read_only=True)
    cover_image_url = serializers.SerializerMethodField()
    class Meta:
        model = MediaAlbum
        fields = ['id', 'title', 'slug', 'category', 'description', 'event', 'cover_image', 'cover_image_url', 'items', 'created_at']
    def get_cover_image_url(self, obj):
        if not obj.cover_image:
            return ''
        try:
            url = obj.cover_image.url
        except Exception:
            return ''
        request = self.context.get('request')
        return request.build_absolute_uri(url) if request else url


class MediaAlbumViewSet(viewsets.ModelViewSet):
    queryset = MediaAlbum.objects.prefetch_related('items').all()
    serializer_class = MediaAlbumSerializer
    filterset_fields = ['category']
    search_fields = ['title', 'description']
    pagination_class = None
    def get_permissions(self):
        return [permissions.AllowAny()] if self.action in ['list', 'retrieve'] else [IsAdminRole()]


class MediaItemViewSet(viewsets.ModelViewSet):
    queryset = MediaItem.objects.all()
    serializer_class = MediaItemSerializer
    pagination_class = None
    def get_permissions(self):
        return [permissions.AllowAny()] if self.action in ['list', 'retrieve'] else [IsAdminRole()]
    def perform_create(self, serializer):
        # accept url field as file path string fallback
        url = self.request.data.get('url')
        if url and not self.request.FILES.get('file'):
            serializer.save(uploaded_by=self.request.user if self.request.user.is_authenticated else None, file=url)
        else:
            serializer.save(uploaded_by=self.request.user if self.request.user.is_authenticated else None)