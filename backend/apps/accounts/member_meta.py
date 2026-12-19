"""Shared serializer fields that show who posted a record (member meta data)."""
from rest_framework import serializers


MEMBER_META_FIELDS = [
    "member_id",
    "member_name",
    "member_email",
    "member_phone",
    "member_role",
    "member_family_name",
    "member_family_color",
    "member_membership_status",
    "member_department",
    "member_avatar_url",
    "member_joined_at",
    "member_last_login",
]

SAFE_MEMBER_META_FIELDS = [
    "member_id",
    "member_name",
    "member_role",
    "member_family_name",
    "member_family_color",
    "member_membership_status",
    "member_department",
    "member_avatar_url",
    "member_joined_at",
    "member_last_login",
]


def member_meta(user, request=None):
    if user is None:
        return {field: "" if field not in ("member_id",) else "" for field in MEMBER_META_FIELDS}
    profile = getattr(user, "profile", None)
    family = getattr(profile, "family", None)

    avatar_url = ""
    avatar = getattr(profile, "avatar", None)
    if avatar:
        try:
            avatar_url = avatar.url
            if request is not None:
                avatar_url = request.build_absolute_uri(avatar_url)
        except ValueError:
            avatar_url = ""

    return {
        "member_id": user.id,
        "member_name": user.get_full_name() or user.username,
        "member_email": user.email,
        "member_phone": getattr(profile, "phone", "") or "",
        "member_role": user.role,
        "member_family_name": getattr(family, "name", "") or "",
        "member_family_color": getattr(family, "color_hex", "") or "",
        "member_membership_status": getattr(profile, "membership_status", "") or "",
        "member_department": getattr(profile, "department", "") or "",
        "member_avatar_url": avatar_url,
        "member_joined_at": user.date_joined,
        "member_last_login": user.last_login,
    }


class MemberMetaSerializerMixin(serializers.Serializer):
    member_id = serializers.SerializerMethodField()
    member_name = serializers.SerializerMethodField()
    member_email = serializers.SerializerMethodField()
    member_phone = serializers.SerializerMethodField()
    member_role = serializers.SerializerMethodField()
    member_family_name = serializers.SerializerMethodField()
    member_family_color = serializers.SerializerMethodField()
    member_membership_status = serializers.SerializerMethodField()
    member_department = serializers.SerializerMethodField()
    member_avatar_url = serializers.SerializerMethodField()
    member_joined_at = serializers.SerializerMethodField()
    member_last_login = serializers.SerializerMethodField()

    def _member_meta(self, obj):
        cache = getattr(self, "_meta_cache", None)
        if cache is None:
            cache = {}
            self._meta_cache = cache
        key = getattr(obj, "member_id", None) or getattr(obj, "pk", None)
        if key not in cache:
            cache[key] = member_meta(getattr(obj, "member", None), self.context.get("request"))
        return cache[key]

    def get_member_id(self, obj):
        return self._member_meta(obj)["member_id"]

    def get_member_name(self, obj):
        return self._member_meta(obj)["member_name"]

    def get_member_email(self, obj):
        return self._member_meta(obj)["member_email"]

    def get_member_phone(self, obj):
        return self._member_meta(obj)["member_phone"]

    def get_member_role(self, obj):
        return self._member_meta(obj)["member_role"]

    def get_member_family_name(self, obj):
        return self._member_meta(obj)["member_family_name"]

    def get_member_family_color(self, obj):
        return self._member_meta(obj)["member_family_color"]

    def get_member_membership_status(self, obj):
        return self._member_meta(obj)["member_membership_status"]

    def get_member_department(self, obj):
        return self._member_meta(obj)["member_department"]

    def get_member_avatar_url(self, obj):
        return self._member_meta(obj)["member_avatar_url"]

    def get_member_joined_at(self, obj):
        return self._member_meta(obj)["member_joined_at"]

    def get_member_last_login(self, obj):
        return self._member_meta(obj)["member_last_login"]


class SafeMemberMetaSerializerMixin(MemberMetaSerializerMixin):
    def _show_sensitive(self, obj) -> bool:
        request = self.context.get('request')
        if not request or not request.user or not request.user.is_authenticated:
            return False
        user = request.user
        if obj.member_id and obj.member_id == user.id:
            return True
        if getattr(user, 'is_superuser', False) or getattr(user, 'is_staff', False):
            return True
        if getattr(user, 'role', None) in ('admin', 'super_admin', 'pastoral_leader'):
            return True
        return False

    def get_member_email(self, obj):
        return self._member_meta(obj)["member_email"] if self._show_sensitive(obj) else ""

    def get_member_phone(self, obj):
        return self._member_meta(obj)["member_phone"] if self._show_sensitive(obj) else ""
