from django.test import TestCase
from rest_framework.test import APIClient
from apps.accounts.models import User


class PrayerSubmissionVisibilityTests(TestCase):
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

    def test_member_submission_appears_in_admin_list(self):
        response = self.member_client.post(
            "/api/v1/prayers/",
            {
                "category": "Personal",
                "title": "Pray for my exams",
                "request_text": "Please pray for focus and peace.",
                "is_private": True,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)

        response = self.admin_client.get("/api/v1/prayers/")
        self.assertEqual(response.status_code, 200)
        titles = [item["title"] for item in response.data]
        self.assertIn("Pray for my exams", titles)

    def test_private_prayer_is_not_visible_to_other_members(self):
        self.member_client.post(
            "/api/v1/prayers/",
            {
                "category": "Personal",
                "title": "Private request",
                "request_text": "For the pastoral team only.",
                "is_private": True,
            },
            format="json",
        )
        other = User.objects.create_user(
            email="other@cyf.org", username="other1", password="Password123!"
        )
        other_client = APIClient()
        other_client.force_authenticate(user=other)

        response = other_client.get("/api/v1/prayers/")
        self.assertEqual(response.status_code, 200)
        titles = [item["title"] for item in response.data]
        self.assertNotIn("Private request", titles)
