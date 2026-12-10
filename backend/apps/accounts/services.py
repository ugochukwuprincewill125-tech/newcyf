import secrets
from django.utils import timezone
from datetime import timedelta
from .models import AuditLog, User


def log_audit_event(actor, action: str, target_model: str, target_id: str = "", metadata: dict | None = None, ip: str | None = None):
    AuditLog.objects.create(
        actor=actor if actor and actor.is_authenticated else None,
        action=action,
        target_model=target_model,
        target_id=str(target_id),
        metadata=metadata or {},
        ip_address=ip,
    )


def issue_email_verification_token(user: User) -> str:
    token = secrets.token_urlsafe(32)
    user.email_verification_token = token
    user.save(update_fields=["email_verification_token"])
    return token


def issue_password_reset_token(user: User) -> str:
    token = secrets.token_urlsafe(32)
    user.password_reset_token = token
    user.password_reset_expires_at = timezone.now() + timedelta(hours=2)
    user.save(update_fields=["password_reset_token", "password_reset_expires_at"])
    return token
