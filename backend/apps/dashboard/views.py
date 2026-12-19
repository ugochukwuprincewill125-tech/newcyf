from django.db.models import Count, Sum, Q
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.accounts.permissions import IsAdminRole, IsApprovedMember
from apps.announcements.models import Announcement
from apps.contact_messages.models import ContactMessage
from apps.attendance.models import AttendanceRecord, AttendanceSession
from apps.events.models import Event
from apps.families.models import Family
from apps.games.models import GameResult
from apps.members.models import MemberProfile
from apps.testimonies.models import Testimony
from apps.pastoral_followup.models import PastoralFollowUpRecord
from apps.prayer_requests.models import PrayerRequest


class AdminOverviewView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        now = timezone.now()
        family_distribution = []
        for f in Family.objects.annotate(member_count=Count('members', distinct=True)).all():
            attendance_count = AttendanceRecord.objects.filter(family=f).count()
            family_distribution.append({
                'name': f.name,
                'slug': f.slug,
                'color_hex': f.color_hex,
                'member_count': f.member_count,
                'attendance_count': attendance_count,
            })
        trend = []
        for s in AttendanceSession.objects.annotate(attendees=Count('records')).order_by('-session_date', '-id')[:8]:
            trend.append({'title': s.title, 'session_date': str(s.session_date), 'attendees': s.attendees})
        trend.reverse()
        return Response({
            'total_members': MemberProfile.objects.count(),
            'total_attendance_records': AttendanceRecord.objects.count(),
            'upcoming_events': Event.objects.filter(end_at__gte=now).count(),
            'total_announcements': Announcement.objects.count(),
            'total_game_plays': GameResult.objects.count(),
            'pending_testimonies': Testimony.objects.filter(moderation_status='pending').count(),
            'pending_prayers': PrayerRequest.objects.filter(status=PrayerRequest.Status.SUBMITTED).count(),
            'total_prayers': PrayerRequest.objects.count(),
            'open_followups': PastoralFollowUpRecord.objects.filter(status__in=['open', 'in_progress']).count(),
            'family_distribution': family_distribution,
            'attendance_trend': trend,
        })


class AdminAttentionView(APIView):
    """Small counter of items that need an admin look. Used by the sidebar badges."""
    permission_classes = [IsAdminRole]

    def get(self, request):
        return Response({
            'pending_testimonies': Testimony.objects.filter(
                moderation_status='pending', admin_seen=False
            ).count(),
            'pending_prayers': PrayerRequest.objects.filter(has_updates=True).count(),
            'unread_contact_messages': ContactMessage.objects.filter(is_read=False, is_archived=False, is_deleted=False).count(),
        })


class MemberDashboardView(APIView):
    permission_classes = [IsApprovedMember]

    def get(self, request):
        profile, _ = MemberProfile.objects.select_related('family').get_or_create(user=request.user)
        family = profile.family
        recent_attendance = []
        for r in AttendanceRecord.objects.filter(member=request.user).select_related('session').order_by('-checked_in_at')[:10]:
            recent_attendance.append({
                'checked_in_at': r.checked_in_at.isoformat() if r.checked_in_at else '',
                'method': r.method,
                'session_title': r.session.title,
                'session_date': str(r.session.session_date),
            })
        recent_games = []
        for g in GameResult.objects.filter(user=request.user).order_by('-created_at')[:10]:
            recent_games.append({
                'id': g.id,
                'game_title': f'{g.game_type.replace("_", " ").title()} #{g.game_id}',
                'calculated_score': g.calculated_score,
                'created_at': g.created_at.isoformat() if g.created_at else '',
            })
        # reading progress
        try:
            from apps.daily_manna.models import BibleReadingPlan, MemberReadingProgress
            total = 0
            completed = 0
            for plan in BibleReadingPlan.objects.filter(is_active=True).prefetch_related('days'):
                day_ids = list(plan.days.values_list('id', flat=True))
                total += len(day_ids)
                completed += MemberReadingProgress.objects.filter(user=request.user, reading_day_id__in=day_ids).count()
        except Exception:
            total, completed = 0, 0
        unread = 0
        try:
            from apps.notifications.models import Notification
            unread = Notification.objects.filter(recipient=request.user, is_read=False).count()
        except Exception:
            unread = 0
        return Response({
            'profile': {
                'family_name': family.name if family else None,
                'family_slug': family.slug if family else None,
                'family_color': family.color_hex if family else None,
                'family_motto': family.motto if family else None,
                'points': profile.points,
                'membership_status': profile.membership_status,
            },
            'attendance_count': AttendanceRecord.objects.filter(member=request.user).count(),
            'recent_attendance': recent_attendance,
            'reading_progress': {'completed': completed, 'total': total},
            'recent_games': recent_games,
            'unread_notifications': unread,
        })


class CelebrationsView(APIView):
    permission_classes = [IsApprovedMember]

    def get(self, request):
        month = int(request.query_params.get('month', timezone.localdate().month))
        import calendar
        month_name = calendar.month_name[month]
        items = []
        for p in MemberProfile.objects.select_related('user', 'family').filter(show_birthday_publicly=True, birthday__month=month):
            items.append({
                'id': f'b-{p.user_id}',
                'member_name': p.user.get_full_name() or p.user.username,
                'family_name': p.family.name if p.family else None,
                'type': 'Birthday',
                'date_label': f'{month_name} {p.birthday.day}',
                'month': p.birthday.month,
                'day': p.birthday.day,
            })
        for p in MemberProfile.objects.select_related('user', 'family').filter(show_anniversary_publicly=True, wedding_anniversary__month=month):
            items.append({
                'id': f'a-{p.user_id}',
                'member_name': p.user.get_full_name() or p.user.username,
                'family_name': p.family.name if p.family else None,
                'type': 'Wedding Anniversary',
                'date_label': f'{month_name} {p.wedding_anniversary.day}',
                'month': p.wedding_anniversary.month,
                'day': p.wedding_anniversary.day,
            })
        items.sort(key=lambda x: (x['day'], x['member_name']))
        return Response({'month': month, 'items': items, 'birthdays': [i for i in items if i['type']=='Birthday'], 'anniversaries': [i for i in items if i['type']!='Birthday']})