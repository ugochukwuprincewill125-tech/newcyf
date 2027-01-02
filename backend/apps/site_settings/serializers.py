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

    def to_representation(self, instance):
        data = super().to_representation(instance)
        name = data.get('fellowship_name') or ''
        if 'christian youth fellowship' in name.lower():
            import re
            data['fellowship_name'] = re.sub(
                r'christian youth fellowship',
                'Cathedral Youth Fellowship',
                name,
                flags=re.IGNORECASE,
            )
        return data
