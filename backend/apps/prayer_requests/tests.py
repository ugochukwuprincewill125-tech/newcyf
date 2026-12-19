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


from .models import PrayerRequest


class FollowupNoteVisibilityTests(TestCase):
    def test_other_members_do_not_see_followup_note(self):
        from rest_framework.test import APIClient
        owner = User.objects.create_user(username='own', email='own@example.com', password='Pass12345!', role='member', is_approved=True)
        other = User.objects.create_user(username='oth', email='oth@example.com', password='Pass12345!', role='member', is_approved=True)
        pastor = User.objects.create_user(username='pas', email='pas@example.com', password='Pass12345!', role='pastoral_leader', is_approved=True)
        PrayerRequest.objects.create(member=owner, title='t', request_text='r', is_private=False, admin_followup_note='PRIVATE NOTE')
        api = APIClient()
        def note_for(user):
            api.force_authenticate(user)
            rows = api.get('/api/v1/prayers/').data
            rows = rows['results'] if isinstance(rows, dict) else rows
            return rows[0].get('admin_followup_note')
        self.assertIsNone(note_for(other))
        self.assertEqual(note_for(owner), 'PRIVATE NOTE')
        self.assertEqual(note_for(pastor), 'PRIVATE NOTE')
