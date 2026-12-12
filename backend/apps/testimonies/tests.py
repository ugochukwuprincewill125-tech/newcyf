from django.test import TestCase
from rest_framework.test import APIClient
from apps.accounts.models import User
from .models import Testimony


class TestimonySubmissionVisibilityTests(TestCase):
    def setUp(self):
        self.member = User.objects.create_user(
            email="member@cyf.org", username="member1", password="Password123!"
        )
        self.admin = User.objects.create_user(
            email="admin@cyf.org", username="admin1", password="Password123!", role="admin"
        )
        self.member_client = APIClient()
        self.member_client.force_authenticate(user=self.member)
        self.admin_client = APIClient()
        self.admin_client.force_authenticate(user=self.admin)

    def test_testimony_never_auto_publishes(self):
        self.member_client.post(
            "/api/v1/testimonies/",
            {"title": "Praise Report", "story": "God answered prayer."},
            format="json",
        )
        testimony = Testimony.objects.get(title="Praise Report")
        self.assertEqual(testimony.moderation_status, "pending")
        anon = APIClient().get("/api/v1/testimonies/")
        self.assertEqual(len(anon.data["results"]), 0)

    def test_pending_submission_appears_in_admin_list(self):
        response = self.member_client.post(
            "/api/v1/testimonies/",
            {
                "title": "God answered my prayer",
                "story": "He made a way where there seemed to be none.",
                "is_public_submission": True,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["moderation_status"], "pending")

        response = self.admin_client.get("/api/v1/testimonies/")
        self.assertEqual(response.status_code, 200)
        titles = [item["title"] for item in response.data["results"]]
        self.assertIn("God answered my prayer", titles)

    def test_pending_submission_is_not_public_before_approval(self):
        self.member_client.post(
            "/api/v1/testimonies/",
            {
                "title": "Awaiting review",
                "story": "A testimony that has not been approved yet.",
                "is_public_submission": True,
            },
            format="json",
        )

        response = APIClient().get("/api/v1/testimonies/")
        self.assertEqual(response.status_code, 200)
        titles = [item["title"] for item in response.data["results"]]
        self.assertNotIn("Awaiting review", titles)
