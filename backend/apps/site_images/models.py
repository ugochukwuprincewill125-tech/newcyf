from django.conf import settings
from django.db import models


class SiteImage(models.Model):
    """A custom image for one slot in `registry.IMAGE_SLOTS`.

    The file itself lives on Cloudinary. The row keeps the public URL.
    """

    key = models.CharField(max_length=64, unique=True)
    image_url = models.URLField(max_length=600)
    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True
    )

    class Meta:
        ordering = ["key"]

    def __str__(self):
        return self.key
