from rest_framework import permissions, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.accounts.permissions import IsAdminRole, IsApprovedMember
from django.core.exceptions import ValidationError as DjangoValidationError
from apps.common.validators import validate_image_upload
from config.pagination import OptionalPagination
from .models import MemberProfile
from .serializers import MemberDirectorySerializer, MyProfileSerializer, MyProfileUpdateSerializer


class DirectoryPagination(OptionalPagination):
    page_size = 20
    max_page_size = 100

    def paginate_queryset(self, queryset, request, view=None):
        # Opt-in: callers that send no page_size still receive the full list.
        if not request.query_params.get('page_size'):
            return None
        return super().paginate_queryset(queryset, request, view)


class MemberProfileViewSet(viewsets.ModelViewSet):
    queryset = MemberProfile.objects.select_related('user', 'family').all()
    serializer_class = MemberDirectorySerializer
    filterset_fields = ['family__slug', 'membership_status']
    search_fields = ['user__first_name', 'user__last_name', 'user__username', 'department']
    pagination_class = DirectoryPagination

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'me']:
            return [IsApprovedMember()]
        return [IsAdminRole()]

    @action(detail=False, methods=['get', 'patch'], permission_classes=[permissions.IsAuthenticated])
    def me(self, request):
        profile, _ = MemberProfile.objects.get_or_create(user=request.user)
        if request.method == 'PATCH':
            incoming = MyProfileUpdateSerializer(data=request.data, partial=True)
            incoming.is_valid(raise_exception=True)
            data = incoming.validated_data
            if request.FILES.get('avatar'):
                try:
                    validate_image_upload(request.FILES['avatar'])
                except DjangoValidationError as exc:
                    raise serializers.ValidationError({'avatar': exc.messages})
                profile.avatar = request.FILES['avatar']
            for field in [
                'phone', 'bio', 'department', 'birthday',
                'show_birthday_publicly', 'wedding_anniversary', 'show_anniversary_publicly',
            ]:
                if field in data:
                    setattr(profile, field, data[field])
            if 'first_name' in data:
                request.user.first_name = data['first_name'].strip()
            if 'last_name' in data:
                request.user.last_name = data['last_name'].strip()
            request.user.save()
            profile.save()
        return Response(MyProfileSerializer(profile, context={'request': request}).data)