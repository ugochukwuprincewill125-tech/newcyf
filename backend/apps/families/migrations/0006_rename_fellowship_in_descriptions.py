from django.db import migrations


def rename_fellowship_forward(apps, schema_editor):
    Family = apps.get_model('families', 'Family')
    for fam in Family.objects.all():
        if fam.description and 'Christian Youth Fellowship' in fam.description:
            fam.description = fam.description.replace(
                'Christian Youth Fellowship',
                'Cathedral Youth Fellowship',
            )
            fam.save(update_fields=['description'])


def rename_fellowship_reverse(apps, schema_editor):
    Family = apps.get_model('families', 'Family')
    for fam in Family.objects.all():
        if fam.description and 'Cathedral Youth Fellowship' in fam.description:
            fam.description = fam.description.replace(
                'Cathedral Youth Fellowship',
                'Christian Youth Fellowship',
            )
            fam.save(update_fields=['description'])


class Migration(migrations.Migration):

    dependencies = [
        ('families', '0005_family_name_suffix'),
    ]

    operations = [
        migrations.RunPython(rename_fellowship_forward, rename_fellowship_reverse),
    ]
