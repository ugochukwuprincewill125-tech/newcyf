from rest_framework import serializers
from .models import SiteSettings


class SiteSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = SiteSettings
        fields = [
            'id',
            'church_name',
            'fellowship_name',
            'tagline',
            'service_times',
            'venue',
            'contact_email',
            'contact_phone',
            'address',
            'facebook_url',
            'instagram_url',
            'youtube_url',
            'updated_at',
        ]
        read_only_fields = ['id', 'updated_at']
