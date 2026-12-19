from django.db import models


class SiteSettings(models.Model):
    church_name = models.CharField(max_length=120, default='CYF AVMCC')
    fellowship_name = models.CharField(max_length=160, default='Christian Youth Fellowship')
    tagline = models.TextField(default='God is working. In us, with us and through us.')
    service_times = models.CharField(
        max_length=255,
        default='Sundays · 4:00 PM · Midweek Bible Study · Wednesdays 5:30 PM',
    )
    venue = models.CharField(max_length=200, default='AVMCC Youth Chapel & Main Sanctuary')
    contact_email = models.EmailField(default='fellowship@cyfavmcc.org')
    contact_phone = models.CharField(max_length=40, blank=True)
    address = models.TextField(blank=True)
    facebook_url = models.URLField(blank=True)
    instagram_url = models.URLField(blank=True)
    youtube_url = models.URLField(blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Site Settings'
        verbose_name_plural = 'Site Settings'

    def __str__(self):
        return self.church_name
