from django.utils import timezone
from rest_framework import serializers
from .models import AttendanceRecord, AttendanceSession, ServiceType


class ServiceTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceType
        fields = ["id", "name", "default_day", "default_time", "description"]


class AttendanceSessionSerializer(serializers.ModelSerializer):
    service_type_name = serializers.CharField(source="service_type.name", read_only=True)
    total_present = serializers.SerializerMethodField()
    is_qr_expired = serializers.SerializerMethodField()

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
            "qr_expires_at",
            "is_qr_expired",
            "is_active",
            "total_present",
            "created_at",
        ]
        read_only_fields = ["qr_token", "created_at"]

    def get_is_qr_expired(self, obj):
        return obj.qr_expires_at <= timezone.now()

    def get_total_present(self, obj):
        return obj.records.count()


class AttendanceRecordSerializer(serializers.ModelSerializer):
    member_name = serializers.SerializerMethodField()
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
            "family",
            "family_name",
            "method",
            "checked_in_at",
        ]

    def get_member_name(self, obj):
        return obj.member.get_full_name() or obj.member.email