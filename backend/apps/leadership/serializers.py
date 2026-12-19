from rest_framework import serializers
from apps.common.validators import validate_image_upload
from .models import CurrentChaplain, HistoricalLeadershipRecord


class PortraitUrlMixin:
    """Return an absolute `portrait_url` for frontend `<img>` tags."""

    def get_portrait_url(self, obj):
        if not obj.portrait:
            return ""
        try:
            url = obj.portrait.url
        except Exception:
            return ""
        request = self.context.get("request")
        return request.build_absolute_uri(url) if request else url


class CurrentChaplainSerializer(PortraitUrlMixin, serializers.ModelSerializer):
    portrait_url = serializers.SerializerMethodField()

    def validate_portrait(self, value):
        if value:
            validate_image_upload(value)
        return value

    class Meta:
        model = CurrentChaplain
        fields = ["id", "full_name", "official_title", "introduction", "biography", "portrait", "portrait_url", "tenure_start", "updated_at"]


class HistoricalLeadershipSerializer(PortraitUrlMixin, serializers.ModelSerializer):
    portrait_url = serializers.SerializerMethodField()

    def validate_portrait(self, value):
        if value:
            validate_image_upload(value)
        return value

    def validate(self, attrs):
        start = attrs.get('tenure_start_year', getattr(self.instance, 'tenure_start_year', None))
        end = attrs.get('tenure_end_year', getattr(self.instance, 'tenure_end_year', None))
        if start and end and end < start:
            raise serializers.ValidationError({'tenure_end_year': 'End year cannot be before the start year.'})
        return attrs

    class Meta:
        model = HistoricalLeadershipRecord
        fields = [
            "id",
            "full_name",
            "office_role",
            "office_title",
            "years_of_service",
            "tenure_start_year",
            "tenure_end_year",
            "description",
            "portrait",
            "portrait_url",
            "is_archived",
            "is_current",
            "display_order",
        ]
