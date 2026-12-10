from django.db.models import F
from rest_framework import permissions, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.accounts.permissions import IsAdminRole
from .models import ResourceItem


class ResourceItemSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()
    class Meta:
        model = ResourceItem
        fields = ['id', 'title', 'category', 'description', 'file', 'file_url', 'preview_text', 'download_count', 'created_at']
    def get_file_url(self, obj):
        if not obj.file:
            return ''
        try:
            url = obj.file.url
        except Exception:
            return str(obj.file)
        request = self.context.get('request')
        if str(url).startswith('http'):
            return url
        return request.build_absolute_uri(url) if request else url


class ResourceItemViewSet(viewsets.ModelViewSet):
    queryset = ResourceItem.objects.all()
    serializer_class = ResourceItemSerializer
    filterset_fields = ['category']
    search_fields = ['title', 'description']
    pagination_class = None
    def get_permissions(self):
        return [permissions.AllowAny()] if self.action in ['list', 'retrieve', 'record_download'] else [IsAdminRole()]

    @action(detail=True, methods=['post'], url_path='record_download')
    def record_download(self, request, pk=None):
        ResourceItem.objects.filter(pk=pk).update(download_count=F('download_count') + 1)
        return Response({'detail': 'Download recorded.'})