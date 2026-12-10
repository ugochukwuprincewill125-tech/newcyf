from rest_framework import permissions, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.accounts.permissions import IsAdminRole, IsApprovedMember
from .models import MemberProfile
from .serializers import MemberDirectorySerializer


class MemberProfileViewSet(viewsets.ModelViewSet):
    queryset = MemberProfile.objects.select_related('user', 'family').all()
    serializer_class = MemberDirectorySerializer
    filterset_fields = ['family__slug', 'membership_status']
    search_fields = ['user__first_name', 'user__last_name', 'user__username', 'department']
    pagination_class = None

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'me']:
            return [IsApprovedMember()]
        return [IsAdminRole()]

    @action(detail=False, methods=['get', 'patch'], permission_classes=[permissions.IsAuthenticated])
    def me(self, request):
        profile, _ = MemberProfile.objects.get_or_create(user=request.user)
        if request.method == 'PATCH':
            for field in ['phone', 'bio', 'department', 'birthday', 'show_birthday_publicly', 'wedding_anniversary', 'show_anniversary_publicly']:
                if field in request.data:
                    setattr(profile, field, request.data[field])
            if 'first_name' in request.data:
                request.user.first_name = request.data['first_name']
            if 'last_name' in request.data:
                request.user.last_name = request.data['last_name']
            request.user.save()
            profile.save()
        return Response(MemberDirectorySerializer(profile, context={'request': request}).data)