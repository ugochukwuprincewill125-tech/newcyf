from django.test import TestCase
from rest_framework.test import APIClient
from apps.accounts.models import User
from apps.members.models import MemberProfile
from .models import GameCategory, PuzzleGame, PuzzleQuestion, WordSearchGame, WordSearchWord


class GameScoringTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="player@cyf.org", username="player1", password="Password123!")
        MemberProfile.objects.create(user=self.user)
        cat, _ = GameCategory.objects.get_or_create(name="Scripture", slug="scripture")
        self.puzzle = PuzzleGame.objects.create(title="Gospel Basics", category=cat, points_per_question=25, time_limit_seconds=180)
        self.q1 = PuzzleQuestion.objects.create(puzzle=self.puzzle, prompt="First book of the New Testament?", answer="MATTHEW")
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_server_side_score_validation(self):
        session = self.client.post(f"/api/v1/games/puzzles/{self.puzzle.id}/start/", {})
        res = self.client.post(
            f"/api/v1/games/puzzles/{self.puzzle.id}/submit_attempt/",
            {
                "session_key": session.data["session_key"],
                "answers": [{"question_id": self.q1.id, "answer": "matthew"}],
                "elapsed_seconds": 30, "hints_used": 0, "score": 99999, "points": 99999,
            },
            format="json",
        )
        self.assertEqual(res.status_code, 201)
        self.assertLess(res.data["score"], 100)
        self.assertEqual(res.data["correct"], 1)
        self.assertEqual(res.data["points_awarded"], res.data["score"])
        self.assertTrue(res.data["is_personal_best"])

    def test_duplicate_answers_count_once_and_session_cannot_replay(self):
        session = self.client.post(f"/api/v1/games/puzzles/{self.puzzle.id}/start/", {})
        payload = {
            "session_key": session.data["session_key"],
            "answers": [
                {"question_id": self.q1.id, "answer": "MATTHEW"},
                {"question_id": self.q1.id, "answer": "MATTHEW"},
            ],
        }
        res = self.client.post(f"/api/v1/games/puzzles/{self.puzzle.id}/submit_attempt/", payload, format="json")
        self.assertEqual(res.data["correct"], 1)
        replay = self.client.post(f"/api/v1/games/puzzles/{self.puzzle.id}/submit_attempt/", payload, format="json")
        self.assertEqual(replay.status_code, 400)

    def test_points_only_award_for_personal_best(self):
        first = self.client.post(f"/api/v1/games/puzzles/{self.puzzle.id}/start/", {})
        self.client.post(
            f"/api/v1/games/puzzles/{self.puzzle.id}/submit_attempt/",
            {"session_key": first.data["session_key"], "answers": [{"question_id": self.q1.id, "answer": "matthew"}]},
            format="json",
        )
        second = self.client.post(f"/api/v1/games/puzzles/{self.puzzle.id}/start/", {})
        retry = self.client.post(
            f"/api/v1/games/puzzles/{self.puzzle.id}/submit_attempt/",
            {"session_key": second.data["session_key"], "answers": [{"question_id": self.q1.id, "answer": "matthew"}]},
            format="json",
        )
        self.assertEqual(retry.data["points_awarded"], 0)
        self.assertFalse(retry.data["is_personal_best"])
        self.assertEqual(MemberProfile.objects.get(user=self.user).points, 37)

    def test_hints_are_recorded_on_server_session(self):
        session = self.client.post(f"/api/v1/games/puzzles/{self.puzzle.id}/start/", {})
        hint = self.client.post(
            f"/api/v1/games/puzzles/{self.puzzle.id}/use-hint/",
            {"session_key": session.data["session_key"]},
            format="json",
        )
        self.assertEqual(hint.data["hints_used"], 1)
        res = self.client.post(
            f"/api/v1/games/puzzles/{self.puzzle.id}/submit_attempt/",
            {
                "session_key": session.data["session_key"],
                "answers": [{"question_id": self.q1.id, "answer": "MATTHEW"}],
                "hints_used": 0,
            },
            format="json",
        )
        self.assertEqual(res.data["score"], 32)

    def test_seed_migration_games_are_playable(self):
        self.assertTrue(PuzzleGame.objects.filter(difficulty="easy", is_published=True, questions__isnull=False).exists())
        self.assertTrue(PuzzleGame.objects.filter(difficulty="medium", is_published=True, questions__isnull=False).exists())
        self.assertTrue(WordSearchGame.objects.filter(difficulty="easy", is_published=True, words__isnull=False).exists())
        self.assertTrue(WordSearchGame.objects.filter(difficulty="medium", is_published=True, words__isnull=False).exists())


class GameAdminTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            email="admin@cyf.org", username="admin1", password="Password123!",
            role=User.Role.ADMIN, is_staff=True,
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.admin)
        self.game = PuzzleGame.objects.create(title="Editable Game", instructions="Old", difficulty="easy")

    def test_admin_can_edit_instructions_difficulty_and_publish(self):
        res = self.client.patch(
            f"/api/v1/games/puzzles/{self.game.id}/",
            {"instructions": "New instructions", "difficulty": "medium", "is_published": False},
            format="json",
        )
        self.assertEqual(res.status_code, 200)
        self.game.refresh_from_db()
        self.assertEqual(self.game.instructions, "New instructions")
        self.assertEqual(self.game.difficulty, "medium")
        self.assertFalse(self.game.is_published)


class SessionEnforcementTests(TestCase):
    def setUp(self):
        from apps.accounts.models import User
        from apps.members.models import MemberProfile
        self.user = User.objects.create_user(username='gm', email='gm@example.com', password='Pass12345!', role='member', is_approved=True)
        MemberProfile.objects.create(user=self.user)
        self.api = APIClient()
        self.api.force_authenticate(self.user)
        self.puzzle = PuzzleGame.objects.filter(is_published=True).first()
        self.word_game = WordSearchGame.objects.filter(is_published=True).first()

    def test_puzzle_submit_requires_a_started_session(self):
        question = self.puzzle.questions.first()
        res = self.api.post(f'/api/v1/games/puzzles/{self.puzzle.id}/submit/', {'answers': [{'question_id': question.id, 'answer': question.answer}], 'points': 99999}, format='json')
        self.assertEqual(res.status_code, 400)
        self.assertEqual(MemberProfile.objects.get(user=self.user).points, 0)

    def test_word_search_cannot_be_completed_instantly(self):
        start = self.api.post(f'/api/v1/games/word-searches/{self.word_game.id}/start/')
        words = [w.word for w in self.word_game.words.all()]
        res = self.api.post(f'/api/v1/games/word-searches/{self.word_game.id}/submit/', {'session_key': start.data['session_key'], 'found_words': words}, format='json')
        self.assertEqual(res.status_code, 400)
        self.assertEqual(MemberProfile.objects.get(user=self.user).points, 0)
