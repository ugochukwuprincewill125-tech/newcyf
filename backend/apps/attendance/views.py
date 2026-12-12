import csv
import re
import secrets
from datetime import timedelta
from urllib.parse import parse_qs, urlparse

from django.db import IntegrityError, transaction
from django.db.models import Count
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.permissions import LEADER_ROLES, IsApprovedMember, IsLeaderOrAdmin
from apps.accounts.services import log_audit_event
from .models import AttendanceRecord, AttendanceSession, ServiceType
from .serializers import AttendanceRecordSerializer, AttendanceSessionSerializer, ServiceTypeSerializer


def _is_leader(user) -> bool:
    return bool(
        user
        and user.is_authenticated
        and (
            getattr(user, "role", None) in LEADER_ROLES
            or getattr(user, "is_staff", False)
            or getattr(user, "is_superuser", False)
        )
    )


def _minutes_from(data, default: int = 60) -> int:
    """Return a safe duration between 5 and 720 minutes."""
    try:
        minutes = int(data.get("expires_in_minutes", default))
    except (TypeError, ValueError):
        return default
    return max(5, min(minutes, 720))


def _normalise_code(raw: str) -> str:
    """Accept a 6-character code, a CYF-prefixed QR payload, or a full URL."""
    value = (raw or "").strip()
    if value.lower().startswith(("http://", "https://")):
        parsed = urlparse(value)
        query = parse_qs(parsed.query)
        value = (query.get("code") or query.get("c") or [""])[0] or parsed.path.rsplit("/", 1)[-1]
    value = value.strip().upper()
    for prefix in ("CYF-", "CYF:"):
        if value.startswith(prefix):
            value = value[len(prefix):]
            break
    return re.sub(r"[^A-Z0-9]", "", value)


class ServiceTypeViewSet(viewsets.ModelViewSet):
    queryset = ServiceType.objects.all()
    serializer_class = ServiceTypeSerializer
    pagination_class = None

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [IsApprovedMember()]
        return [IsLeaderOrAdmin()]


