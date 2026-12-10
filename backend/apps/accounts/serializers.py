from rest_framework import serializers
from .models import AuditLog, User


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
    password = serializers.CharField(write_only=True, min_length=8)
    family_slug = serializers.CharField(write_only=True, required=False, allow_blank=True)
    phone = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = User
        fields = ["email", "username", "first_name", "last_name", "password", "family_slug", "phone"]

    def create(self, validated_data):
        family_slug = validated_data.pop("family_slug", "")
        phone = validated_data.pop("phone", "")
        password = validated_data.pop("password")
        user = User(**validated_data, role=User.Role.MEMBER, is_approved=True)
        user.set_password(password)
        user.save()
        from apps.members.models import MemberProfile
        from apps.families.models import Family

        family = Family.objects.filter(slug=family_slug).first() if family_slug else None
        MemberProfile.objects.create(user=user, family=family, phone=phone)
        return user


class AuditLogSerializer(serializers.ModelSerializer):
    actor_email = serializers.EmailField(source="actor.email", read_only=True)

    class Meta:
        model = AuditLog
        fields = ["id", "actor_email", "action", "target_model", "target_id", "metadata", "created_at"]
