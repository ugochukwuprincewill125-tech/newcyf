from django.db import models


class Sermon(models.Model):
    title = models.CharField(max_length=220)
    speaker = models.CharField(max_length=140, db_index=True)
    sermon_date = models.DateField(db_index=True)
    scripture_references = models.CharField(max_length=255)
    series = models.CharField(max_length=120, blank=True)
    description = models.TextField()
    audio_file = models.FileField(upload_to="sermons/audio/", null=True, blank=True)
    video_url = models.URLField(blank=True)
    audio_url = models.URLField(blank=True)
    image = models.ImageField(upload_to="sermons/images/", null=True, blank=True)
    duration_minutes = models.PositiveIntegerField(default=45)
    is_published = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-sermon_date"]
