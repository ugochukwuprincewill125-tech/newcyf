from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.accounts.permissions import IsAdminRole
from apps.accounts.services import log_audit_event
from .models import SiteSettings
from .serializers import SiteSettingsSerializer


class SiteSettingsView(APIView):
    def get_permissions(self):
        if self.request.method == 'GET':
            return [permissions.AllowAny()]
        return [IsAdminRole()]

    def get(self, request):
        instance = SiteSettings.objects.first() or SiteSettings()
        serializer = SiteSettingsSerializer(instance, context={'request': request})
        return Response(serializer.data)

    def put(self, request):
        return self._save(request, partial=False)

    def patch(self, request):
        return self._save(request, partial=True)

    def _save(self, request, partial):
        instance = SiteSettings.objects.first() or SiteSettings()
        serializer = SiteSettingsSerializer(instance, data=request.data, partial=partial, context={'request': request})
        serializer.is_valid(raise_exception=True)
        saved = serializer.save()
        log_audit_event(request.user, 'site_settings.updated', 'SiteSettings', saved.id)
        return Response(SiteSettingsSerializer(saved, context={'request': request}).data)
