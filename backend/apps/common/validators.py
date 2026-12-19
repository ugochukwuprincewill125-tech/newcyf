"""Upload validation helpers (type, size). No SVG/HTML."""
from django.core.exceptions import ValidationError

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB default
ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
ALLOWED_DOCUMENT_TYPES = {
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
}
ALLOWED_AUDIO_TYPES = {"audio/mpeg", "audio/mp3", "audio/wav", "audio/ogg", "audio/aac", "audio/mp4"}
ALLOWED_VIDEO_TYPES = {"video/mp4", "video/webm", "video/ogg", "video/quicktime"}


def validate_image_upload(upload):
    if not upload:
        return
    content_type = (getattr(upload, "content_type", "") or "").lower()
    if content_type == "image/svg+xml":
        raise ValidationError("SVG images are not allowed.")
    if "<html" in (getattr(upload, "name", "") or "").lower():
        raise ValidationError("Invalid file name.")
    if content_type not in ALLOWED_IMAGE_TYPES:
        raise ValidationError("Upload a valid image (JPEG, PNG, WebP, or GIF).")
    if upload.size and upload.size > MAX_UPLOAD_BYTES:
        raise ValidationError("Image must be 10 MB or smaller.")


def validate_document_upload(upload):
    if not upload:
        return
    content_type = (getattr(upload, "content_type", "") or "").lower()
    name = (getattr(upload, "name", "") or "").lower()
    if name.endswith(".svg") or name.endswith(".html") or name.endswith(".htm"):
        raise ValidationError("This file type is not allowed.")
    if content_type in ("image/svg+xml", "text/html"):
        raise ValidationError("This file type is not allowed.")
    if content_type not in ALLOWED_DOCUMENT_TYPES:
        raise ValidationError("Upload a PDF, Word document, or plain text file.")
    if upload.size and upload.size > 20 * 1024 * 1024:
        raise ValidationError("Document must be 20 MB or smaller.")


def validate_audio_upload(upload):
    if not upload:
        return
    content_type = (getattr(upload, "content_type", "") or "").lower()
    name = (getattr(upload, "name", "") or "").lower()
    if name.endswith(".svg") or name.endswith(".html") or name.endswith(".htm"):
        raise ValidationError("This file type is not allowed.")
    if content_type not in ALLOWED_AUDIO_TYPES:
        raise ValidationError("Upload a valid audio file (MP3, WAV, OGG, AAC, or M4A).")
    if upload.size and upload.size > 30 * 1024 * 1024:
        raise ValidationError("Audio must be 30 MB or smaller.")


def validate_video_upload(upload):
    if not upload:
        return
    content_type = (getattr(upload, "content_type", "") or "").lower()
    name = (getattr(upload, "name", "") or "").lower()
    if name.endswith(".svg") or name.endswith(".html") or name.endswith(".htm"):
        raise ValidationError("This file type is not allowed.")
    if content_type not in ALLOWED_VIDEO_TYPES:
        raise ValidationError("Upload a valid video file (MP4, WebM, OGG, or MOV).")
    if upload.size and upload.size > 100 * 1024 * 1024:
        raise ValidationError("Video must be 100 MB or smaller.")
