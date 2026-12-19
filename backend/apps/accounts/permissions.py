from rest_framework.permissions import BasePermission


ADMIN_ROLES = {"admin", "super_admin"}
CONTENT_EDITOR_ROLES = {"content_manager", "admin", "super_admin"}
LEADER_ROLES = {"family_leader", "pastoral_leader", "admin", "super_admin"}
PASTORAL_ROLES = {"pastoral_leader", "admin", "super_admin"}


def _is_admin(user):
    return bool(user and (getattr(user, 'is_superuser', False) or getattr(user, 'is_staff', False) or getattr(user, 'role', None) in ADMIN_ROLES))


def is_content_editor(user):
    """Admins, super admins and the content_manager role may manage website content."""
    return bool(user and getattr(user, 'is_authenticated', False) and (_is_admin(user) or (getattr(user, 'role', None) == 'content_manager' and getattr(user, 'is_approved', False))))


def _is_approved(user):
    return bool(user and getattr(user, 'is_authenticated', False) and getattr(user, 'is_approved', False))


def get_led_family_id(user):
    if not _is_approved(user) or getattr(user, 'role', None) != 'family_leader':
        return None
    family_id = getattr(getattr(user, 'profile', None), 'family_id', None)
    if not family_id:
        return None
    from apps.families.models import Family
    return family_id if Family.objects.filter(id=family_id, leader_id=user.id).exists() else None


class IsApprovedMember(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_approved)


class IsAdminRole(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and _is_admin(request.user))


class IsLeaderOrAdmin(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (_is_admin(user) or (getattr(user, 'role', None) in LEADER_ROLES and _is_approved(user)))
        )


class IsPastoralAuthorized(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (_is_admin(user) or (getattr(user, 'role', None) in PASTORAL_ROLES and _is_approved(user)))
        )


class IsContentEditor(BasePermission):
    def has_permission(self, request, view):
        return is_content_editor(request.user)


class IsLeaderOrContentEditor(BasePermission):
    """Family/pastoral leaders plus content editors (used for events and announcements)."""
    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and (is_content_editor(user) or (getattr(user, 'role', None) in LEADER_ROLES and _is_approved(user))))
