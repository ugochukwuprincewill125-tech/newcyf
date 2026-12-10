from django.db.models import Count
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.accounts.permissions import IsAdminRole, IsApprovedMember
from apps.announcements.models import Announcement
from apps.attendance.models import AttendanceRecord
from apps.events.models import Event
from apps.families.models import Family
from apps.games.models import GameResult
from apps.members.models import MemberProfile


class AdminOverviewView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        now = timezone.now()
        family_distribution = list(
            Family.objects.annotate(member_count=Count("members")).values("name", "slug", "color_hex", "member_count")
        )
        return Response(
            {
                "total_members": MemberProfile.objects.count(),
                "total_attendance_records": AttendanceRecord.objects.count(),
                "upcoming_events": Event.objects.filter(end_at__gte=now).count(),
                "total_announcements": Announcement.objects.count(),
                "total_game_plays": GameResult.objects.count(),
                "family_distribution": family_distribution,
            }
        )


class CelebrationsView(APIView):
    permission_classes = [IsApprovedMember]

    def get(self, request):
        month = int(request.query_params.get("month", timezone.localdate().month))
        birthdays = [
            {
                "member_name": p.user.get_full_name() or p.user.username,
                "family_name": p.family.name if p.family else None,
                "month": p.birthday.month,
                "day": p.birthday.day,
            }
            for p in MemberProfile.objects.select_related("user", "family").filter(show_birthday_publicly=True, birthday__month=month)
        ]
        anniversaries = [
            {
                "member_name": p.user.get_full_name() or p.user.username,
                "family_name": p.family.name if p.family else None,
                "month": p.wedding_anniversary.month,
                "day": p.wedding_anniversary.day,
            }
            for p in MemberProfile.objects.select_related("user", "family").filter(show_anniversary_publicly=True, wedding_anniversary__month=month)
        ]
        return Response({"birthdays": birthdays, "anniversaries": anniversaries})
