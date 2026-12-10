import secrets
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.accounts.permissions import IsApprovedMember, IsLeaderOrAdmin
from apps.accounts.services import log_audit_event
from .models import AttendanceRecord, AttendanceSession, ServiceType
from .serializers import AttendanceRecordSerializer, AttendanceSessionSerializer, ServiceTypeSerializer


class ServiceTypeViewSet(viewsets.ModelViewSet):
    queryset = ServiceType.objects.all()
    serializer_class = ServiceTypeSerializer
    pagination_class = None

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [IsApprovedMember()]
        return [IsLeaderOrAdmin()]


class AttendanceSessionViewSet(viewsets.ModelViewSet):
    queryset = AttendanceSession.objects.select_related('service_type').all()
    serializer_class = AttendanceSessionSerializer
    pagination_class = None

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'check_in', 'checkin', 'my_history']:
            return [IsApprovedMember()]
        return [IsLeaderOrAdmin()]

    def perform_create(self, serializer):
        minutes = int(self.request.data.get('expires_in_minutes', 45))
        serializer.save(
            created_by=self.request.user,
            qr_expires_at=timezone.now() + timezone.timedelta(minutes=max(5, min(minutes, 720))),
        )

    @action(detail=True, methods=['post'], url_path='regenerate-qr')
    def regenerate_qr(self, request, pk=None):
        session = self.get_object()
        minutes = int(request.data.get('expires_in_minutes', 45))
        session.qr_token = secrets.token_urlsafe(24)
        session.qr_expires_at = timezone.now() + timezone.timedelta(minutes=max(5, min(minutes, 720)))
        session.is_active = True
        session.save(update_fields=['qr_token', 'qr_expires_at', 'is_active'])
        return Response(AttendanceSessionSerializer(session).data)

    @action(detail=False, methods=['post'], url_path='check-in')
    def check_in(self, request):
        qr_token = request.data.get('qr_token', '').strip()
        session = AttendanceSession.objects.filter(qr_token=qr_token, is_active=True).first()
        if not session:
            return Response({'detail': 'Invalid or inactive attendance QR code.'}, status=status.HTTP_400_BAD_REQUEST)
        if session.qr_expires_at <= timezone.now():
            return Response({'detail': 'This attendance QR code has expired.'}, status=status.HTTP_400_BAD_REQUEST)
        if AttendanceRecord.objects.filter(session=session, member=request.user).exists():
            return Response({'detail': 'Attendance already recorded for this service.'}, status=status.HTTP_409_CONFLICT)
        family = getattr(getattr(request.user, 'profile', None), 'family', None)
        record = AttendanceRecord.objects.create(
            session=session,
            member=request.user,
            family=family,
            method=AttendanceRecord.Method.QR_SCAN,
        )
        return Response({'detail': 'Attendance recorded successfully.', 'record': AttendanceRecordSerializer(record).data}, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['post'], url_path='check_in')
    def checkin(self, request):
        return self.check_in(request)

    @action(detail=True, methods=['post'], url_path='manual-mark')
    def manual_mark(self, request, pk=None):
        session = self.get_object()
        member_id = request.data.get('member_id')
        if not member_id:
            return Response({'detail': 'member_id is required.'}, status=status.HTTP_400_BAD_REQUEST)
        if AttendanceRecord.objects.filter(session=session, member_id=member_id).exists():
            return Response({'detail': 'Member already marked present.'}, status=status.HTTP_409_CONFLICT)
        from apps.members.models import MemberProfile
        profile = MemberProfile.objects.filter(user_id=member_id).select_related('family').first()
        record = AttendanceRecord.objects.create(
            session=session,
            member_id=member_id,
            family=profile.family if profile else None,
            method=AttendanceRecord.Method.MANUAL,
            marked_by=request.user,
        )
        log_audit_event(request.user, 'attendance.manual_mark', 'AttendanceRecord', record.id)
        return Response(AttendanceRecordSerializer(record).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'], url_path='my-history')
    def my_history(self, request):
        records = AttendanceRecord.objects.filter(member=request.user).select_related('session', 'family').order_by('-checked_in_at')
        return Response(AttendanceRecordSerializer(records, many=True).data)

    @action(detail=True, methods=['get'])
    def records(self, request, pk=None):
        session = self.get_object()
        rows = session.records.select_related('member', 'family').order_by('-checked_in_at')
        return Response(AttendanceRecordSerializer(rows, many=True).data)

    @action(detail=True, methods=['get'], url_path='export_csv')
    def export_csv(self, request, pk=None):
        session = self.get_object()
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = f'attachment; filename="attendance-{session.id}.csv"'
        import csv
        writer = csv.writer(response)
        writer.writerow(['Member', 'Family', 'Method', 'Checked In At'])
        for r in session.records.select_related('member', 'family'):
            writer.writerow([r.member.get_full_name() or r.member.email, r.family.name if r.family else '', r.method, r.checked_in_at.isoformat()])
        return response