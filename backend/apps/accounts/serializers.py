from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from rest_framework import serializers

from .models import AuditLog, User
from .validators import validate_nigerian_phone, validate_strong_password


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "role",
            "is_email_verified",
            "is_approved",
            "date_joined",
        ]
        read_only_fields = ["id", "role", "is_email_verified", "is_approved", "date_joined"]


class RegisterSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(max_length=254)
    first_name = serializers.CharField(max_length=150)
    last_name = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True, min_length=8, max_length=128)
    family_slug = serializers.CharField(write_only=True, required=False, allow_blank=True, max_length=80)
    phone = serializers.CharField(write_only=True, required=False, allow_blank=True, max_length=20)

    class Meta:
        model = User
        fields = ["email", "username", "first_name", "last_name", "password", "family_slug", "phone"]
        extra_kwargs = {
            "username": {"required": False, "allow_blank": True},
        }

    def validate_email(self, value):
        email = value.strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError("An account with this email already exists. Please sign in instead.")
        return email

    def validate_first_name(self, value):
        name = value.strip()
        if not name:
            raise serializers.ValidationError("Please enter your first name.")
        return name

    def validate_last_name(self, value):
        name = value.strip()
        if not name:
            raise serializers.ValidationError("Please enter your last name.")
        return name

    def validate_password(self, value):
        try:
            validate_strong_password(value)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(list(exc.messages))
        return value

    def validate_phone(self, value):
        try:
            return validate_nigerian_phone(value)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(list(exc.messages))

    def validate_family_slug(self, value):
        slug = (value or "").strip()
        if not slug:
            return ""
        from apps.families.models import Family

        if not Family.objects.filter(slug=slug).exists():
            raise serializers.ValidationError("The selected family does not exist.")
        return slug

    @transaction.atomic
    def create(self, validated_data):
        family_slug = validated_data.pop("family_slug", "")
        phone = validated_data.pop("phone", "")
        password = validated_data.pop("password")
        user = User(**validated_data, role=User.Role.MEMBER, is_approved=True)
        user.set_password(password)
        user.save()

        from apps.families.models import Family
        from apps.members.models import MemberProfile

        family = Family.objects.filter(slug=family_slug).first() if family_slug else None
        MemberProfile.objects.create(user=user, family=family, phone=phone)
        return user


class AuditLogSerializer(serializers.ModelSerializer):
    actor_email = serializers.EmailField(source="actor.email", read_only=True)

    class Meta:
        model = AuditLog
        fields = ["id", "actor_email", "action", "target_model", "target_id", "metadata", "created_at"]
