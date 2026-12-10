from datetime import timedelta
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient
from apps.accounts.models import User
from .models import AttendanceSession, ServiceType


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
