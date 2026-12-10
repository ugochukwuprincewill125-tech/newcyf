from django.test import TestCase
from rest_framework.test import APIClient
from apps.accounts.models import User
from .models import GameCategory, PuzzleGame, PuzzleQuestion


class GameScoringTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="player@cyf.org", username="player1", password="Password123!")
        cat = GameCategory.objects.create(name="Scripture", slug="scripture")
        self.puzzle = PuzzleGame.objects.create(title="Gospel Basics", category=cat, points_per_question=25, time_limit_seconds=180)
        self.q1 = PuzzleQuestion.objects.create(puzzle=self.puzzle, prompt="First book of the New Testament?", answer="MATTHEW")
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_server_side_score_validation(self):
        res = self.client.post(
            f"/api/v1/games/puzzles/{self.puzzle.id}/submit_attempt/",
            {"answers": [{"question_id": self.q1.id, "answer": "matthew"}], "elapsed_seconds": 30, "hints_used": 0, "score": 99999},
            format="json",
        )
        self.assertEqual(res.status_code, 201)
        # Server ignores forged client score 99999 and computes real score
        self.assertLess(res.data["score"], 100)
        self.assertEqual(res.data["correct"], 1)
