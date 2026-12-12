from django.db import migrations

FAMILIES = [
    (
        "Agape Family",
        "agape",
        "Yellow",
        "#D97706",
        "Rooted in selfless love, hospitality, and care across every member of Christian Youth Fellowship.",
        "Love one another earnestly from a pure heart.",
    ),
    (
        "God's Favor Family",
        "gods-favor",
        "Red",
        "#DC2626",
        "Passionate in prayer, evangelism, and joyful outreach within AVMCC and the wider community.",
        "Surrounded by favor as with a shield.",
    ),
    (
        "Faith Family",
        "faith",
        "Green",
        "#15803D",
        "Growing deeply through disciplined Scripture study, mentorship, and steadfast spiritual growth.",
        "Walking by faith, rooted and built up in Christ.",
    ),
    (
        "Jesus Family",
        "jesus",
        "Blue",
        "#1D4ED8",
        "Centered on Christlike service, worship excellence, and united discipleship across generations.",
        "Looking unto Jesus, the author and finisher of our faith.",
    ),
]


def seed_families(apps, schema_editor):
    Family = apps.get_model("families", "Family")
    for name, slug, color_name, color_hex, description, motto in FAMILIES:
        Family.objects.get_or_create(
            slug=slug,
            defaults={
                "name": name,
                "color_name": color_name,
                "color_hex": color_hex,
                "description": description,
                "motto": motto,
            },
        )


def unseed_families(apps, schema_editor):
    Family = apps.get_model("families", "Family")
    Family.objects.filter(slug__in=[item[1] for item in FAMILIES]).delete()


class Migration(migrations.Migration):
    dependencies = [
        ("families", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_families, unseed_families),
    ]
