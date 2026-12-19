from django.core.cache import cache
from django.test import TestCase
from rest_framework.test import APIClient
from apps.accounts.models import User
from .models import ContactMessage


class ContactMessageTests(TestCase):
    def setUp(self):
        cache.clear()
        self.member = User.objects.create_user(
            email='member@cyf.org', username='member1', password='Password123!'
        )
        self.admin = User.objects.create_user(
            email='admin@cyf.org', username='admin1', password='Password123!', role='admin'
        )
        self.payload = {
            'name': '  Jane Doe  ',
            'email': '  JANE@Example.COM ',
            'subject': '  Question about baptism  ',
            'message': '  I would like to know more about baptism classes.  ',
        }

    def test_public_submission_is_validated_and_normalised(self):
        response = APIClient().post('/api/v1/contact-messages/', self.payload, format='json')
        self.assertEqual(response.status_code, 201)
        message = ContactMessage.objects.get()
        self.assertEqual(message.name, 'Jane Doe')
        self.assertEqual(message.email, 'jane@example.com')
        self.assertEqual(message.subject, 'Question about baptism')
        self.assertFalse(message.is_read)

    def test_invalid_submission_is_rejected(self):
        response = APIClient().post(
            '/api/v1/contact-messages/',
            {**self.payload, 'email': 'not-an-email', 'message': 'short'},
            format='json',
        )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(ContactMessage.objects.exists())

    def test_honeypot_returns_success_without_storing_message(self):
        response = APIClient().post(
            '/api/v1/contact-messages/',
            {**self.payload, 'website': 'https://spam.example'},
            format='json',
        )
        self.assertEqual(response.status_code, 201)
        self.assertFalse(ContactMessage.objects.exists())

    def test_public_submission_is_throttled(self):
        cache.clear()
        client = APIClient()
        for _ in range(5):
            self.assertEqual(client.post('/api/v1/contact-messages/', self.payload, format='json').status_code, 201)
        self.assertEqual(client.post('/api/v1/contact-messages/', self.payload, format='json').status_code, 429)

    def test_non_admins_cannot_access_inbox(self):
        client = APIClient()
        client.force_authenticate(user=self.member)
        self.assertIn(client.get('/api/v1/contact-messages/').status_code, (403, 404))

    def test_admin_can_read_archive_and_soft_delete(self):
        message = ContactMessage.objects.create(**self.payload)
        client = APIClient()
        client.force_authenticate(user=self.admin)

        listed = client.get('/api/v1/contact-messages/')
        self.assertEqual(listed.status_code, 200)

        read = client.post(f'/api/v1/contact-messages/{message.id}/mark-read/', {})
        self.assertEqual(read.status_code, 200)
        message.refresh_from_db()
        self.assertTrue(message.is_read)

        archived = client.post(f'/api/v1/contact-messages/{message.id}/archive/', {})
        self.assertEqual(archived.status_code, 200)
        message.refresh_from_db()
        self.assertTrue(message.is_archived)

        deleted = client.delete(f'/api/v1/contact-messages/{message.id}/')
        self.assertEqual(deleted.status_code, 204)
        message.refresh_from_db()
        self.assertTrue(message.is_deleted)
        self.assertEqual(ContactMessage.objects.filter(is_deleted=False).count(), 0)
