from datetime import timedelta
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient
from apps.accounts.models import User
from .models import AttendanceRecord, AttendanceSession, ServiceType


class AttendanceTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="u@cyf.org", username="u1", password="Password123!")
        self.service = ServiceType.objects.create(name="Sunday Fellowship")
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_qr_expiration_and_duplicate_prevention(self):
        expired = AttendanceSession.objects.create(
            title="Expired Service",
            service_type=self.service,
            session_date=timezone.localdate(),
            qr_expires_at=timezone.now() - timedelta(minutes=10),
        )
        res = self.client.post("/api/v1/attendance/sessions/check_in/", {"qr_token": expired.qr_token}, format="json")
        self.assertEqual(res.status_code, 400)

        active = AttendanceSession.objects.create(
            title="Active Service",
            service_type=self.service,
            session_date=timezone.localdate(),
            qr_expires_at=timezone.now() + timedelta(minutes=30),
        )
        ok = self.client.post("/api/v1/attendance/sessions/check_in/", {"qr_token": active.qr_token}, format="json")
        self.assertEqual(ok.status_code, 201)
        dup = self.client.post("/api/v1/attendance/sessions/check_in/", {"qr_token": active.qr_token}, format="json")
        self.assertEqual(dup.status_code, 409)


class AttendanceAdminTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email="admin@cyf.org", username="admin1", password="Password123!", role="admin"
        )
        self.member = User.objects.create_user(
            email="member@cyf.org", username="member1", password="Password123!"
        )
        self.service = ServiceType.objects.create(name="Sunday Fellowship")
        self.session = AttendanceSession.objects.create(
            title="Past Service",
            service_type=self.service,
            session_date=timezone.localdate() - timedelta(days=7),
            qr_expires_at=timezone.now() - timedelta(days=7),
            is_active=False,
        )
        AttendanceRecord.objects.create(session=self.session, member=self.member)
        self.client = APIClient()

    def test_admin_can_download_attendance_pdf(self):
        self.client.force_authenticate(user=self.admin)
        response = self.client.get(
            f"/api/v1/attendance/sessions/{self.session.id}/export-pdf/"
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("application/pdf", response["Content-Type"])
        self.assertTrue(response.content.startswith(b"%PDF"))
        self.assertIn("attachment", response["Content-Disposition"])

    def test_admin_can_delete_session_and_its_records(self):
        self.client.force_authenticate(user=self.admin)
        response = self.client.delete(f"/api/v1/attendance/sessions/{self.session.id}/")
        self.assertEqual(response.status_code, 204)
        self.assertFalse(AttendanceSession.objects.filter(pk=self.session.id).exists())
        self.assertFalse(AttendanceRecord.objects.filter(session_id=self.session.id).exists())

    def test_member_cannot_delete_session(self):
        self.client.force_authenticate(user=self.member)
        response = self.client.delete(f"/api/v1/attendance/sessions/{self.session.id}/")
        self.assertEqual(response.status_code, 403)
        self.assertTrue(AttendanceSession.objects.filter(pk=self.session.id).exists())
