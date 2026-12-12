import logging
import secrets
from datetime import timedelta

from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone

from .models import AuditLog, User

logger = logging.getLogger(__name__)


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


def send_password_reset_email(user: User, reset_url: str) -> bool:
    """Send the reset link. Returns False when delivery fails; never raises."""
    subject = "Reset your CYF AVMCC password"
    message = (
        f"Hello {user.first_name or user.username},\n\n"
        "We received a request to reset your CYF AVMCC password.\n"
        "Open this link to choose a new password. The link expires in 2 hours:\n\n"
        f"{reset_url}\n\n"
        "If you did not request this, ignore this email. Your password will not change.\n\n"
        "CYF AVMCC"
    )
    from_email = getattr(settings, "DEFAULT_FROM_EMAIL", "no-reply@cyfavmcc.org")
    try:
        send_mail(subject, message, from_email, [user.email], fail_silently=False)
        logger.info("Password reset email sent to %s", user.email)
        return True
    except Exception:
        logger.exception("Could not send password reset email to %s", user.email)
        return False
