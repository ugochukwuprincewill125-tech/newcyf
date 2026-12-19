from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from apps.accounts.permissions import IsAdminRole
from apps.accounts.services import log_audit_event
from .models import ContactMessage
from .serializers import ContactMessageAdminSerializer, ContactMessageCreateSerializer


class ContactMessageViewSet(viewsets.ModelViewSet):
    queryset = ContactMessage.objects.all()
    throttle_scope = 'contact'

    def get_serializer_class(self):
        if self.action == 'create':
            return ContactMessageCreateSerializer
        return ContactMessageAdminSerializer

    def get_permissions(self):
        if self.action == 'create':
            return [AllowAny()]
        return [IsAdminRole()]

    def get_queryset(self):
        queryset = super().get_queryset()
        if self.action != 'create':
            queryset = queryset.filter(is_deleted=False)
            status_filter = self.request.query_params.get('status')
            if status_filter == 'unread':
                queryset = queryset.filter(is_read=False)
            elif status_filter == 'archived':
                queryset = queryset.filter(is_archived=True)
            elif status_filter == 'inbox':
                queryset = queryset.filter(is_archived=False)
        return queryset

    def create(self, request, *args, **kwargs):
        if str(request.data.get('website') or '').strip():
            return Response(
                {'detail': 'Message received. Thank you for reaching out to CYF AVMCC.'},
                status=status.HTTP_201_CREATED,
            )
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        message = serializer.save()
        return Response(
            {
                'detail': 'Message received. Thank you for reaching out to CYF AVMCC.',
                'id': message.id,
            },
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=['post'], url_path='mark-read')
    def mark_read(self, request, pk=None):
        message = self.get_object()
        message.is_read = True
        if message.read_at is None:
            message.read_at = timezone.now()
        message.save(update_fields=['is_read', 'read_at'])
        log_audit_event(request.user, 'contact_message.read', 'ContactMessage', str(message.id))
        return Response(self.get_serializer(message).data)

    @action(detail=True, methods=['post'], url_path='archive')
    def archive(self, request, pk=None):
        message = self.get_object()
        message.is_archived = True
        message.save(update_fields=['is_archived'])
        log_audit_event(request.user, 'contact_message.archived', 'ContactMessage', str(message.id))
        return Response(self.get_serializer(message).data)

    @action(detail=True, methods=['post'], url_path='unarchive')
    def unarchive(self, request, pk=None):
        message = self.get_object()
        message.is_archived = False
        message.save(update_fields=['is_archived'])
        log_audit_event(request.user, 'contact_message.unarchived', 'ContactMessage', str(message.id))
        return Response(self.get_serializer(message).data)

    def destroy(self, request, *args, **kwargs):
        message = self.get_object()
        message.is_deleted = True
        message.deleted_at = timezone.now()
        message.save(update_fields=['is_deleted', 'deleted_at'])
        log_audit_event(request.user, 'contact_message.deleted', 'ContactMessage', str(message.id))
        return Response(status=status.HTTP_204_NO_CONTENT)
