from rest_framework import serializers
from .models import ContactMessage


class ContactMessageCreateSerializer(serializers.ModelSerializer):
    website = serializers.CharField(required=False, allow_blank=True, write_only=True)

    class Meta:
        model = ContactMessage
        fields = ['id', 'name', 'email', 'subject', 'message', 'website', 'created_at']
        read_only_fields = ['id', 'created_at']

    def validate(self, attrs):
        attrs.pop('website', None)
        attrs['name'] = str(attrs.get('name', '')).strip()
        attrs['email'] = str(attrs.get('email', '')).strip().lower()
        attrs['subject'] = str(attrs.get('subject', '')).strip()
        attrs['message'] = str(attrs.get('message', '')).strip()
        if len(attrs['name']) < 2:
            raise serializers.ValidationError({'name': 'Enter your full name.'})
        if len(attrs['subject']) < 3:
            raise serializers.ValidationError({'subject': 'Enter a subject.'})
        if len(attrs['message']) < 10:
            raise serializers.ValidationError({'message': 'Write at least 10 characters.'})
        return attrs


class ContactMessageAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ['id', 'name', 'email', 'subject', 'message', 'is_read', 'is_archived', 'is_deleted', 'created_at', 'read_at', 'deleted_at']
        read_only_fields = fields
