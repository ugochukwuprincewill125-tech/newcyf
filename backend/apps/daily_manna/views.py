from rest_framework import permissions, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.accounts.permissions import IsAdminRole, IsApprovedMember
from .models import BibleReadingDay, BibleReadingPlan, DailyManna, MemberReadingProgress


class DailyMannaSerializer(serializers.ModelSerializer):
    class Meta:
        model = DailyManna
        fields = ["id", "devotional_date", "title", "scripture_reference", "scripture_text", "reflection", "prayer_points", "author"]


class BibleReadingDaySerializer(serializers.ModelSerializer):
    is_completed = serializers.SerializerMethodField()

    class Meta:
        model = BibleReadingDay
        fields = ["id", "day_number", "passage", "focus_note", "is_completed"]

    def get_is_completed(self, obj):
        completed_ids = self.context.get("completed_ids", set())
        return obj.id in completed_ids


class BibleReadingPlanSerializer(serializers.ModelSerializer):
    days = serializers.SerializerMethodField()

    class Meta:
        model = BibleReadingPlan
        fields = ["id", "title", "description", "total_days", "is_active", "days"]

    def get_days(self, obj):
        return BibleReadingDaySerializer(obj.days.all(), many=True, context=self.context).data


class DailyMannaViewSet(viewsets.ModelViewSet):
    queryset = DailyManna.objects.all()
    serializer_class = DailyMannaSerializer

    def get_permissions(self):
        return [permissions.AllowAny()] if self.action in ["list", "retrieve"] else [IsAdminRole()]


class BibleReadingPlanViewSet(viewsets.ModelViewSet):
    queryset = BibleReadingPlan.objects.prefetch_related("days").all()
    serializer_class = BibleReadingPlanSerializer

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [IsApprovedMember()]
        if self.action == "toggle_day":
            return [IsApprovedMember()]
        return [IsAdminRole()]

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        if self.request.user.is_authenticated:
            ctx["completed_ids"] = set(
                MemberReadingProgress.objects.filter(user=self.request.user).values_list("reading_day_id", flat=True)
            )
        return ctx

    @action(detail=False, methods=["post"])
    def toggle_day(self, request):
        day_id = request.data.get("reading_day_id")
        day = BibleReadingDay.objects.filter(id=day_id).first()
        if not day:
            return Response({"detail": "Reading day not found."}, status=status.HTTP_404_NOT_FOUND)
        existing = MemberReadingProgress.objects.filter(user=request.user, reading_day=day).first()
        if existing:
            existing.delete()
            return Response({"completed": False})
        MemberReadingProgress.objects.create(user=request.user, reading_day=day)
        return Response({"completed": True})
