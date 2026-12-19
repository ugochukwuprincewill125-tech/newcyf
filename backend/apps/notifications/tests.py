from django.test import TestCase
from rest_framework.test import APIClient
from apps.accounts.models import User
from apps.families.models import Family
from apps.members.models import MemberProfile
from apps.resources.models import ResourceItem
from .models import Notification
from .services import notify_members, notify_newly_published, notify_users


class NotificationTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email='admin@cyf.org', username='admin1', password='Password123!', role='admin',
        )
        self.member = User.objects.create_user(
            email='member@cyf.org', username='member1', password='Password123!', role='member',
        )
        self.family = Family.objects.create(
            name='Saints', slug='saints', color_name='Blue', color_hex='#123B78', description='Test family',
        )
        MemberProfile.objects.create(user=self.member, family=self.family)
        self.client = APIClient()

    def test_notify_users_only_targets_active_approved_users(self):
        inactive = User.objects.create_user(
            email='inactive@cyf.org', username='inactive1', password='Password123!', is_active=False,
        )
        unapproved = User.objects.create_user(
            email='unapproved@cyf.org', username='unapproved1', password='Password123!', is_approved=False,
        )
        count = notify_users(
            [self.member, inactive, unapproved, self.member],
            'announcement', 'Test', 'Test message', '/announcements',
        )
        self.assertEqual(count, 1)
        self.assertEqual(Notification.objects.filter(recipient=self.member).count(), 1)

    def test_notify_members_can_target_family(self):
        self.assertCountEqual(list(notify_members()), [self.member, self.admin])
        self.assertEqual(list(notify_members(self.family)), [self.member])

    def test_notify_newly_published_fires_once(self):
        resource = ResourceItem.objects.create(title='Published', description='Published', is_published=True)
        self.assertEqual(notify_newly_published(False, resource, 'announcement', 'New', 'Message', '/resources'), 2)
        resource.is_published = True
        self.assertEqual(notify_newly_published(True, resource, 'announcement', 'New', 'Message', '/resources'), 0)
        self.assertEqual(Notification.objects.filter(title='New').count(), 2)

    def test_resource_publish_endpoint_creates_notifications(self):
        self.client.force_authenticate(user=self.admin)
        resource = self.client.post(
            '/api/v1/resources/',
            {'title': 'New Study', 'description': 'Study notes', 'is_published': True},
            format='json',
        )
        self.assertEqual(resource.status_code, 201)
        self.assertTrue(Notification.objects.filter(title__contains='New Study').exists())

    def test_mark_read_urls_both_work_and_only_touch_own_notifications(self):
        self.client.force_authenticate(user=self.member)
        notification = Notification.objects.create(
            recipient=self.member, title='Read me', message='Message',
        )
        other = Notification.objects.create(
            recipient=self.admin, title='Not mine', message='Message',
        )
        for url in (f'/api/v1/notifications/{notification.id}/mark-read/', f'/api/v1/notifications/{notification.id}/mark_read/'):
            response = self.client.post(url, {})
            self.assertEqual(response.status_code, 200)
        notification.refresh_from_db()
        self.assertTrue(notification.is_read)
        blocked = self.client.post(f'/api/v1/notifications/{other.id}/mark-read/', {})
        self.assertEqual(blocked.status_code, 404)

    def test_preferences_defaults_and_updates(self):
        self.client.force_authenticate(user=self.member)
        default = self.client.get('/api/v1/notifications/preferences/')
        self.assertEqual(default.status_code, 200)
        self.assertTrue(default.data['email_announcements'])
        update = self.client.patch(
            '/api/v1/notifications/preferences/', {'email_announcements': False}, format='json',
        )
        self.assertEqual(update.status_code, 200)
        self.assertFalse(update.data['email_announcements'])

    def test_admin_send_audiences(self):
        self.client.force_authenticate(user=self.member)
        denied = self.client.post(
            '/api/v1/notifications/admin-send/',
            {'audience': 'all', 'title': 'Denied', 'message': 'Denied message'},
            format='json',
        )
        self.assertEqual(denied.status_code, 403)

        self.client.force_authenticate(user=self.admin)
        all_response = self.client.post(
            '/api/v1/notifications/admin-send/',
            {'audience': 'all', 'title': 'Everyone', 'message': 'Notice for everyone'},
            format='json',
        )
        self.assertEqual(all_response.status_code, 201)
        self.assertEqual(all_response.data['recipients'], 2)

        family_response = self.client.post(
            '/api/v1/notifications/admin-send/',
            {
                'audience': 'family', 'family_id': self.family.id,
                'title': 'Family only', 'message': 'Notice for the family',
            },
            format='json',
        )
        self.assertEqual(family_response.data['recipients'], 1)
        self.assertTrue(Notification.objects.filter(title='Family only', recipient=self.member).exists())
        self.assertFalse(Notification.objects.filter(title='Family only', recipient=self.admin).exists())

        role_response = self.client.post(
            '/api/v1/notifications/admin-send/',
            {'audience': 'role', 'role': 'admin', 'title': 'Admins', 'message': 'Notice for admins'},
            format='json',
        )
        self.assertEqual(role_response.data['recipients'], 1)
        self.assertTrue(Notification.objects.filter(title='Admins', recipient=self.admin).exists())
        self.assertFalse(Notification.objects.filter(title='Admins', recipient=self.member).exists())

        invalid = self.client.post(
            '/api/v1/notifications/admin-send/',
            {'audience': 'family', 'title': 'Bad', 'message': 'Bad message'},
            format='json',
        )
        self.assertEqual(invalid.status_code, 400)
