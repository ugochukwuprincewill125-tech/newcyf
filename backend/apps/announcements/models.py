from django.conf import settings
from django.db import models


class Announcement(models.Model):
    title = models.CharField(max_length=200)
    category = models.CharField(max_length=64, default="Fellowship")
    summary = models.CharField(max_length=320)
    image = models.ImageField(upload_to="announcements/", null=True, blank=True)
    body = models.TextField()
    target_family = models.ForeignKey("families.Family", on_delete=models.PROTECT, null=True, blank=True, related_name="announcements")
    publish_at = models.DateTimeField(db_index=True)
    is_published = models.BooleanField(default=True, db_index=True)
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-publish_at"]
