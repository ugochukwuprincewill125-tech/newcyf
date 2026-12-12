import re

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$")
PHONE_RE = re.compile(r"^0(70|71|80|81|90|91)\d{8}$")


def normalize_email(value: str) -> str:
    return str(value or "").strip().lower()


def is_valid_email(value: str) -> bool:
    email = normalize_email(value)
    return bool(email) and len(email) <= 254 and bool(EMAIL_RE.match(email))


def normalize_nigerian_phone(value: str) -> str:
    """Return an 11-digit local Nigerian number, or '' when the input is empty.

    Accepts 08031234567, +2348031234567 and 8031234567. All other characters
    are removed before the length check.
    """
    raw = str(value or "").strip()
    if not raw:
        return ""
    digits = re.sub(r"[^0-9+]", "", raw)
    if digits.startswith("+"):
        digits = digits[1:]
    if len(digits) == 13 and digits.startswith("234"):
        digits = "0" + digits[3:]
    elif len(digits) == 10 and digits[0] in "789":
        digits = "0" + digits
    return digits


def validate_nigerian_phone(value: str) -> str:
    """Validate an optional Nigerian mobile number and return its 11-digit form."""
    digits = normalize_nigerian_phone(value)
    if not digits:
        return ""
    if len(digits) > 11:
        raise ValidationError("Phone number must not be more than 11 digits.")
    if not PHONE_RE.match(digits):
        raise ValidationError("Enter a valid 11-digit Nigerian phone number, for example 08031234567.")
    return digits


def validate_strong_password(password: str, user=None) -> None:
    if len(password or "") < 8:
        raise ValidationError("Password must be at least 8 characters.")
    if len(password) > 128:
        raise ValidationError("Password must not be more than 128 characters.")
    if not re.search(r"[A-Za-z]", password) or not re.search(r"[0-9]", password):
        raise ValidationError("Password must include at least one letter and one number.")
    validate_password(password, user)


def build_frontend_url(request, path: str) -> str:
    """Build a frontend link using the request Origin, then FRONTEND_URL."""
    from django.conf import settings

    origin = ""
    if request is not None:
        origin = str(request.headers.get("Origin") or "").strip()
    if not origin:
        origin = str(getattr(settings, "FRONTEND_URL", "") or "").strip()
    if not origin:
        origin = "http://localhost:3000"
    return f"{origin.rstrip('/')}{path}"
