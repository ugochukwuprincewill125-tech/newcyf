from rest_framework import serializers
from .models import CurrentChaplain, HistoricalLeadershipRecord


class CurrentChaplainSerializer(serializers.ModelSerializer):
    class Meta:
        model = CurrentChaplain
        fields = ["id", "full_name", "official_title", "introduction", "biography", "portrait", "tenure_start", "updated_at"]


class HistoricalLeadershipSerializer(serializers.ModelSerializer):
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
            "is_archived",
        ]
