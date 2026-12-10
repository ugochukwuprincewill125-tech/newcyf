from rest_framework import permissions, serializers, viewsets
from apps.accounts.permissions import IsAdminRole
from .models import MediaAlbum, MediaItem


class MediaItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = MediaItem
        fields = ["id", "album", "media_type", "file", "caption", "created_at"]


class MediaAlbumSerializer(serializers.ModelSerializer):
    items = MediaItemSerializer(many=True, read_only=True)

    class Meta:
        model = MediaAlbum
        fields = ["id", "title", "slug", "category", "description", "event", "cover_image", "items", "created_at"]


class MediaAlbumViewSet(viewsets.ModelViewSet):
    queryset = MediaAlbum.objects.prefetch_related("items").all()
    serializer_class = MediaAlbumSerializer
    filterset_fields = ["category"]
    search_fields = ["title", "description"]

    def get_permissions(self):
        return [permissions.AllowAny()] if self.action in ["list", "retrieve"] else [IsAdminRole()]


class MediaItemViewSet(viewsets.ModelViewSet):
    queryset = MediaItem.objects.all()
    serializer_class = MediaItemSerializer

    def get_permissions(self):
        return [permissions.AllowAny()] if self.action in ["list", "retrieve"] else [IsAdminRole()]
