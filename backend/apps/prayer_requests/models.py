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
    # Set when a member changes their request, so the admin console can show a
    # badge and an "updated" marker.
    edited_at = models.DateTimeField(null=True, blank=True)
    # True for new requests and recent member edits. The admin list clears it
    # once a pastoral leader has opened the prayer page.
    has_updates = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]


class PrayerPoint(models.Model):
    """Prayer topics posted by administrators. Separate from members' personal PrayerRequest rows."""

    title = models.CharField(max_length=200)
    description = models.TextField()
    bible_reference = models.CharField(max_length=160, blank=True)
    prayer_date = models.DateField(db_index=True)
    is_published = models.BooleanField(default=True, db_index=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-prayer_date", "-id"]
