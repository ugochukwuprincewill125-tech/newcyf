from django.utils import timezone
from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAdminRole
from apps.common.public_cache import get_or_build, invalidate_public_cache, public_etag_response

from . import cloudinary_client
from .models import SiteImage
from .registry import IMAGE_SLOTS, SLOTS_BY_KEY

MAX_IMAGE_BYTES = 10 * 1024 * 1024


def _serialize(slot: dict, record: SiteImage | None) -> dict:
    return {
        "key": slot["key"],
        "label": slot["label"],
        "group": slot["group"],
        "description": slot["description"],
        "default_url": slot["default_url"],
        "image_url": record.image_url if record else "",
        "updated_at": record.updated_at.isoformat() if record else None,
    }


def _all_slots() -> list[dict]:
    records = {row.key: row for row in SiteImage.objects.all()}
    return [_serialize(slot, records.get(slot["key"])) for slot in IMAGE_SLOTS]


def get_cached_site_images() -> tuple[list[dict], str]:
    return get_or_build("site_images", _all_slots)


class SiteImageListView(APIView):
    """Public list of every image slot, with the current custom image if any."""

    permission_classes = [AllowAny]

    def get(self, request):
        data, etag = get_cached_site_images()
        return public_etag_response(request, data, etag)


class SiteImageSlotView(APIView):
    """Upload or reset the image for one slot. Admin only."""

    permission_classes = [IsAdminRole]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request, key: str):
        slot = SLOTS_BY_KEY.get(key)
        if not slot:
            return Response({"detail": "Unknown image slot."}, status=status.HTTP_404_NOT_FOUND)
        if not cloudinary_client.is_configured():
            return Response(
                {"detail": "Image storage is not configured on the server."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        upload = request.FILES.get("image")
        if not upload:
            return Response(
                {"detail": "Choose an image file to upload."}, status=status.HTTP_400_BAD_REQUEST
            )
        if upload.size > MAX_IMAGE_BYTES:
            return Response(
                {"detail": "That image is larger than 10 MB."}, status=status.HTTP_400_BAD_REQUEST
            )
        content_type = (upload.content_type or "").lower()
        if not content_type.startswith("image/"):
            return Response(
                {"detail": "Only image files are allowed."}, status=status.HTTP_400_BAD_REQUEST
            )

        try:
            url = cloudinary_client.upload_image(upload, key)
        except Exception:
            return Response(
                {"detail": "The image could not be uploaded. Please try again."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        record, _ = SiteImage.objects.update_or_create(
            key=key,
            defaults={"image_url": url, "updated_by": request.user, "updated_at": timezone.now()},
        )
        invalidate_public_cache()
        response = Response(_serialize(slot, record))
        response["Cache-Control"] = "no-store"
        return response

    def delete(self, request, key: str):
        if key not in SLOTS_BY_KEY:
            return Response({"detail": "Unknown image slot."}, status=status.HTTP_404_NOT_FOUND)

        SiteImage.objects.filter(key=key).delete()
        if cloudinary_client.is_configured():
            cloudinary_client.delete_image(key)
        invalidate_public_cache()
        response = Response(_serialize(SLOTS_BY_KEY[key], None))
        response["Cache-Control"] = "no-store"
        return response
