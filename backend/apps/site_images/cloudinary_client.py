import cloudinary
import cloudinary.uploader
from django.conf import settings

FOLDER = "cyf-site-images"


def is_configured() -> bool:
    return bool(
        settings.CLOUDINARY_CLOUD_NAME
        and settings.CLOUDINARY_API_KEY
        and settings.CLOUDINARY_API_SECRET
    )


def _configure():
    cloudinary.config(
        cloud_name=settings.CLOUDINARY_CLOUD_NAME,
        api_key=settings.CLOUDINARY_API_KEY,
        api_secret=settings.CLOUDINARY_API_SECRET,
        secure=True,
    )


def upload_image(file_obj, key: str) -> str:
    """Upload one image to Cloudinary and return its https URL."""
    _configure()
    result = cloudinary.uploader.upload(
        file_obj,
        folder=FOLDER,
        public_id=key,
        overwrite=True,
        invalidate=True,
        resource_type="image",
    )
    url = result.get("secure_url") or result.get("url")
    if not url:
        raise RuntimeError("Cloudinary did not return an image URL.")
    if "/image/upload/" in url and "/image/upload/f_auto" not in url:
        url = url.replace("/image/upload/", "/image/upload/f_auto,q_auto/", 1)
    return url


def delete_image(key: str) -> None:
    """Remove the stored asset, if it exists. Errors are ignored on purpose."""
    _configure()
    try:
        cloudinary.uploader.destroy(f"{FOLDER}/{key}", invalidate=True)
    except Exception:
        pass
