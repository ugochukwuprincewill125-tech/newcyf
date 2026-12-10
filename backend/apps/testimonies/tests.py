from django.test import TestCase
from rest_framework.test import APIClient
from apps.accounts.models import User
from .models import Testimony


class TestimonyModerationTests(TestCase):
    def setUp(self):
        self.member = User.objects.create_user(email="m@cyf.org", username="m1", password="Password123!")
        self.admin = User.objects.create_user(email="a@cyf.org", username="a1", password="Password123!", role="admin")
        self.client = APIClient()

    def test_testimony_never_auto_publishes(self):
        self.client.force_authenticate(user=self.member)
        res = self.client.post("/api/v1/testimonies/", {"title": "Praise Report", "story": "God answered prayer."}, format="json")
        self.assertEqual(res.status_code, 201)
        self.assertEqual(Testimony.objects.get(id=res.data["id"]).moderation_status, "pending")
        anon = APIClient().get("/api/v1/testimonies/")
        self.assertEqual(len(anon.data["results"]), 0)
