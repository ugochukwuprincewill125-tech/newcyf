from django.conf import settings
from django.db import models


class Testimony(models.Model):
    class ModerationStatus(models.TextChoices):
        PENDING = "pending", "Pending Review"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"

    member = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="testimonies")
    title = models.CharField(max_length=200)
    story = models.TextField()
    is_public_submission = models.BooleanField(default=True)
    moderation_status = models.CharField(max_length=20, choices=ModerationStatus.choices, default=ModerationStatus.PENDING, db_index=True)
    reviewed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="+")
    reviewed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    # Snapshot of the words a member replaced on their last edit. The admin
    # console shows previous_story -> story as a red/green diff.
    previous_title = models.CharField(max_length=200, blank=True, default="")
    previous_story = models.TextField(blank=True, default="")
    edited_at = models.DateTimeField(null=True, blank=True)
    # False while the admin has new activity to look at. The admin list marks
    # items as seen, which clears the sidebar badge.
    admin_seen = models.BooleanField(default=False, db_index=True)

    class Meta:
        ordering = ["-created_at"]
