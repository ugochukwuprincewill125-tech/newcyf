from django.conf import settings
from django.db import models


class MemberProfile(models.Model):
    class MembershipStatus(models.TextChoices):
        ACTIVE = "active", "Active"
        NEW_CONVERT = "new_convert", "New Convert"
        FIRST_TIMER = "first_timer", "First Timer"
        ALUMNI = "alumni", "Alumni"
        INACTIVE = "inactive", "Inactive"

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="profile")
    family = models.ForeignKey("families.Family", on_delete=models.SET_NULL, null=True, blank=True, related_name="members")
    phone = models.CharField(max_length=32, blank=True)
    bio = models.TextField(blank=True)
    avatar = models.ImageField(upload_to="avatars/", null=True, blank=True)
    membership_status = models.CharField(max_length=24, choices=MembershipStatus.choices, default=MembershipStatus.ACTIVE, db_index=True)
    birthday = models.DateField(null=True, blank=True)
    show_birthday_publicly = models.BooleanField(default=True)
    wedding_anniversary = models.DateField(null=True, blank=True)
    show_anniversary_publicly = models.BooleanField(default=False)
    department = models.CharField(max_length=80, blank=True)
    points = models.PositiveIntegerField(default=0, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["user__first_name", "user__last_name"]
        indexes = [models.Index(fields=["family", "membership_status"])]

    def __str__(self) -> str:
        return self.user.get_full_name() or self.user.email
