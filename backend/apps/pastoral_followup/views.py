from rest_framework import serializers, viewsets
from apps.accounts.permissions import IsPastoralAuthorized
from .models import PastoralActivityHistory, PastoralFollowUpRecord


class PastoralActivitySerializer(serializers.ModelSerializer):
    actor_name = serializers.SerializerMethodField()

    class Meta:
        model = PastoralActivityHistory
        fields = ["id", "actor_name", "note", "created_at"]

    def get_actor_name(self, obj):
        return obj.actor.get_full_name() or obj.actor.email if obj.actor else "System"


class PastoralFollowUpSerializer(serializers.ModelSerializer):
    member_name = serializers.SerializerMethodField()
    assigned_leader_name = serializers.SerializerMethodField()
    activities = PastoralActivitySerializer(many=True, read_only=True)

    class Meta:
        model = PastoralFollowUpRecord
        fields = [
            "id",
            "member",
            "member_name",
            "assigned_leader",
            "assigned_leader_name",
            "reason",
            "status",
            "private_notes",
            "follow_up_date",
            "activities",
            "updated_at",
        ]

    def get_member_name(self, obj):
        return obj.member.get_full_name() or obj.member.email

    def get_assigned_leader_name(self, obj):
        return obj.assigned_leader.get_full_name() or obj.assigned_leader.email if obj.assigned_leader else None


class PastoralFollowUpViewSet(viewsets.ModelViewSet):
    queryset = PastoralFollowUpRecord.objects.select_related("member", "assigned_leader").prefetch_related("activities").all()
    serializer_class = PastoralFollowUpSerializer
    permission_classes = [IsPastoralAuthorized]

    def perform_create(self, serializer):
        record = serializer.save()
        PastoralActivityHistory.objects.create(record=record, actor=self.request.user, note="Follow-up record opened.")
