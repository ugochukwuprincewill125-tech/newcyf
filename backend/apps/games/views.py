import uuid
from datetime import timedelta

from django.db import transaction
from django.db.models import F, Max, Q
from django.utils import timezone
from rest_framework import permissions, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from apps.accounts.permissions import IsContentEditor, IsApprovedMember, is_content_editor
from apps.members.models import MemberProfile
from apps.notifications.services import notify_users
from apps.notifications.services import notify_newly_published
from .models import Achievement, GameResult, GameSession, MemberAchievement, PuzzleGame, PuzzleQuestion, WordSearchGame, WordSearchWord


def compute_puzzle_score(puzzle, answers, elapsed_seconds, hints_used):
    questions = {q.id: q.answer.strip().upper() for q in puzzle.questions.all()}
    counted = {}
    for item in answers if isinstance(answers, list) else []:
        try:
            qid = int(item.get('question_id') or 0)
        except (TypeError, ValueError):
            continue
        if qid not in questions or qid in counted:
            continue
        counted[qid] = str(item.get('answer', '')).strip().upper()
    correct = 0
    evaluation = []
    for qid in questions:
        ok = qid in counted and counted[qid] == questions[qid]
        if ok:
            correct += 1
        evaluation.append({'question_id': qid, 'correct': ok})
    base = correct * puzzle.points_per_question
    speed_bonus = max(0, (puzzle.time_limit_seconds - int(elapsed_seconds)) // 15) if correct == len(questions) and questions else 0
    penalty = int(hints_used) * 5
    return max(0, base + speed_bonus - penalty), correct, len(questions), evaluation


def _server_elapsed_seconds(session):
    started = session.started_at
    if started is None:
        return 0
    elapsed = (timezone.now() - started).total_seconds()
    return min(max(0, int(elapsed)), 86400)


def _start_session(request, game_type, game_id):
    return GameSession.objects.create(user=request.user, game_type=game_type, game_id=game_id)


def _session_or_legacy(request, game_type, game_id, time_limit_seconds):
    # A score can only be submitted for a session the server started for this member.
    # (The old "no session" fallback let API callers skip the server-side checks.)
    return _claim_session(request, game_type, game_id)


def _claim_session(request, game_type, game_id):
    token = str(request.data.get('session_key') or '').strip()
    if not token:
        raise ValidationError({'session_key': 'Start the game before submitting a score.'})
    try:
        uuid.UUID(token)
    except (TypeError, ValueError):
        raise ValidationError({'session_key': 'Invalid game session.'})
    session = (
        GameSession.objects.select_for_update()
        .filter(token=token, user=request.user, game_type=game_type, game_id=game_id, completed_at__isnull=True)
        .first()
    )
    if not session:
        raise ValidationError({'session_key': 'Game session is unavailable or already completed.'})
    return session


def _award_personal_best(user, game_type, game_id, score):
    previous = GameResult.objects.filter(
        user=user, game_type=game_type, game_id=game_id,
    ).aggregate(best=Max('calculated_score'))['best'] or 0
    points_awarded = max(0, score - previous)
    if points_awarded:
        MemberProfile.objects.filter(user=user).update(points=F('points') + points_awarded)
        award_achievements(user)
    return previous, points_awarded


def award_achievements(user):
    """Give the member every achievement whose points threshold their verified points have reached."""
    points = MemberProfile.objects.filter(user=user).values_list('points', flat=True).first() or 0
    earned_ids = set(MemberAchievement.objects.filter(user=user).values_list('achievement_id', flat=True))
    new = []
    for achievement in Achievement.objects.filter(points_threshold__lte=points).exclude(id__in=earned_ids):
        _, created = MemberAchievement.objects.get_or_create(user=user, achievement=achievement)
        if created:
            new.append(achievement)
    if new:
        notify_users([user], 'game', 'Achievement unlocked', ', '.join(a.name for a in new), '/dashboard/games')
    return new


def _finish_result(user, family, game_type, game_id, session, score, correct, total, elapsed):
    previous, points_awarded = _award_personal_best(user, game_type, game_id, score)
    return GameResult.objects.create(
        session=session, user=user, family=family, game_type=game_type, game_id=game_id,
        correct_count=correct, total_items=total, elapsed_seconds=elapsed,
        hints_used=session.hints_used, calculated_score=score, points_awarded=points_awarded,
        previous_best_score=previous, is_personal_best=points_awarded > 0,
    )


class PuzzleGameSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    questions = serializers.SerializerMethodField()
    class Meta:
        model = PuzzleGame
        fields = ['id','title','category','category_name','difficulty','instructions','time_limit_seconds','points_per_question','is_published','questions']
    def get_questions(self, obj):
        return [{'id':q.id,'prompt':q.prompt,'answer_length':len(q.answer),'hint':q.hint,'scripture_reference':q.scripture_reference} for q in obj.questions.all()]


class WordSearchGameSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    words = serializers.SerializerMethodField()
    class Meta:
        model = WordSearchGame
        fields = ['id','title','category','category_name','difficulty','grid_size','allow_backward','instructions','time_limit_seconds','points_per_word','is_published','words']
    def get_words(self, obj):
        return [{'id':w.id,'word':w.word.upper(),'clue':w.clue} for w in obj.words.all()]


class PuzzleGameViewSet(viewsets.ModelViewSet):
    queryset = PuzzleGame.objects.prefetch_related('questions').select_related('category').all()
    serializer_class = PuzzleGameSerializer
    pagination_class = None

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'start', 'submit_attempt', 'submit', 'use_hint']:
            return [IsApprovedMember()]
        return [IsContentEditor()]

    def get_queryset(self):
        queryset = super().get_queryset()
        if self.action in ['list', 'retrieve', 'start'] and not is_content_editor(self.request.user):
            queryset = queryset.filter(is_published=True)
        return queryset

    def perform_create(self, serializer):
        puzzle = serializer.save()
        notify_newly_published(
            False, puzzle, 'game',
            f"New puzzle: {puzzle.title[:120]}",
            f"{puzzle.title} is ready to play.",
            '/dashboard/games',
        )

    def perform_update(self, serializer):
        was_published = serializer.instance.is_published
        puzzle = serializer.save()
        notify_newly_published(
            was_published, puzzle, 'game',
            f"New puzzle: {puzzle.title[:120]}",
            f"{puzzle.title} is ready to play.",
            '/dashboard/games',
        )

    @action(detail=True, methods=['post'], url_path='start')
    def start(self, request, pk=None):
        puzzle = self.get_object()
        session = _start_session(request, 'puzzle', puzzle.id)
        return Response({
            'session_key': str(session.token),
            'started_at': session.started_at,
            'time_limit_seconds': puzzle.time_limit_seconds,
        }, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='use-hint')
    def use_hint(self, request, pk=None):
        puzzle = self.get_object()
        with transaction.atomic():
            session = _claim_session(request, 'puzzle', puzzle.id)
            session.hints_used += 1
            session.save(update_fields=['hints_used'])
        return Response({'hints_used': session.hints_used})

    @action(detail=True, methods=['post'], url_path='submit_attempt')
    def submit_attempt(self, request, pk=None):
        puzzle = self.get_object()
        with transaction.atomic():
            session = _session_or_legacy(request, 'puzzle', puzzle.id, puzzle.time_limit_seconds)
            elapsed = _server_elapsed_seconds(session)
            score, correct, total, evaluation = compute_puzzle_score(
                puzzle, request.data.get('answers', []), elapsed, session.hints_used,
            )
            family = getattr(getattr(request.user, 'profile', None), 'family', None)
            result = _finish_result(
                request.user, family, 'puzzle', puzzle.id, session,
                score, correct, total, elapsed,
            )
            session.completed_at = timezone.now()
            session.save(update_fields=['completed_at'])
        return Response({
            'score': score,
            'correct': correct,
            'total': total,
            'result_id': result.id,
            'evaluation': evaluation,
            'elapsed_seconds': elapsed,
            'points_awarded': result.points_awarded,
            'previous_best_score': result.previous_best_score,
            'is_personal_best': result.is_personal_best,
        }, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='submit')
    def submit(self, request, pk=None):
        return self.submit_attempt(request, pk=pk)


