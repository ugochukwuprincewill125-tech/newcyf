from django.db import migrations

DEFAULT_SERVICE_TYPES = [
    "Sunday Service",
    "Midweek Service",
    "Prayer Meeting",
    "Special Program",
]


def seed_service_types(apps, schema_editor):
    ServiceType = apps.get_model("attendance", "ServiceType")
    for name in DEFAULT_SERVICE_TYPES:
        ServiceType.objects.get_or_create(name=name)


def remove_default_service_types(apps, schema_editor):
    ServiceType = apps.get_model("attendance", "ServiceType")
    ServiceType.objects.filter(name__in=DEFAULT_SERVICE_TYPES).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("attendance", "0002_attendancesession_check_in_code"),
    ]

    operations = [
        migrations.RunPython(seed_service_types, remove_default_service_types),
    ]
