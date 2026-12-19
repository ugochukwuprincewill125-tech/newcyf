from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.accounts.models import User
from apps.accounts.permissions import IsAdminRole, IsApprovedMember
from apps.accounts.services import log_audit_event
from apps.families.models import Family
from .models import Notification, NotificationPreference
from .services import EMAIL_PREFERENCE_FIELDS, notify_users


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ['id', 'category', 'title', 'message', 'action_url', 'is_read', 'created_at']


class NotificationPreferenceSerializer(serializers.ModelSerializer):
    class Meta:
        model = NotificationPreference
        fields = ['email_events', 'email_announcements', 'email_celebrations', 'email_games']


class NotificationSendSerializer(serializers.Serializer):
    audience = serializers.ChoiceField(choices=['all', 'family', 'role'])
    family_id = serializers.IntegerField(required=False, allow_null=True)
    role = serializers.ChoiceField(choices=User.Role.choices, required=False, allow_blank=True)
    category = serializers.ChoiceField(choices=list(EMAIL_PREFERENCE_FIELDS), default='announcement')
    title = serializers.CharField(max_length=180)
    message = serializers.CharField()
    action_url = serializers.CharField(max_length=255, required=False, allow_blank=True, default='')

    def validate(self, attrs):
        if attrs['audience'] == 'family' and not attrs.get('family_id'):
            raise serializers.ValidationError({'family_id': 'Choose a family.'})
        if attrs['audience'] == 'role' and not attrs.get('role'):
            raise serializers.ValidationError({'role': 'Choose a role.'})
        return attrs


class NotificationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [IsApprovedMember]
    pagination_class = None

    def get_queryset(self):
        return Notification.objects.filter(recipient=self.request.user)

    @action(detail=True, methods=['post'], url_path='mark-read')
    def mark_read(self, request, pk=None):
        notif = self.get_object()
        notif.is_read = True
        notif.save(update_fields=['is_read'])
        return Response({'is_read': True})

    @action(detail=True, methods=['post'], url_path='mark_read')
    def mark_read_alias(self, request, pk=None):
        return self.mark_read(request, pk=pk)

    @action(detail=False, methods=['get', 'patch'])
    def preferences(self, request):
        prefs, _ = NotificationPreference.objects.get_or_create(user=request.user)
        if request.method == 'PATCH':
            serializer = NotificationPreferenceSerializer(prefs, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
        return Response(NotificationPreferenceSerializer(prefs).data)

    @action(detail=False, methods=['post'], url_path='admin-send', permission_classes=[IsAdminRole])
    def admin_send(self, request):
        serializer = NotificationSendSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        if data['audience'] == 'all':
            users = User.objects.filter(is_active=True, is_approved=True)
        elif data['audience'] == 'family':
            family = Family.objects.filter(id=data['family_id']).first()
            if not family:
                raise serializers.ValidationError({'family_id': 'Family not found.'})
            users = User.objects.filter(
                is_active=True, is_approved=True, profile__family_id=family.id,
            )
        else:
            users = User.objects.filter(
                is_active=True, is_approved=True, role=data['role'],
            )

        count = notify_users(
            users,
            data['category'],
            data['title'],
            data['message'],
            data.get('action_url', ''),
        )
        log_audit_event(request.user, 'notification.sent', 'Notification', metadata={
            'audience': data['audience'],
            'recipients': count,
            'family_id': data.get('family_id'),
            'role': data.get('role'),
        })
        return Response({'recipients': count}, status=status.HTTP_201_CREATED)
