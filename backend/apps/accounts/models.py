from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    class Role(models.TextChoices):
        VISITOR = "visitor", "Visitor"
        MEMBER = "member", "Member"
        FAMILY_LEADER = "family_leader", "Family Leader"
        PASTORAL_LEADER = "pastoral_leader", "Pastoral Leader"
        CONTENT_MANAGER = "content_manager", "Content Manager"
        ADMIN = "admin", "Administrator"
        SUPER_ADMIN = "super_admin", "Super Administrator"

    email = models.EmailField(unique=True)
    role = models.CharField(max_length=32, choices=Role.choices, default=Role.MEMBER, db_index=True)
    is_email_verified = models.BooleanField(default=False)
    is_approved = models.BooleanField(default=True, db_index=True)
    email_verification_token = models.CharField(max_length=128, blank=True)
    password_reset_token = models.CharField(max_length=128, blank=True)
    password_reset_expires_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username"]

    class Meta:
        indexes = [models.Index(fields=["role", "is_approved"])]

    def __str__(self) -> str:
        return f"{self.email} ({self.role})"


class AuditLog(models.Model):
    actor = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name="audit_logs")
    action = models.CharField(max_length=120, db_index=True)
    target_model = models.CharField(max_length=80)
    target_id = models.CharField(max_length=64, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
