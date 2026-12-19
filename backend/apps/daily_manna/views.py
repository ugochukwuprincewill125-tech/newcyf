from datetime import date
from rest_framework import permissions, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.accounts.permissions import IsContentEditor, IsApprovedMember, is_content_editor
from apps.common.validators import validate_image_upload
from apps.notifications.services import notify_newly_published
from .models import BibleReadingDay, BibleReadingPlan, DailyManna, MemberReadingProgress


class DailyMannaSerializer(serializers.ModelSerializer):
    class Meta:
        model = DailyManna
        fields = ["id", "devotional_date", "title", "scripture_reference", "scripture_text", "reflection", "prayer_points", "author", "image", "image_url", "is_published"]
        extra_kwargs = {"image": {"required": False, "allow_null": True}}

    image_url = serializers.SerializerMethodField()

    def validate_image(self, value):
        if value:
            validate_image_upload(value)
        return value

    def get_image_url(self, obj):
        if not obj.image:
            return ""
        try:
            url = obj.image.url
        except Exception:
            return ""
        request = self.context.get("request")
        return request.build_absolute_uri(url) if request and not str(url).startswith("http") else url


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
        return [permissions.AllowAny()] if self.action in ["list", "retrieve"] else [IsContentEditor()]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        is_admin = is_content_editor(user)
        if not is_admin:
            qs = qs.filter(is_published=True, devotional_date__lte=date.today())
        return qs

    def perform_create(self, serializer):
        manna = serializer.save()
        notify_newly_published(
            False, manna, 'announcement',
            f"New Daily Manna: {manna.title[:120]}",
            f"{manna.title} is ready for today's reading.",
            '/dashboard/spiritual',
        )

    def perform_update(self, serializer):
        was_published = serializer.instance.is_published
        manna = serializer.save()
        notify_newly_published(
            was_published, manna, 'announcement',
            f"New Daily Manna: {manna.title[:120]}",
            f"{manna.title} is ready for today's reading.",
            '/dashboard/spiritual',
        )


class BibleReadingPlanViewSet(viewsets.ModelViewSet):
    queryset = BibleReadingPlan.objects.prefetch_related("days").all()
    serializer_class = BibleReadingPlanSerializer

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [IsApprovedMember()]
        if self.action == "toggle_day":
            return [IsApprovedMember()]
        return [IsContentEditor()]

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


class BibleReadingDayViewSet(viewsets.ModelViewSet):
    queryset = BibleReadingDay.objects.all()
    serializer_class = BibleReadingDaySerializer

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [IsApprovedMember()]
        return [IsContentEditor()]

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        if self.request.user.is_authenticated:
            ctx["completed_ids"] = set(
                MemberReadingProgress.objects.filter(user=self.request.user).values_list("reading_day_id", flat=True)
            )
        return ctx
