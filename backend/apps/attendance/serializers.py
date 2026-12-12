from django.utils import timezone
from rest_framework import serializers
from apps.accounts.permissions import LEADER_ROLES
from .models import AttendanceRecord, AttendanceSession, ServiceType


def _is_leader(user) -> bool:
    return bool(
        user
        and user.is_authenticated
        and (
            getattr(user, 'role', None) in LEADER_ROLES
            or getattr(user, 'is_staff', False)
            or getattr(user, 'is_superuser', False)
        )
    )


class ServiceTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceType
        fields = ["id", "name", "default_day", "default_time", "description"]


class AttendanceSessionSerializer(serializers.ModelSerializer):
    service_type_name = serializers.CharField(source="service_type.name", read_only=True)
    total_present = serializers.SerializerMethodField()
    is_qr_expired = serializers.SerializerMethodField()
    is_open = serializers.BooleanField(read_only=True)
    status = serializers.CharField(read_only=True)
    expires_in_minutes = serializers.IntegerField(
        write_only=True, required=False, min_value=5, max_value=720, default=60
    )

    class Meta:
        model = AttendanceSession
        fields = [
            "id",
            "title",
            "service_type",
            "service_type_name",
            "event",
            "session_date",
            "qr_token",
            "check_in_code",
            "qr_expires_at",
            "expires_in_minutes",
            "is_qr_expired",
            "is_open",
            "status",
            "is_active",
            "total_present",
            "created_at",
        ]
        read_only_fields = [
            "qr_token",
            "check_in_code",
            "qr_expires_at",
            "is_qr_expired",
            "is_open",
            "status",
            "total_present",
            "created_at",
            "is_active",
        ]

    def create(self, validated_data):
        validated_data.pop("expires_in_minutes", None)
        return super().create(validated_data)

    def get_is_qr_expired(self, obj):
        return obj.qr_expires_at <= timezone.now()

    def get_total_present(self, obj):
        annotated = getattr(obj, "_total_present", None)
        return annotated if annotated is not None else obj.records.count()

    def to_representation(self, instance):
        data = super().to_representation(instance)
        request = self.context.get("request")
        if not _is_leader(getattr(request, "user", None)):
            # Members must not see the secret used to mark attendance.
            data.pop("qr_token", None)
            data.pop("check_in_code", None)
        return data


class AttendanceRecordSerializer(serializers.ModelSerializer):
    member_name = serializers.SerializerMethodField()
    member_email = serializers.CharField(source="member.email", read_only=True)
    session_title = serializers.CharField(source="session.title", read_only=True)
    session_date = serializers.DateField(source="session.session_date", read_only=True)
    family_name = serializers.CharField(source="family.name", read_only=True)

    class Meta:
        model = AttendanceRecord
        fields = [
            "id",
            "session",
            "session_title",
            "session_date",
            "member",
            "member_name",
            "member_email",
            "family",
            "family_name",
            "method",
            "checked_in_at",
        ]

    def get_member_name(self, obj):
        return obj.member.get_full_name() or obj.member.email
