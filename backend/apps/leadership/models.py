from django.db import models


class CurrentChaplain(models.Model):
    """Stores the active CYF AVMCC Chaplain separately from historical records."""

    full_name = models.CharField(max_length=160)
    official_title = models.CharField(max_length=160)
    introduction = models.TextField()
    biography = models.TextField()
    portrait = models.ImageField(upload_to="leadership/chaplain/", null=True, blank=True)
    tenure_start = models.DateField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Current Chaplain"
        verbose_name_plural = "Current Chaplain"


class HistoricalLeadershipRecord(models.Model):
    class OfficeRole(models.TextChoices):
        CHAPLAIN = "chaplain", "Chaplain"
        PRESIDENT = "president", "President"
        VICE_PRESIDENT = "vice_president", "Vice President"
        SECRETARY = "secretary", "Secretary"
        EXECUTIVE = "executive", "Executive"

    full_name = models.CharField(max_length=160)
    office_role = models.CharField(max_length=32, choices=OfficeRole.choices, db_index=True)
    office_title = models.CharField(max_length=160)
    years_of_service = models.CharField(max_length=64)
    tenure_start_year = models.PositiveIntegerField(db_index=True)
    tenure_end_year = models.PositiveIntegerField(null=True, blank=True)
    description = models.TextField(blank=True)
    portrait = models.ImageField(upload_to="leadership/archive/", null=True, blank=True)
    is_archived = models.BooleanField(default=True)
    is_current = models.BooleanField(default=False, db_index=True)
    display_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["display_order", "-tenure_start_year", "full_name"]
