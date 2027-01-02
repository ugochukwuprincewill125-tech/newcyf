"""Django storage backend that keeps uploaded media on Cloudinary.

Render's local disk is temporary, so files written there disappear after a
restart or spin-down. Cloudinary is already used by the admin Images tab, so
this backend stores every other admin upload there as well.

The database keeps a short token (``cld|<resource_type>|<public_id>``) instead
of a long URL, so existing model fields keep their original length and need no
migration. Old local names are still resolved to ``/media/...`` URLs.
"""

import io
import os
import re
import uuid
import urllib.request

import cloudinary
import cloudinary.uploader
from django.conf import settings
from django.core.files.storage import Storage

TOKEN_PREFIX = "cld|"
FOLDER = "cyf-media"

IMAGE_EXTENSIONS = {
    ".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp", ".svg", ".avif", ".tif", ".tiff",
}
VIDEO_EXTENSIONS = {
    ".mp4", ".webm", ".mov", ".m4v", ".ogv",
    ".mp3", ".wav", ".ogg", ".aac", ".m4a", ".flac",
}


def _configure():
    cloudinary.config(
        cloud_name=settings.CLOUDINARY_CLOUD_NAME,
        api_key=settings.CLOUDINARY_API_KEY,
        api_secret=settings.CLOUDINARY_API_SECRET,
        secure=True,
    )


def _resource_type(name: str) -> str:
    extension = os.path.splitext(name)[1].lower()
    if extension in IMAGE_EXTENSIONS:
        return "image"
    if extension in VIDEO_EXTENSIONS:
        return "video"
    return "raw"


def _safe_base(name: str) -> str:
    base = os.path.splitext(os.path.basename(name or ""))[0]
    base = re.sub(r"[^A-Za-z0-9_-]+", "-", base).strip("-")
    return base[:40] or "file"


class CloudinaryMediaStorage(Storage):
    """Store uploaded files on Cloudinary and return a stable https URL."""

    def _token(self, resource_type: str, public_id: str) -> str:
        return f"{TOKEN_PREFIX}{resource_type}|{public_id}"

    @staticmethod
    def _parse(name: str):
        if not name or not name.startswith(TOKEN_PREFIX):
            return None
        resource_type, _, public_id = name[len(TOKEN_PREFIX):].partition("|")
        if not resource_type or not public_id:
            return None
        return resource_type, public_id

    def _cloudinary_url(self, resource_type: str, public_id: str, *, optimize: bool = True) -> str:
        cloud_name = settings.CLOUDINARY_CLOUD_NAME
        if optimize and resource_type == "image":
            return f"https://res.cloudinary.com/{cloud_name}/image/upload/f_auto,q_auto/{public_id}"
        return f"https://res.cloudinary.com/{cloud_name}/{resource_type}/upload/{public_id}"

    def save(self, name, content, max_length=None):
        _configure()
        if hasattr(content, "seek"):
            try:
                content.seek(0)
            except Exception:
                pass
        data = content.read()
        if isinstance(data, str):
            data = data.encode()
        original_name = getattr(content, "name", "") or name or "upload"
        extension = os.path.splitext(original_name)[1].lower()
        if len(extension) > 10:
            extension = ""
        resource_type = _resource_type(original_name)

        public_id = f"{FOLDER}/{_safe_base(original_name)}-{uuid.uuid4().hex}"
        if resource_type == "raw" and extension:
            public_id += extension

        result = cloudinary.uploader.upload(
            io.BytesIO(data),
            public_id=public_id,
            resource_type=resource_type,
            overwrite=True,
            invalidate=True,
        )
        stored_public_id = result.get("public_id") or public_id
        return self._token(resource_type, stored_public_id)

    def url(self, name):
        parsed = self._parse(name)
        if parsed:
            resource_type, public_id = parsed
            return self._cloudinary_url(resource_type, public_id)
        # Legacy local file name written before Cloudinary storage was enabled.
        media_url = (settings.MEDIA_URL or "/media/").rstrip("/")
        return f"{media_url}/{str(name).lstrip('/')}"

    def delete(self, name):
        parsed = self._parse(name)
        if not parsed:
            return
        _configure()
        resource_type, public_id = parsed
        try:
            cloudinary.uploader.destroy(public_id, resource_type=resource_type, invalidate=True)
        except Exception:
            pass

    def exists(self, name):
        if self._parse(name):
            return True
        return os.path.isfile(os.path.join(settings.MEDIA_ROOT, str(name)))

    def open(self, name, mode="rb"):
        parsed = self._parse(name)
        if not parsed:
            raise FileNotFoundError(name)
        resource_type, public_id = parsed
        with urllib.request.urlopen(self._cloudinary_url(resource_type, public_id, optimize=False)) as response:
            return io.BytesIO(response.read())

    def size(self, name):
        parsed = self._parse(name)
        if not parsed:
            return os.path.getsize(os.path.join(settings.MEDIA_ROOT, str(name)))
        return 0
