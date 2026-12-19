import uuid

from django.conf import settings
from django.db import models


class GameCategory(models.Model):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(unique=True)


class PuzzleGame(models.Model):
    class Difficulty(models.TextChoices):
        EASY = "easy", "Easy"
        MEDIUM = "medium", "Medium"
        HARD = "hard", "Hard"

    title = models.CharField(max_length=180)
    category = models.ForeignKey(GameCategory, on_delete=models.SET_NULL, null=True, related_name="puzzles")
    difficulty = models.CharField(max_length=16, choices=Difficulty.choices, default=Difficulty.EASY)
    instructions = models.TextField(blank=True, default="")
    time_limit_seconds = models.PositiveIntegerField(default=180)
    points_per_question = models.PositiveIntegerField(default=25)
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)


class PuzzleQuestion(models.Model):
    puzzle = models.ForeignKey(PuzzleGame, on_delete=models.CASCADE, related_name="questions")
    prompt = models.TextField()
    answer = models.CharField(max_length=120)
    hint = models.CharField(max_length=255, blank=True)
    scripture_reference = models.CharField(max_length=120, blank=True)


class WordSearchGame(models.Model):
    title = models.CharField(max_length=180)
    category = models.ForeignKey(GameCategory, on_delete=models.SET_NULL, null=True, related_name="word_searches")
    difficulty = models.CharField(max_length=16, choices=PuzzleGame.Difficulty.choices, default=PuzzleGame.Difficulty.EASY)
    grid_size = models.PositiveIntegerField(default=12)
    allow_backward = models.BooleanField(default=True)
    instructions = models.TextField(blank=True, default="")
    time_limit_seconds = models.PositiveIntegerField(default=240)
    points_per_word = models.PositiveIntegerField(default=20)
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)


class WordSearchWord(models.Model):
    game = models.ForeignKey(WordSearchGame, on_delete=models.CASCADE, related_name="words")
    word = models.CharField(max_length=32)
    clue = models.CharField(max_length=200, blank=True)


class GameSession(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="game_sessions")
    game_type = models.CharField(max_length=24)  # puzzle | word_search
    game_id = models.PositiveIntegerField()
    token = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    hints_used = models.PositiveIntegerField(default=0)
    started_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)


class GameResult(models.Model):
    session = models.OneToOneField(GameSession, on_delete=models.CASCADE, related_name="result")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="game_results")
    family = models.ForeignKey("families.Family", on_delete=models.SET_NULL, null=True, blank=True)
    game_type = models.CharField(max_length=24)
    game_id = models.PositiveIntegerField()
    correct_count = models.PositiveIntegerField(default=0)
    total_items = models.PositiveIntegerField(default=0)
    elapsed_seconds = models.PositiveIntegerField(default=0)
    hints_used = models.PositiveIntegerField(default=0)
    calculated_score = models.PositiveIntegerField(default=0)
    points_awarded = models.PositiveIntegerField(default=0)
    previous_best_score = models.PositiveIntegerField(default=0)
    is_personal_best = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)


class Achievement(models.Model):
    name = models.CharField(max_length=120)
    description = models.CharField(max_length=255)
    points_threshold = models.PositiveIntegerField(default=100)


class MemberAchievement(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="achievements")
    achievement = models.ForeignKey(Achievement, on_delete=models.CASCADE)
    earned_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [("user", "achievement")]
