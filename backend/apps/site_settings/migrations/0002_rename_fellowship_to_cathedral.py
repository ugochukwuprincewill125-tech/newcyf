from django.db import migrations, models


def rename_fellowship_forward(apps, schema_editor):
    SiteSettings = apps.get_model('site_settings', 'SiteSettings')
    for settings in SiteSettings.objects.all():
        if settings.fellowship_name and 'Christian Youth Fellowship' in settings.fellowship_name:
            settings.fellowship_name = settings.fellowship_name.replace(
                'Christian Youth Fellowship',
                'Cathedral Youth Fellowship',
            )
            settings.save(update_fields=['fellowship_name'])


def rename_fellowship_reverse(apps, schema_editor):
    SiteSettings = apps.get_model('site_settings', 'SiteSettings')
    for settings in SiteSettings.objects.all():
        if settings.fellowship_name and 'Cathedral Youth Fellowship' in settings.fellowship_name:
            settings.fellowship_name = settings.fellowship_name.replace(
                'Cathedral Youth Fellowship',
                'Christian Youth Fellowship',
            )
            settings.save(update_fields=['fellowship_name'])


class Migration(migrations.Migration):

    dependencies = [
        ('site_settings', '0001_initial'),
    ]

    operations = [
        migrations.AlterField(
            model_name='sitesettings',
            name='fellowship_name',
            field=models.CharField(default='Cathedral Youth Fellowship', max_length=160),
        ),
        migrations.RunPython(rename_fellowship_forward, rename_fellowship_reverse),
    ]
