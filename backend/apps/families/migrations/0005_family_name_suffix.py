from django.db import migrations

NAMES = {
    'agape': 'Agape Family',
    'lords-favour': "Lord's Favour Family",
    'triumphant': 'Triumphant Family',
    'faith': 'Faith Family',
}


def add_suffix(apps, schema_editor):
    Family = apps.get_model('families', 'Family')
    for slug, name in NAMES.items():
        Family.objects.filter(slug=slug).update(name=name)


def noop(apps, schema_editor):
    pass


class Migration(migrations.Migration):
    dependencies = [('families', '0004_family_months_and_official_colours')]
    operations = [migrations.RunPython(add_suffix, noop)]
