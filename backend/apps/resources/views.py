from django.db.models import F
from rest_framework import permissions, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.accounts.permissions import IsAdminRole
from .models import ResourceItem


class ResourceItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = ResourceItem
        fields = ["id", "title", "category", "description", "file", "preview_text", "download_count", "created_at"]


class ResourceItemViewSet(viewsets.ModelViewSet):
    queryset = ResourceItem.objects.all()
    serializer_class = ResourceItemSerializer
    filterset_fields = ["category"]
    search_fields = ["title", "description"]

    def get_permissions(self):
        return [permissions.AllowAny()] if self.action in ["list", "retrieve", "record_download"] else [IsAdminRole()]

    @action(detail=True, methods=["post"])
    def record_download(self, request, pk=None):
        ResourceItem.objects.filter(pk=pk).update(download_count=F("download_count") + 1)
        return Response({"detail": "Download recorded."})
