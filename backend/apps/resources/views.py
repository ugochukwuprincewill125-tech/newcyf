from django.db.models import F
from django.http import HttpResponse
from rest_framework import permissions, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.accounts.permissions import IsContentEditor, is_content_editor
from apps.common.validators import validate_document_upload
from apps.notifications.services import notify_newly_published
from .models import ResourceItem


class ResourceItemSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()
    class Meta:
        model = ResourceItem
        fields = ['id', 'title', 'category', 'description', 'file', 'external_link', 'file_url', 'preview_text', 'download_count', 'is_published', 'created_at']
        extra_kwargs = {'file': {'required': False, 'allow_null': True}}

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

    def validate_file(self, value):
        if value:
            validate_document_upload(value)
        return value


class ResourceItemViewSet(viewsets.ModelViewSet):
    queryset = ResourceItem.objects.all()
    serializer_class = ResourceItemSerializer
    filterset_fields = ['category', 'is_published']
    search_fields = ['title', 'description']
    pagination_class = None
    def get_permissions(self):
        public_actions = ['list', 'retrieve', 'record_download', 'download_text']
        return [permissions.AllowAny()] if self.action in public_actions else [IsContentEditor()]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        is_admin = is_content_editor(user)
        if not is_admin:
            qs = qs.filter(is_published=True)
        return qs

    def perform_create(self, serializer):
        resource = serializer.save()
        notify_newly_published(
            False, resource, 'announcement',
            f"New resource: {resource.title[:120]}",
            f"{resource.title} is now available.",
            '/resources',
        )

    def perform_update(self, serializer):
        was_published = serializer.instance.is_published
        resource = serializer.save()
        notify_newly_published(
            was_published, resource, 'announcement',
            f"New resource: {resource.title[:120]}",
            f"{resource.title} is now available.",
            '/resources',
        )

    @action(detail=True, methods=['post'], url_path='record_download')
    def record_download(self, request, pk=None):
        ResourceItem.objects.filter(pk=pk).update(download_count=F('download_count') + 1)
        return Response({'detail': 'Download recorded.'})

    @action(detail=True, methods=['get'], url_path='download-text')
    def download_text(self, request, pk=None):
        resource = self.get_object()
        content = f"{resource.title}\n{'='.len(resource.title)}\n\n{resource.description}\n\n{resource.preview_text}"
        response = HttpResponse(content, content_type='text/plain; charset=utf-8')
        response['Content-Disposition'] = f'attachment; filename="cyf-resource-{pk}.txt"'
        return response