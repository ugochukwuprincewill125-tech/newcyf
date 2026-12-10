from rest_framework import serializers
from apps.accounts.permissions import ADMIN_ROLES
from .models import MemberProfile


class MemberDirectorySerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    email = serializers.SerializerMethodField()
    phone = serializers.SerializerMethodField()
    family_name = serializers.CharField(source='family.name', read_only=True)
    family_slug = serializers.CharField(source='family.slug', read_only=True)
    family_color = serializers.CharField(source='family.color_hex', read_only=True)
    role = serializers.CharField(source='user.role', read_only=True)

    class Meta:
        model = MemberProfile
        fields = [
            'id', 'user_id', 'full_name', 'email', 'phone', 'bio', 'avatar', 'avatar_url',
            'membership_status', 'family_name', 'family_slug', 'family_color', 'department', 'role', 'points',
        ]

    avatar_url = serializers.SerializerMethodField()

    def get_avatar_url(self, obj):
        if not obj.avatar:
            return ''
        try:
            url = obj.avatar.url
        except Exception:
            return ''
        request = self.context.get('request')
        return request.build_absolute_uri(url) if request else url

    def _can_view_private(self, obj) -> bool:
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        if request.user.id == obj.user_id or request.user.role in ADMIN_ROLES or request.user.is_superuser:
            return True
        if request.user.role == 'family_leader' and obj.family and obj.family.leader_id == request.user.id:
            return True
        return False

    def get_full_name(self, obj):
        return obj.user.get_full_name() or obj.user.username

    def get_email(self, obj):
        return obj.user.email if self._can_view_private(obj) else None

    def get_phone(self, obj):
        return obj.phone if self._can_view_private(obj) else None