class WordSearchGameViewSet(viewsets.ModelViewSet):
    queryset = WordSearchGame.objects.prefetch_related('words').select_related('category').all()
    serializer_class = WordSearchGameSerializer
    pagination_class = None

    def get_permissions(self):
        if self.action in ['list', 'retrieve', 'start', 'submit_attempt', 'submit', 'use_hint']:
            return [IsApprovedMember()]
        return [IsContentEditor()]

    def get_queryset(self):
        queryset = super().get_queryset()
        if self.action in ['list', 'retrieve', 'start'] and not is_content_editor(self.request.user):
            queryset = queryset.filter(is_published=True)
        return queryset

    def perform_create(self, serializer):
        game = serializer.save()
        notify_newly_published(
            False, game, 'game',
            f"New word search: {game.title[:120]}",
            f"{game.title} is ready to play.",
            '/dashboard/games',
        )

    def perform_update(self, serializer):
        was_published = serializer.instance.is_published
        game = serializer.save()
        notify_newly_published(
            was_published, game, 'game',
            f"New word search: {game.title[:120]}",
            f"{game.title} is ready to play.",
            '/dashboard/games',
        )

    @action(detail=True, methods=['post'], url_path='start')
    def start(self, request, pk=None):
        game = self.get_object()
        session = _start_session(request, 'word_search', game.id)
        return Response({
            'session_key': str(session.token),
            'started_at': session.started_at,
            'time_limit_seconds': game.time_limit_seconds,
        }, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='use-hint')
    def use_hint(self, request, pk=None):
        game = self.get_object()
        with transaction.atomic():
            session = _claim_session(request, 'word_search', game.id)
            session.hints_used += 1
            session.save(update_fields=['hints_used'])
        return Response({'hints_used': session.hints_used})

    @action(detail=True, methods=['post'], url_path='submit_attempt')
    def submit_attempt(self, request, pk=None):
        game = self.get_object()
        with transaction.atomic():
            session = _session_or_legacy(request, 'word_search', game.id, game.time_limit_seconds)
            found_words = {str(w).strip().upper() for w in request.data.get('found_words', []) if str(w).strip()}
            valid_words = {w.word.strip().upper() for w in game.words.all()}
            matched = len(found_words & valid_words)
            elapsed = _server_elapsed_seconds(session)
            # The words are visible to the browser, so a script could post them all at once.
            # Reject solves faster than a person could plausibly find the words.
            minimum_seconds = max(10, 3 * len(valid_words))
            if matched and elapsed < minimum_seconds:
                raise ValidationError({'detail': 'That was completed too quickly to be verified. Please play the game properly.'})
            bonus = max(0, (game.time_limit_seconds - elapsed) // 20) if matched == len(valid_words) and valid_words else 0
            score = max(0, matched * game.points_per_word + bonus - session.hints_used * 5)
            family = getattr(getattr(request.user, 'profile', None), 'family', None)
            result = _finish_result(
                request.user, family, 'word_search', game.id, session,
                score, matched, len(valid_words), elapsed,
            )
            session.completed_at = timezone.now()
            session.save(update_fields=['completed_at'])
        return Response({
            'score': score,
            'correct': matched,
            'total': len(valid_words),
            'result_id': result.id,
            'elapsed_seconds': elapsed,
            'points_awarded': result.points_awarded,
            'previous_best_score': result.previous_best_score,
            'is_personal_best': result.is_personal_best,
        }, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='submit')
    def submit(self, request, pk=None):
        return self.submit_attempt(request, pk=pk)


from rest_framework.views import APIView
from django.db.models import Count, Sum, F
class LeaderboardView(APIView):
    permission_classes = [IsApprovedMember]
    def get(self, request):
        from apps.families.models import Family
        families = []
        for f in Family.objects.annotate(member_count=Count('members', distinct=True), total_points=Sum('members__points')).order_by('-total_points','-member_count'):
            families.append({'name':f.name,'slug':f.slug,'color_hex':f.color_hex,'member_count':f.member_count,'total_points': f.total_points or 0})
        members = []
        for p in MemberProfile.objects.select_related('user','family').order_by('-points','user__first_name')[:20]:
            members.append({'full_name': p.user.get_full_name() or p.user.username, 'family_name': p.family.name if p.family else None, 'points': p.points})
        recent = []
        for r in GameResult.objects.select_related('user').order_by('-created_at')[:10]:
            title = PuzzleGame.objects.filter(id=r.game_id).values_list('title', flat=True).first() if r.game_type=='puzzle' else WordSearchGame.objects.filter(id=r.game_id).values_list('title', flat=True).first()
            recent.append({'id':r.id,'game_title': title or r.game_type.replace('_',' ').title(), 'full_name': r.user.get_full_name() or r.user.username, 'calculated_score': r.calculated_score, 'created_at': r.created_at.isoformat() if r.created_at else ''})
        return Response({'families':families,'top_members':members,'recent_results':recent})


class AchievementSerializer(serializers.ModelSerializer):
    earned = serializers.SerializerMethodField()
    earned_at = serializers.SerializerMethodField()
    earned_count = serializers.SerializerMethodField()

    class Meta:
        model = Achievement
        fields = ['id', 'name', 'description', 'points_threshold', 'earned', 'earned_at', 'earned_count']

    def _mine(self, obj):
        user = getattr(self.context.get('request'), 'user', None)
        if not user or not user.is_authenticated:
            return None
        cache = self.context.setdefault('_mine_cache', {})
        if user.id not in cache:
            cache[user.id] = {m.achievement_id: m.earned_at for m in MemberAchievement.objects.filter(user=user)}
        return cache[user.id].get(obj.id)

    def get_earned(self, obj):
        return self._mine(obj) is not None

    def get_earned_at(self, obj):
        return self._mine(obj)

    def get_earned_count(self, obj):
        user = getattr(self.context.get('request'), 'user', None)
        if not is_content_editor(user):
            return None
        return MemberAchievement.objects.filter(achievement=obj).count()


class AchievementViewSet(viewsets.ModelViewSet):
    """Members see achievements and which they earned; content editors manage them."""

    queryset = Achievement.objects.order_by('points_threshold', 'name')
    serializer_class = AchievementSerializer
    pagination_class = None

    def get_permissions(self):
        return [IsApprovedMember()] if self.action in ['list', 'retrieve'] else [IsContentEditor()]

    def _award_everyone(self, achievement):
        for profile in MemberProfile.objects.filter(points__gte=achievement.points_threshold).select_related('user'):
            _, created = MemberAchievement.objects.get_or_create(user=profile.user, achievement=achievement)
            if created:
                notify_users([profile.user], 'game', 'Achievement unlocked', achievement.name, '/dashboard/games')

    def perform_create(self, serializer):
        achievement = serializer.save()
        self._award_everyone(achievement)

    def perform_update(self, serializer):
        achievement = serializer.save()
        self._award_everyone(achievement)

