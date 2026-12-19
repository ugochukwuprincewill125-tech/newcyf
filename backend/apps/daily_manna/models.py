from django.conf import settings
from django.db import models


class DailyManna(models.Model):
    devotional_date = models.DateField(unique=True, db_index=True)
    title = models.CharField(max_length=200)
    scripture_reference = models.CharField(max_length=160)
    scripture_text = models.TextField()
    reflection = models.TextField()
    prayer_points = models.TextField()
    author = models.CharField(max_length=120, blank=True)
    image = models.ImageField(upload_to="daily_manna/", null=True, blank=True)
    is_published = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-devotional_date"]


class BibleReadingPlan(models.Model):
    title = models.CharField(max_length=180)
    description = models.TextField()
    total_days = models.PositiveIntegerField(default=30)
    is_active = models.BooleanField(default=True)


class BibleReadingDay(models.Model):
    plan = models.ForeignKey(BibleReadingPlan, on_delete=models.CASCADE, related_name="days")
    day_number = models.PositiveIntegerField()
    passage = models.CharField(max_length=160)
    focus_note = models.CharField(max_length=255, blank=True)

    class Meta:
        unique_together = [("plan", "day_number")]
        ordering = ["day_number"]


class MemberReadingProgress(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reading_progress")
    reading_day = models.ForeignKey(BibleReadingDay, on_delete=models.CASCADE)
    completed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [("user", "reading_day")]
