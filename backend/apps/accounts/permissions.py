from rest_framework.permissions import BasePermission


ADMIN_ROLES = {"admin", "super_admin"}
LEADER_ROLES = {"family_leader", "pastoral_leader", "admin", "super_admin"}
PASTORAL_ROLES = {"pastoral_leader", "admin", "super_admin"}


def _is_admin(user):
    return bool(user and (getattr(user, 'is_superuser', False) or getattr(user, 'is_staff', False) or getattr(user, 'role', None) in ADMIN_ROLES))


class IsApprovedMember(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_approved)


class IsAdminRole(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and _is_admin(request.user))


class IsLeaderOrAdmin(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.role in LEADER_ROLES or getattr(request.user, 'is_superuser', False) or getattr(request.user, 'is_staff', False))
        )


class IsPastoralAuthorized(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.role in PASTORAL_ROLES or getattr(request.user, 'is_superuser', False) or getattr(request.user, 'is_staff', False))
        )