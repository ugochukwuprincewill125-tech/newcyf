import uuid

from django.db import migrations, models


def assign_game_session_tokens(apps, schema_editor):
    GameSession = apps.get_model('games', 'GameSession')
    for session in GameSession.objects.filter(token__isnull=True).iterator():
        session.token = uuid.uuid4()
        session.save(update_fields=['token'])


class Migration(migrations.Migration):

    dependencies = [
        ('games', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='puzzlegame',
            name='instructions',
            field=models.TextField(blank=True, default=''),
        ),
        migrations.AddField(
            model_name='wordsearchgame',
            name='instructions',
            field=models.TextField(blank=True, default=''),
        ),
        migrations.AddField(
            model_name='gamesession',
            name='hints_used',
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.AddField(
            model_name='gamesession',
            name='token',
            field=models.UUIDField(blank=True, editable=False, null=True),
        ),
        migrations.RunPython(assign_game_session_tokens, migrations.RunPython.noop),
        migrations.AlterField(
            model_name='gamesession',
            name='token',
            field=models.UUIDField(default=uuid.uuid4, editable=False, unique=True),
        ),
        migrations.AddField(
            model_name='gameresult',
            name='points_awarded',
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.AddField(
            model_name='gameresult',
            name='previous_best_score',
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.AddField(
            model_name='gameresult',
            name='is_personal_best',
            field=models.BooleanField(default=False),
        ),
    ]
