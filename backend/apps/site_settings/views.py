from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.accounts.permissions import IsAdminRole
from apps.accounts.services import log_audit_event
from apps.common.public_cache import get_or_build, invalidate_public_cache, public_etag_response
from .models import SiteSettings
from .serializers import SiteSettingsSerializer


def get_cached_site_settings() -> tuple[dict, str]:
    def _build():
        instance = SiteSettings.objects.first() or SiteSettings()
        return SiteSettingsSerializer(instance).data

    return get_or_build('site_settings', _build)


class SiteSettingsView(APIView):
    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [IsAdminRole()]

    def get(self, request):
        data, etag = get_cached_site_settings()
        return public_etag_response(request, data, etag)

    def put(self, request):
        return self._save(request, partial=False)

    def patch(self, request):
        return self._save(request, partial=True)

    def _save(self, request, partial):
        instance = SiteSettings.objects.first() or SiteSettings()
        serializer = SiteSettingsSerializer(instance, data=request.data, partial=partial, context={'request': request})
        serializer.is_valid(raise_exception=True)
        saved = serializer.save()
        invalidate_public_cache()
        log_audit_event(request.user, 'site_settings.updated', 'SiteSettings', saved.id)
        return Response(SiteSettingsSerializer(saved, context={'request': request}).data)
