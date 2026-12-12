from django.test import TestCase
from rest_framework.test import APIClient
from apps.accounts.models import User
from .models import PastoralFollowUpRecord


class PastoralPrivacyTests(TestCase):
    def setUp(self):
        self.member = User.objects.create_user(email="m2@cyf.org", username="m2", password="Password123!", role="member")
        self.pastoral = User.objects.create_user(email="p@cyf.org", username="p1", password="Password123!", role="pastoral_leader")
        PastoralFollowUpRecord.objects.create(member=self.member, reason="Check-in", private_notes="Confidential pastoral note")

    def test_ordinary_member_blocked_from_pastoral_notes(self):
        client = APIClient()
        client.force_authenticate(user=self.member)
        res = client.get("/api/v1/pastoral/")
        self.assertEqual(res.status_code, 403)

    def test_pastoral_leader_authorized(self):
        client = APIClient()
        client.force_authenticate(user=self.pastoral)
        res = client.get("/api/v1/pastoral/")
        self.assertEqual(res.status_code, 200)

    def test_admin_authorized(self):
        admin = User.objects.create_user(
            email="admin-pastoral@cyf.org", username="adminpastoral", password="Password123!", role="admin"
        )
        client = APIClient()
        client.force_authenticate(user=admin)
        res = client.get("/api/v1/pastoral/")
        self.assertEqual(res.status_code, 200)
