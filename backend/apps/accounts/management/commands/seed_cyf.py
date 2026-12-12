"""Idempotent seed data for the CYF AVMCC backend.

Run with::

    python manage.py seed_cyf

Only ``get_or_create`` style upserts are used, so executing the command
multiple times never duplicates rows. No admin user or password is created
here; create administrators with ``python manage.py createsuperuser`` or the
application's first-run bootstrap.
"""

from datetime import time

from django.core.management.base import BaseCommand
from django.db import transaction

from apps.attendance.models import ServiceType
from apps.families.models import Family
from apps.leadership.models import CurrentChaplain


FAMILIES = [
    {
        'name': 'Agape Family',
        'slug': 'agape-family',
        'color_name': 'Amber',
        'color_hex': '#D97706',
        'motto': 'Love in action',
        'description': (
            'Agape Family reflects the unconditional love of Christ, building a '
            'community where every member is welcomed, loved, and discipled.'
        ),
    },
    {
        'name': "God's Favor Family",
        'slug': 'gods-favor-family',
        'color_name': 'Crimson',
        'color_hex': '#DC2626',
        'motto': 'Favored to flourish',
        'description': (
            "God's Favor Family celebrates the grace of God at work in everyday "
            'life and encourages members to walk in His favour and purpose.'
        ),
    },
    {
        'name': 'Faith Family',
        'slug': 'faith-family',
        'color_name': 'Green',
        'color_hex': '#15803D',
        'motto': 'Rooted and built up in Him',
        'description': (
            'Faith Family nurtures a Christ-centred faith through prayer, the Word, '
            'and fellowship, helping members grow strong in the Lord.'
        ),
    },
    {
        'name': 'Jesus Family',
        'slug': 'jesus-family',
        'color_name': 'Blue',
        'color_hex': '#1D4ED8',
        'motto': 'Christ at the centre',
        'description': (
            'Jesus Family keeps Christ at the centre of everything, gathering to '
            'worship, serve, and reach others with the gospel.'
        ),
    },
]

SERVICE_TYPES = [
    {
        'name': 'Sunday Youth Fellowship',
        'default_day': 'Sunday',
        'default_time': time(9, 0),
        'description': 'Weekly Sunday gathering for worship, teaching, and fellowship.',
    },
    {
        'name': 'Midweek Bible Study',
        'default_day': 'Wednesday',
        'default_time': time(18, 0),
        'description': 'Midweek study of the Scriptures in small and large groups.',
    },
    {
        'name': 'Prayer & Revival Service',
        'default_day': 'Friday',
        'default_time': time(18, 30),
        'description': 'Corporate prayer and revival service to seek the Lord together.',
    },
    {
        'name': 'Leadership & Family Hangout',
        'default_day': 'Saturday',
        'default_time': time(16, 0),
        'description': 'Leadership development, family bonding, and community hangout.',
    },
]

CHAIRMAN_PLACEHOLDER = {
    'full_name': 'To be updated',
    'official_title': 'Chaplain, CYF AVMCC',
    'introduction': (
        'This profile is a placeholder for the current CYF AVMCC Chaplain. '
        'Update it from the admin dashboard once the office holder is confirmed.'
    ),
    'biography': (
        'Baseline placeholder profile. Historical leaders are managed separately '
        'in the Historical Leadership Record and are not affected by this entry.'
    ),
}


class Command(BaseCommand):
    help = 'Seed the four CYF families, default service types, and a chaplain placeholder.'

    @transaction.atomic
    def handle(self, *args, **options):
        created_families = 0
        for data in FAMILIES:
            _, created = Family.objects.get_or_create(
                slug=data['slug'],
                defaults={
                    'name': data['name'],
                    'color_name': data['color_name'],
                    'color_hex': data['color_hex'],
                    'motto': data['motto'],
                    'description': data['description'],
                },
            )
            created_families += int(created)

        created_services = 0
        for data in SERVICE_TYPES:
            _, created = ServiceType.objects.get_or_create(
                name=data['name'],
                defaults={
                    'default_day': data['default_day'],
                    'default_time': data['default_time'],
                    'description': data['description'],
                },
            )
            created_services += int(created)

        created_chaplain = 0
        if not CurrentChaplain.objects.exists():
            _, created = CurrentChaplain.objects.get_or_create(
                full_name=CHAIRMAN_PLACEHOLDER['full_name'],
                defaults={
                    'official_title': CHAIRMAN_PLACEHOLDER['official_title'],
                    'introduction': CHAIRMAN_PLACEHOLDER['introduction'],
                    'biography': CHAIRMAN_PLACEHOLDER['biography'],
                },
            )
            created_chaplain = int(created)

        self.stdout.write(
            self.style.SUCCESS(
                'seed_cyf complete: '
                f'{created_families} families created, '
                f'{created_services} service types created, '
                f'{created_chaplain} chaplain profile created.'
            )
        )
