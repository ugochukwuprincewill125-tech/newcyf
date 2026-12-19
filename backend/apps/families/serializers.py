from rest_framework import serializers
from django.core.exceptions import ValidationError as DjangoValidationError
from apps.common.validators import validate_image_upload
from .models import Family


class FamilySerializer(serializers.ModelSerializer):
    leader_name = serializers.SerializerMethodField()
    member_count = serializers.IntegerField(read_only=True)
    total_points = serializers.IntegerField(read_only=True)

    class Meta:
        model = Family
        fields = [
            "id",
            "name",
            "slug",
            "color_name",
            "color_hex",
            "description",
            "motto",
            "months",
            "banner_image",
            "leader",
            "leader_name",
            "member_count",
            "total_points",
        ]

    def get_leader_name(self, obj):
        return obj.leader.get_full_name() or obj.leader.username if obj.leader else None

    def validate_banner_image(self, value):
        try:
            validate_image_upload(value)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.messages)
        return value
