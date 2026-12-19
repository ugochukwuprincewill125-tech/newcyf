from django.db import migrations


PUZZLE_GAMES = [
    {
        'title': 'Easy Bible Basics',
        'difficulty': 'easy',
        'instructions': 'Answer each clue. Tap Hint if you need help, then submit for server verification.',
        'questions': [
            ('Who built the ark?', 'NOAH', 'Genesis 6', 'The first book of the Bible'),
            ('How many days did Jonah spend in the fish?', 'THREE', 'Jonah 1', 'A three-day journey'),
        ],
    },
    {
        'title': 'Medium Bible Basics',
        'difficulty': 'medium',
        'instructions': 'Read each clue carefully and give the full answer before submitting.',
        'questions': [
            ('Which disciple denied Jesus three times?', 'PETER', 'Matthew 26', 'His name means rock'),
            ('What is the last book of the Bible?', 'REVELATION', 'Revelation 22', 'A book of visions'),
            ('Who wrote most of the Psalms?', 'DAVID', 'Psalm 23', 'A shepherd and king'),
        ],
    },
]

WORD_SEARCH_GAMES = [
    {
        'title': 'Easy Faith Words',
        'difficulty': 'easy',
        'instructions': 'Drag from the first letter to the last letter of each word. Find every word to finish.',
        'words': [('FAITH', 'Trust in God'), ('HOPE', 'Confident expectation'), ('LOVE', 'God is love'), ('GRACE', 'Unmerited favour')],
    },
    {
        'title': 'Medium Faith Words',
        'difficulty': 'medium',
        'instructions': 'Find all eight words. Words may run forwards, backwards, or diagonally.',
        'words': [
            ('PRAYER', 'Talking with God'), ('PRAISE', 'Giving honour to God'),
            ('SCRIPTURE', 'The Word of God'), ('WORSHIP', 'Honouring God'),
            ('SPIRIT', 'The Holy Spirit'), ('SERVANT', 'One who serves'),
            ('COVENANT', 'A sacred promise'), ('DISCIPLE', 'A follower of Jesus'),
        ],
    },
]


def seed_games(apps, schema_editor):
    GameCategory = apps.get_model('games', 'GameCategory')
    PuzzleGame = apps.get_model('games', 'PuzzleGame')
    PuzzleQuestion = apps.get_model('games', 'PuzzleQuestion')
    WordSearchGame = apps.get_model('games', 'WordSearchGame')
    WordSearchWord = apps.get_model('games', 'WordSearchWord')

    category, _ = GameCategory.objects.get_or_create(
        slug='scripture',
        defaults={'name': 'Scripture'},
    )

    for spec in PUZZLE_GAMES:
        game, created = PuzzleGame.objects.get_or_create(
            title=spec['title'],
            defaults={
                'category': category,
                'difficulty': spec['difficulty'],
                'instructions': spec['instructions'],
                'time_limit_seconds': 180 if spec['difficulty'] == 'easy' else 240,
                'points_per_question': 25,
                'is_published': True,
            },
        )
        if not created:
            continue
        for prompt, answer, reference, hint in spec['questions']:
            PuzzleQuestion.objects.create(
                puzzle=game, prompt=prompt, answer=answer,
                scripture_reference=reference, hint=hint,
            )

    for spec in WORD_SEARCH_GAMES:
        game, created = WordSearchGame.objects.get_or_create(
            title=spec['title'],
            defaults={
                'category': category,
                'difficulty': spec['difficulty'],
                'instructions': spec['instructions'],
                'grid_size': 10 if spec['difficulty'] == 'easy' else 12,
                'allow_backward': spec['difficulty'] == 'medium',
                'time_limit_seconds': 240 if spec['difficulty'] == 'easy' else 300,
                'points_per_word': 20,
                'is_published': True,
            },
        )
        if not created:
            continue
        for word, clue in spec['words']:
            WordSearchWord.objects.create(game=game, word=word, clue=clue)


class Migration(migrations.Migration):

    dependencies = [
        ('games', '0002_game_admin_and_server_sessions'),
    ]

    operations = [
        migrations.RunPython(seed_games, migrations.RunPython.noop),
    ]
