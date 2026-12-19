from django.conf import settings
from django.db import models


class ResourceItem(models.Model):
    class Category(models.TextChoices):
        BULLETIN = "bulletin", "Church Bulletin"
        STUDY = "study", "Study Material"
        DOCUMENT = "document", "Document"
        FELLOWSHIP = "fellowship", "Fellowship Resource"

    title = models.CharField(max_length=200)
    category = models.CharField(max_length=32, choices=Category.choices, default=Category.BULLETIN, db_index=True)
    description = models.TextField(blank=True)
    file = models.FileField(upload_to="resources/", null=True, blank=True)
    external_link = models.URLField(blank=True)
    preview_text = models.TextField(blank=True)
    download_count = models.PositiveIntegerField(default=0)
    is_published = models.BooleanField(default=True, db_index=True)
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
