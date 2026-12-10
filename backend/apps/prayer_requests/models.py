from django.conf import settings
from django.db import models


class PrayerRequest(models.Model):
    class Status(models.TextChoices):
        SUBMITTED = "submitted", "Submitted"
        PRAYING = "praying", "Praying"
        ANSWERED = "answered", "Answered"

    member = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="prayer_requests")
    category = models.CharField(max_length=64, default="Personal")
    title = models.CharField(max_length=180)
    request_text = models.TextField()
    is_private = models.BooleanField(default=True, db_index=True)
    status = models.CharField(max_length=24, choices=Status.choices, default=Status.SUBMITTED)
    admin_followup_note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
