# Generated manually: rename families in place (keep IDs)
from django.db import migrations


def rename_families(apps, schema_editor):
    Family = apps.get_model('families', 'Family')
    updates = [
        ('agape', 'agape', 'Agape', 'Amber', '#D97706', 'Love in action', 'Agape Family reflects the unconditional love of Christ, building a community where every member is welcomed, loved, and discipled.'),
        ('gods-favor', "lords-favour", "Lord's Favour", 'Crimson', '#DC2626', 'Favored to flourish', "Lord's Favour Family celebrates the grace of God at work in everyday life and encourages members to walk in His favour and purpose."),
        ('faith', 'faith', 'Faith', 'Green', '#15803D', 'Rooted and built up in Him', 'Faith Family nurtures a Christ-centred faith through prayer, the Word, and fellowship, helping members grow strong in the Lord.'),
        ('jesus', 'triumphant', 'Triumphant', 'Blue', '#1D4ED8', 'Christ at the centre', 'Triumphant Family keeps Christ at the centre of everything, gathering to worship, serve, and reach others with the gospel.'),
    ]
    for old_slug, new_slug, name, color_name, color_hex, motto, desc in updates:
        Family.objects.filter(slug=old_slug).update(
            slug=new_slug,
            name=name,
            color_name=color_name,
            color_hex=color_hex,
            motto=motto,
            description=desc,
        )


def reverse_rename(apps, schema_editor):
    Family = apps.get_model('families', 'Family')
    slug_map = {
        'agape': 'agape',
        'lords-favour': 'gods-favor',
        'faith': 'faith',
        'triumphant': 'jesus',
    }
    for new_slug, old_slug in slug_map.items():
        Family.objects.filter(slug=new_slug).update(slug=old_slug)


class Migration(migrations.Migration):

    dependencies = [
        ('families', '0002_seed_families'),
    ]

    operations = [
        migrations.RunPython(rename_families, reverse_rename),
    ]
