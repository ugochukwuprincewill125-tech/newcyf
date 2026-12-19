from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path, re_path
from django.views.static import serve

from .views import health

urlpatterns = [
    path("api/v1/health/", health, name="health"),
    path("django-admin/", admin.site.urls),
    path("api/v1/auth/", include("apps.accounts.urls")),
    path("api/v1/members/", include("apps.members.urls")),
    path("api/v1/families/", include("apps.families.urls")),
    path("api/v1/attendance/", include("apps.attendance.urls")),
    path("api/v1/leadership/", include("apps.leadership.urls")),
    path("api/v1/events/", include("apps.events.urls")),
    path("api/v1/announcements/", include("apps.announcements.urls")),
    path("api/v1/gallery/", include("apps.media_gallery.urls")),
    path("api/v1/resources/", include("apps.resources.urls")),
    path("api/v1/sermons/", include("apps.sermons.urls")),
    path("api/v1/spiritual/", include("apps.daily_manna.urls")),
    path("api/v1/prayer-points/", include("apps.prayer_requests.point_urls")),
    path("api/v1/prayers/", include("apps.prayer_requests.urls")),
    path("api/v1/testimonies/", include("apps.testimonies.urls")),
    path("api/v1/notifications/", include("apps.notifications.urls")),
    path("api/v1/games/", include("apps.games.urls")),
    path("api/v1/contact-messages/", include("apps.contact_messages.urls")),
    path("api/v1/pastoral/", include("apps.pastoral_followup.urls")),
    path("api/v1/dashboard/", include("apps.dashboard.urls")),
    path("api/v1/site-images/", include("apps.site_images.urls")),
    path("api/v1/site-settings/", include("apps.site_settings.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
elif not (settings.SUPABASE_S3_ENDPOINT_URL and settings.SUPABASE_STORAGE_BUCKET):
    # No cloud storage is configured, so uploaded files sit on the server disk.
    # Serve them here so images still load. Render clears this disk on each
    # deploy or restart, so set the Supabase S3 values to keep uploads.
    urlpatterns += [
        re_path(r"^media/(?P<path>.*)$", serve, {"document_root": settings.MEDIA_ROOT}),
    ]
