from django.db.models import F
from django.utils import timezone
from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.accounts.permissions import IsAdminRole, IsApprovedMember
from apps.members.models import MemberProfile
from .models import Achievement, GameCategory, GameResult, GameSession, MemberAchievement, PuzzleGame, WordSearchGame


def compute_puzzle_score(puzzle: PuzzleGame, answers: list[dict], elapsed_seconds: int, hints_used: int) -> tuple[int, int, int]:
    questions = {q.id: q.answer.strip().upper() for q in puzzle.questions.all()}
    correct = 0
    for item in answers:
        qid = item.get("question_id")
        guess = str(item.get("answer", "")).strip().upper()
        if qid in questions and guess == questions[qid]:
            correct += 1
    base = correct * puzzle.points_per_question
    speed_bonus = max(0, (puzzle.time_limit_seconds - elapsed_seconds) // 15) if correct == len(questions) else 0
    penalty = hints_used * 5
    return max(0, base + speed_bonus - penalty), correct, len(questions)


class PuzzleGameSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    questions = serializers.SerializerMethodField()

    class Meta:
        model = PuzzleGame
        fields = ["id", "title", "category", "category_name", "difficulty", "time_limit_seconds", "points_per_question", "is_published", "questions"]

    def get_questions(self, obj):
        # Never leak answers before submission; return masked letter lengths and hints
        return [
            {
                "id": q.id,
                "prompt": q.prompt,
                "answer_length": len(q.answer),
                "hint": q.hint,
                "scripture_reference": q.scripture_reference,
            }
            for q in obj.questions.all()
        ]


class WordSearchGameSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    words = serializers.SerializerMethodField()

    class Meta:
        model = WordSearchGame
        fields = ["id", "title", "category", "category_name", "difficulty", "grid_size", "allow_backward", "time_limit_seconds", "points_per_word", "is_published", "words"]

    def get_words(self, obj):
        return [{"id": w.id, "word": w.word.upper(), "clue": w.clue} for w in obj.words.all()]


class PuzzleGameViewSet(viewsets.ModelViewSet):
    queryset = PuzzleGame.objects.prefetch_related("questions").select_related("category").all()
    serializer_class = PuzzleGameSerializer

    def get_permissions(self):
        if self.action in ["list", "retrieve", "submit_attempt"]:
            return [IsApprovedMember()]
        return [IsAdminRole()]

    @action(detail=True, methods=["post"])
    def submit_attempt(self, request, pk=None):
        puzzle = self.get_object()
        answers = request.data.get("answers", [])
        elapsed = max(0, int(request.data.get("elapsed_seconds", 0)))
        hints_used = max(0, int(request.data.get("hints_used", 0)))
        score, correct, total = compute_puzzle_score(puzzle, answers, elapsed, hints_used)
        session = GameSession.objects.create(user=request.user, game_type="puzzle", game_id=puzzle.id, completed_at=timezone.now())
        family = getattr(getattr(request.user, "profile", None), "family", None)
        result = GameResult.objects.create(
            session=session,
            user=request.user,
            family=family,
            game_type="puzzle",
            game_id=puzzle.id,
            correct_count=correct,
            total_items=total,
            elapsed_seconds=elapsed,
            hints_used=hints_used,
            calculated_score=score,
        )
        MemberProfile.objects.filter(user=request.user).update(points=F("points") + score)
        return Response({"score": score, "correct": correct, "total": total, "result_id": result.id}, status=status.HTTP_201_CREATED)


class WordSearchGameViewSet(viewsets.ModelViewSet):
    queryset = WordSearchGame.objects.prefetch_related("words").select_related("category").all()
    serializer_class = WordSearchGameSerializer

    def get_permissions(self):
        if self.action in ["list", "retrieve", "submit_attempt"]:
            return [IsApprovedMember()]
        return [IsAdminRole()]

    @action(detail=True, methods=["post"])
    def submit_attempt(self, request, pk=None):
        game = self.get_object()
        found_words = {str(w).strip().upper() for w in request.data.get("found_words", [])}
        valid_words = {w.word.strip().upper() for w in game.words.all()}
        matched = len(found_words & valid_words)
        elapsed = max(0, int(request.data.get("elapsed_seconds", 0)))
        hints_used = max(0, int(request.data.get("hints_used", 0)))
        bonus = max(0, (game.time_limit_seconds - elapsed) // 20) if matched == len(valid_words) and valid_words else 0
        score = max(0, matched * game.points_per_word + bonus - hints_used * 5)
        session = GameSession.objects.create(user=request.user, game_type="word_search", game_id=game.id, completed_at=timezone.now())
        family = getattr(getattr(request.user, "profile", None), "family", None)
        result = GameResult.objects.create(
            session=session,
            user=request.user,
            family=family,
            game_type="word_search",
            game_id=game.id,
            correct_count=matched,
            total_items=len(valid_words),
            elapsed_seconds=elapsed,
            hints_used=hints_used,
            calculated_score=score,
        )
        MemberProfile.objects.filter(user=request.user).update(points=F("points") + score)
        return Response({"score": score, "correct": matched, "total": len(valid_words), "result_id": result.id}, status=status.HTTP_201_CREATED)
