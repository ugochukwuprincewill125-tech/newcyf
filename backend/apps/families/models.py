from django.conf import settings
from django.db import models


class Family(models.Model):
    name = models.CharField(max_length=120, unique=True)
    slug = models.SlugField(unique=True)
    color_name = models.CharField(max_length=40)
    color_hex = models.CharField(max_length=12)
    description = models.TextField()
    motto = models.CharField(max_length=255, blank=True)
    months = models.CharField(max_length=60, blank=True)
    banner_image = models.ImageField(upload_to="families/", null=True, blank=True)
    leader = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="led_families",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self) -> str:
        return self.name


class FamilyTransferLog(models.Model):
    member = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="family_transfers")
    from_family = models.ForeignKey(Family, on_delete=models.SET_NULL, null=True, related_name="+")
    to_family = models.ForeignKey(Family, on_delete=models.SET_NULL, null=True, related_name="+")
    changed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="+")
    reason = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
