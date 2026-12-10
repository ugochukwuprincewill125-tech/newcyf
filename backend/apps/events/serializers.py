from rest_framework import serializers
from .models import Event, EventRegistration


class EventSerializer(serializers.ModelSerializer):
    family_name = serializers.CharField(source="family.name", read_only=True)
    registration_count = serializers.IntegerField(source="registrations.count", read_only=True)

    class Meta:
        model = Event
        fields = [
            "id",
            "title",
            "slug",
            "category",
            "description",
            "banner",
            "venue",
            "start_at",
            "end_at",
            "family",
            "family_name",
            "is_featured",
            "registration_required",
            "registration_count",
        ]


class EventRegistrationSerializer(serializers.ModelSerializer):
    class Meta:
        model = EventRegistration
        fields = ["id", "event", "guest_name", "guest_email", "registered_at"]
        read_only_fields = ["id", "event", "registered_at"]
