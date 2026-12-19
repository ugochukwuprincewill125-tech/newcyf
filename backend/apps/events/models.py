from django.conf import settings
from django.db import models


class Event(models.Model):
    title = models.CharField(max_length=200)
    slug = models.SlugField(unique=True)
    category = models.CharField(max_length=60, default="Fellowship")
    description = models.TextField()
    banner = models.ImageField(upload_to="events/", null=True, blank=True)
    flyer = models.FileField(upload_to="events/flyers/", null=True, blank=True)
    venue = models.CharField(max_length=200)
    start_at = models.DateTimeField(db_index=True)
    end_at = models.DateTimeField()
    family = models.ForeignKey("families.Family", on_delete=models.SET_NULL, null=True, blank=True, related_name="events")
    is_featured = models.BooleanField(default=False)
    is_published = models.BooleanField(default=True, db_index=True)
    registration_required = models.BooleanField(default=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-start_at"]


class EventRegistration(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name="registrations")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, null=True, blank=True)
    guest_name = models.CharField(max_length=140, blank=True)
    guest_email = models.EmailField(blank=True)
    registered_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["event", "user"],
                condition=models.Q(user__isnull=False),
                name="unique_event_user_registration",
            )
        ]
