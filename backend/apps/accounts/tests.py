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
