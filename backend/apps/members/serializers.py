from django.core.exceptions import ValidationError
from rest_framework import serializers
from apps.accounts.permissions import ADMIN_ROLES
from apps.accounts.validators import validate_nigerian_phone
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


class MyProfileSerializer(serializers.ModelSerializer):
    first_name = serializers.CharField(source='user.first_name', read_only=True)
    last_name = serializers.CharField(source='user.last_name', read_only=True)
    full_name = serializers.SerializerMethodField()
    email = serializers.EmailField(source='user.email', read_only=True)
    family_name = serializers.CharField(source='family.name', read_only=True)
    family_slug = serializers.CharField(source='family.slug', read_only=True)
    family_color = serializers.CharField(source='family.color_hex', read_only=True)
    avatar_url = serializers.SerializerMethodField()
    profile_completed = serializers.SerializerMethodField()
    profile_missing_fields = serializers.SerializerMethodField()

    class Meta:
        model = MemberProfile
        fields = [
            'id', 'first_name', 'last_name', 'full_name', 'email', 'phone', 'bio',
            'avatar', 'avatar_url', 'department', 'membership_status', 'birthday',
            'show_birthday_publicly', 'wedding_anniversary', 'show_anniversary_publicly',
            'family_name', 'family_slug', 'family_color', 'points',
            'profile_completed', 'profile_missing_fields',
        ]

    def get_full_name(self, obj):
        return obj.user.get_full_name() or obj.user.username

    def get_avatar_url(self, obj):
        if not obj.avatar:
            return ''
        try:
            url = obj.avatar.url
        except Exception:
            return ''
        request = self.context.get('request')
        return request.build_absolute_uri(url) if request else url

    def get_profile_missing_fields(self, obj):
        missing = []
        if not obj.user.first_name.strip():
            missing.append('first_name')
        if not obj.user.last_name.strip():
            missing.append('last_name')
        if not obj.bio.strip():
            missing.append('bio')
        if not obj.birthday:
            missing.append('birthday')
        return missing

    def get_profile_completed(self, obj):
        return not self.get_profile_missing_fields(obj)


class MyProfileUpdateSerializer(serializers.Serializer):
    first_name = serializers.CharField(max_length=150, required=False)
    last_name = serializers.CharField(max_length=150, required=False)
    phone = serializers.CharField(max_length=32, required=False, allow_blank=True)
    bio = serializers.CharField(required=False, allow_blank=True)
    department = serializers.CharField(max_length=80, required=False, allow_blank=True)
    birthday = serializers.DateField(required=False, allow_null=True)
    show_birthday_publicly = serializers.BooleanField(required=False)
    wedding_anniversary = serializers.DateField(required=False, allow_null=True)
    show_anniversary_publicly = serializers.BooleanField(required=False)

    def validate_phone(self, value):
        try:
            return validate_nigerian_phone(value)
        except ValidationError as exc:
            raise serializers.ValidationError(exc.messages)