from rest_framework import serializers
from apps.common.validators import validate_image_upload
from .models import Event, EventRegistration


class EventSerializer(serializers.ModelSerializer):
    family_name = serializers.CharField(source="family.name", read_only=True)
    registration_count = serializers.SerializerMethodField()
    banner_url = serializers.SerializerMethodField()

    def get_registration_count(self, obj):
        annotated = getattr(obj, "registration_count", None)
        if annotated is not None:
            return annotated
        return obj.registrations.count()

    class Meta:
        model = Event
        fields = [
            "id",
            "title",
            "slug",
            "category",
            "description",
            "banner",
            "banner_url",
            "venue",
            "start_at",
            "end_at",
            "family",
            "family_name",
            "is_featured",
            "is_published",
            "registration_required",
            "registration_count",
        ]
        extra_kwargs = {"banner": {"required": False, "allow_null": True}}

    def get_banner_url(self, obj):
        if not obj.banner:
            return ""
        try:
            url = obj.banner.url
        except Exception:
            return ""
        request = self.context.get("request")
        if str(url).startswith("http"):
            return url
        return request.build_absolute_uri(url) if request else url

    def validate_banner(self, value):
        validate_image_upload(value)
        return value


class EventRegistrationSerializer(serializers.ModelSerializer):
    class Meta:
        model = EventRegistration
        fields = ["id", "event", "guest_name", "guest_email", "registered_at"]
        read_only_fields = ["id", "event", "registered_at"]
