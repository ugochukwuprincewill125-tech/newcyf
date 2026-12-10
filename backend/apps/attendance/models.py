import secrets
from django.conf import settings
from django.db import models


class ServiceType(models.Model):
    name = models.CharField(max_length=120, unique=True)
    default_day = models.CharField(max_length=32, blank=True)
    default_time = models.TimeField(null=True, blank=True)
    description = models.TextField(blank=True)

    def __str__(self) -> str:
        return self.name


class AttendanceSession(models.Model):
    title = models.CharField(max_length=180)
    service_type = models.ForeignKey(ServiceType, on_delete=models.PROTECT, related_name="sessions")
    event = models.ForeignKey("events.Event", on_delete=models.SET_NULL, null=True, blank=True, related_name="attendance_sessions")
    session_date = models.DateField(db_index=True)
    qr_token = models.CharField(max_length=128, unique=True, default=secrets.token_urlsafe)
    qr_expires_at = models.DateTimeField(db_index=True)
    is_active = models.BooleanField(default=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-session_date", "-created_at"]


class AttendanceRecord(models.Model):
    class Method(models.TextChoices):
        QR_SCAN = "qr_scan", "QR Scan"
        MANUAL = "manual", "Manual"

    session = models.ForeignKey(AttendanceSession, on_delete=models.CASCADE, related_name="records")
    member = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="attendance_records")
    family = models.ForeignKey("families.Family", on_delete=models.SET_NULL, null=True, blank=True)
    method = models.CharField(max_length=16, choices=Method.choices, default=Method.QR_SCAN)
    marked_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="marked_attendance")
    checked_in_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["session", "member"], name="unique_member_session_attendance")
        ]
        ordering = ["-checked_in_at"]