class AttendanceSessionViewSet(viewsets.ModelViewSet):
    queryset = AttendanceSession.objects.select_related("service_type").all()
    serializer_class = AttendanceSessionSerializer
    pagination_class = None

    def get_queryset(self):
        qs = (
            AttendanceSession.objects.select_related("service_type")
            .annotate(_total_present=Count("records"))
        )
        # Members only see services that are open for check-in right now.
        if self.request.user.is_authenticated and not _is_leader(self.request.user):
            qs = qs.filter(is_active=True, qr_expires_at__gt=timezone.now())
        return qs

    def get_permissions(self):
        if self.action in ["list", "retrieve", "check_in", "checkin", "my_history"]:
            return [IsApprovedMember()]
        return [IsLeaderOrAdmin()]

    def perform_create(self, serializer):
        minutes = _minutes_from(self.request.data)
        session = serializer.save(
            created_by=self.request.user,
            qr_expires_at=timezone.now() + timedelta(minutes=minutes),
        )
        log_audit_event(self.request.user, "attendance.session_create", "AttendanceSession", session.id)

    @action(detail=True, methods=["post"], url_path="regenerate-qr")
    def regenerate_qr(self, request, pk=None):
        session = self.get_object()
        minutes = _minutes_from(request.data)
        session.qr_token = secrets.token_urlsafe(24)
        session.check_in_code = None
        session.qr_expires_at = timezone.now() + timedelta(minutes=minutes)
        session.is_active = True
        session.save(update_fields=["qr_token", "check_in_code", "qr_expires_at", "is_active"])
        log_audit_event(request.user, "attendance.session_regenerate", "AttendanceSession", session.id)
        return Response(AttendanceSessionSerializer(session, context={"request": request}).data)

    @action(detail=True, methods=["post"])
    def close(self, request, pk=None):
        session = self.get_object()
        session.is_active = False
        session.save(update_fields=["is_active"])
        log_audit_event(request.user, "attendance.session_close", "AttendanceSession", session.id)
        return Response(AttendanceSessionSerializer(session, context={"request": request}).data)

    @action(detail=False, methods=["post"], url_path="check-in")
    def check_in(self, request):
        raw = str(request.data.get("code") or request.data.get("qr_token") or "").strip()
        if not raw:
            return Response(
                {"detail": "Enter the attendance code shared by your leader."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        session = AttendanceSession.objects.filter(qr_token=raw).first()
        if not session:
            code = _normalise_code(raw)
            if code:
                session = AttendanceSession.objects.filter(check_in_code=code).first()

        if not session:
            return Response(
                {"detail": "That code does not match any service. Check the code and try again."},
                status=status.HTTP_404_NOT_FOUND,
            )
        if not session.is_active:
            return Response(
                {"detail": "Check-in for this service is closed."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if session.qr_expires_at <= timezone.now():
            return Response(
                {"detail": "Check-in for this service has ended."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if AttendanceRecord.objects.filter(session=session, member=request.user).exists():
            return Response(
                {"detail": "You already marked attendance for this service."},
                status=status.HTTP_409_CONFLICT,
            )

        family = getattr(getattr(request.user, "profile", None), "family", None)
        try:
            with transaction.atomic():
                record = AttendanceRecord.objects.create(
                    session=session,
                    member=request.user,
                    family=family,
                    method=AttendanceRecord.Method.QR_SCAN,
                )
        except IntegrityError:
            return Response(
                {"detail": "You already marked attendance for this service."},
                status=status.HTTP_409_CONFLICT,
            )

        log_audit_event(request.user, "attendance.check_in", "AttendanceRecord", record.id)
        return Response(
            {
                "detail": f"Attendance marked for {session.title}. You are present!",
                "record": AttendanceRecordSerializer(record).data,
            },
            status=status.HTTP_201_CREATED,
        )

    @action(detail=False, methods=["post"], url_path="check_in")
    def checkin(self, request):
        return self.check_in(request)

    @action(detail=True, methods=["post"], url_path="manual-mark")
    def manual_mark(self, request, pk=None):
        session = self.get_object()
        member_id = request.data.get("member_id")
        if not member_id:
            return Response({"detail": "Select a member to mark present."}, status=status.HTTP_400_BAD_REQUEST)

        from apps.accounts.models import User
        from apps.members.models import MemberProfile

        if not User.objects.filter(pk=member_id).exists():
            return Response({"detail": "That member was not found."}, status=status.HTTP_404_NOT_FOUND)
        if AttendanceRecord.objects.filter(session=session, member_id=member_id).exists():
            return Response(
                {"detail": "Member already marked present for this service."},
                status=status.HTTP_409_CONFLICT,
            )

        profile = MemberProfile.objects.filter(user_id=member_id).select_related("family").first()
        try:
            with transaction.atomic():
                record = AttendanceRecord.objects.create(
                    session=session,
                    member_id=member_id,
                    family=profile.family if profile else None,
                    method=AttendanceRecord.Method.MANUAL,
                    marked_by=request.user,
                )
        except IntegrityError:
            return Response(
                {"detail": "Member already marked present for this service."},
                status=status.HTTP_409_CONFLICT,
            )
        log_audit_event(request.user, "attendance.manual_mark", "AttendanceRecord", record.id)
        return Response(AttendanceRecordSerializer(record).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["get"], url_path="my-history")
    def my_history(self, request):
        records = (
            AttendanceRecord.objects.filter(member=request.user)
            .select_related("session", "family")
            .order_by("-checked_in_at")
        )
        return Response(AttendanceRecordSerializer(records, many=True).data)

    @action(detail=True, methods=["get"])
    def records(self, request, pk=None):
        session = self.get_object()
        rows = session.records.select_related("member", "family").order_by("-checked_in_at")
        return Response(AttendanceRecordSerializer(rows, many=True).data)

    @action(detail=True, methods=["get"], url_path="export_csv")
    def export_csv(self, request, pk=None):
        session = self.get_object()
        response = HttpResponse(content_type="text/csv")
        response["Content-Disposition"] = f'attachment; filename="attendance-{session.id}.csv"'
        writer = csv.writer(response)
        writer.writerow(["Member", "Email", "Family", "Method", "Checked In At"])
        for record in session.records.select_related("member", "family"):
            writer.writerow(
                [
                    record.member.get_full_name() or record.member.email,
                    record.member.email,
                    record.family.name if record.family else "",
                    record.method,
                    record.checked_in_at.isoformat(),
                ]
            )
        return response
