from rest_framework.permissions import BasePermission


ADMIN_ROLES = {"admin", "super_admin"}
LEADER_ROLES = {"family_leader", "pastoral_leader", "admin", "super_admin"}
PASTORAL_ROLES = {"pastoral_leader", "admin", "super_admin"}


class IsApprovedMember(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_approved)


class IsAdminRole(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.role in ADMIN_ROLES or request.user.is_superuser)
        )


class IsLeaderOrAdmin(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.role in LEADER_ROLES or request.user.is_superuser)
        )


class IsPastoralAuthorized(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.role in PASTORAL_ROLES or request.user.is_superuser)
        )
