from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from .models import User


class AccountsTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_register_and_login(self):
        res = self.client.post(
            reverse("auth-register"),
            {
                "email": "member@cyfavmcc.org",
                "username": "member1",
                "first_name": "Grace",
                "last_name": "Okafor",
                "password": "StrongPassword123!",
            },
            format="json",
        )
        self.assertEqual(res.status_code, 201)
        self.assertEqual(User.objects.count(), 1)


class AdminPrivilegeGuardTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_user(username='adm', email='adm@example.com', password='Pass12345!', role='admin', is_approved=True)
        self.super_a = User.objects.create_user(username='sa1', email='sa1@example.com', password='Pass12345!', role='super_admin', is_approved=True)
        self.super_a.is_superuser = True
        self.super_a.is_staff = True
        self.super_a.save()
        self.super_b = User.objects.create_user(username='sa2', email='sa2@example.com', password='Pass12345!', role='super_admin', is_approved=True)
        self.super_b.is_superuser = True
        self.super_b.is_staff = True
        self.super_b.save()
        from rest_framework.test import APIClient
        self.api = APIClient()

    def test_admin_cannot_delete_or_unapprove_super_admin(self):
        self.api.force_authenticate(self.admin)
        self.assertEqual(self.api.delete(f'/api/v1/auth/users/{self.super_a.id}/').status_code, 403)
        self.assertEqual(self.api.post(f'/api/v1/auth/users/{self.super_a.id}/set-approval/', {'is_approved': False}, format='json').status_code, 403)
        self.assertTrue(User.objects.filter(id=self.super_a.id, is_approved=True).exists())

    def test_generic_user_edit_and_create_are_not_exposed(self):
        self.api.force_authenticate(self.admin)
        self.assertEqual(self.api.patch(f'/api/v1/auth/users/{self.super_a.id}/', {'email': 'h@example.com'}, format='json').status_code, 405)
        self.assertEqual(self.api.post('/api/v1/auth/users/', {'username': 'x', 'role': 'super_admin'}, format='json').status_code, 405)

    def test_super_admin_can_still_delete_another_super_admin(self):
        self.api.force_authenticate(self.super_a)
        self.assertEqual(self.api.delete(f'/api/v1/auth/users/{self.super_b.id}/').status_code, 204)
