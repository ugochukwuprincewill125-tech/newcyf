from rest_framework import serializers

from apps.accounts.member_meta import MEMBER_META_FIELDS, SafeMemberMetaSerializerMixin

from .diffing import line_diff
from .models import Testimony


class TestimonySerializer(SafeMemberMetaSerializerMixin, serializers.ModelSerializer):
    reviewed_by_name = serializers.SerializerMethodField()
    previous_title = serializers.CharField(read_only=True)
    previous_story = serializers.CharField(read_only=True)
    edited_at = serializers.DateTimeField(read_only=True)
    has_pending_edits = serializers.SerializerMethodField()
    title_diff = serializers.SerializerMethodField()
    story_diff = serializers.SerializerMethodField()

    class Meta:
        model = Testimony
        fields = [
            "id",
            "title",
            "story",
            "is_public_submission",
            "moderation_status",
            "reviewed_by_name",
            "reviewed_at",
            "created_at",
            "previous_title",
            "previous_story",
            "edited_at",
            "has_pending_edits",
            "title_diff",
            "story_diff",
            *MEMBER_META_FIELDS,
        ]
        read_only_fields = [
            "id",
            "moderation_status",
            "created_at",
            "reviewed_at",
            "reviewed_by_name",
            "previous_title",
            "previous_story",
            "edited_at",
            "has_pending_edits",
            "title_diff",
            "story_diff",
        ]

    def get_reviewed_by_name(self, obj):
        reviewer = obj.reviewed_by
        if not reviewer:
            return ""
        return reviewer.get_full_name() or reviewer.username

    def get_has_pending_edits(self, obj):
        return bool(
            obj.edited_at
            and obj.moderation_status == Testimony.ModerationStatus.PENDING
        )

    def get_title_diff(self, obj):
        if not obj.edited_at:
            return []
        return line_diff(obj.previous_title, obj.title)

    def get_story_diff(self, obj):
        if not obj.edited_at:
            return []
        return line_diff(obj.previous_story, obj.story)
