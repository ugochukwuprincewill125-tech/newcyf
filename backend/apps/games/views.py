from django.db.models import Q
from django.utils import timezone
from rest_framework import permissions, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.accounts.permissions import IsApprovedMember, IsAdminRole
from apps.members.models import MemberProfile
from .models import PuzzleGame, PuzzleQuestion, WordSearchGame, WordSearchWord, GameSession, GameResult


def compute_puzzle_score(puzzle, answers, elapsed_seconds, hints_used):
    questions = {q.id: q.answer.strip().upper() for q in puzzle.questions.all()}
    correct = 0
    evaluation = []
    for item in answers:
        qid = int(item.get('question_id') or 0)
        guess = str(item.get('answer', '')).strip().upper()
        ok = qid in questions and guess == questions[qid]
        if ok:
            correct += 1
        evaluation.append({'question_id': qid, 'correct': ok})
    base = correct * puzzle.points_per_question
    speed_bonus = max(0, (puzzle.time_limit_seconds - int(elapsed_seconds)) // 15) if correct == len(questions) and questions else 0
    penalty = int(hints_used) * 5
    return max(0, base + speed_bonus - penalty), correct, len(questions), evaluation


class PuzzleGameSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    questions = serializers.SerializerMethodField()
    class Meta:
        model = PuzzleGame
        fields = ['id','title','category','category_name','difficulty','time_limit_seconds','points_per_question','is_published','questions']
    def get_questions(self, obj):
        return [{'id':q.id,'prompt':q.prompt,'answer_length':len(q.answer),'hint':q.hint,'scripture_reference':q.scripture_reference} for q in obj.questions.all()]


class WordSearchGameSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    words = serializers.SerializerMethodField()
    class Meta:
        model = WordSearchGame
        fields = ['id','title','category','category_name','difficulty','grid_size','allow_backward','time_limit_seconds','points_per_word','is_published','words']
    def get_words(self, obj):
        return [{'id':w.id,'word':w.word.upper(),'clue':w.clue} for w in obj.words.all()]


class PuzzleGameViewSet(viewsets.ModelViewSet):
    queryset = PuzzleGame.objects.prefetch_related('questions').select_related('category').all()
    serializer_class = PuzzleGameSerializer
    pagination_class = None
    def get_permissions(self):
        if self.action in ['list','retrieve','submit_attempt','submit']:
            return [IsApprovedMember()]
        return [IsAdminRole()]

    @action(detail=True, methods=['post'], url_path='submit_attempt')
    def submit_attempt(self, request, pk=None):
        puzzle = self.get_object()
        answers = request.data.get('answers', [])
        elapsed = max(0, int(request.data.get('elapsed_seconds', 0)))
        hints_used = max(0, int(request.data.get('hints_used', 0)))
        score, correct, total, evaluation = compute_puzzle_score(puzzle, answers, elapsed, hints_used)
        session = GameSession.objects.create(user=request.user, game_type='puzzle', game_id=puzzle.id, completed_at=timezone.now())
        family = getattr(getattr(request.user,'profile',None),'family',None)
        result = GameResult.objects.create(session=session,user=request.user,family=family,game_type='puzzle',game_id=puzzle.id,correct_count=correct,total_items=total,elapsed_seconds=elapsed,hints_used=hints_used,calculated_score=score)
        MemberProfile.objects.filter(user=request.user).update(points=F('points') + score)
        return Response({'score':score,'correct':correct,'total':total,'result_id':result.id,'evaluation':evaluation}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='submit')
    def submit(self, request, pk=None):
        return self.submit_attempt(request, pk=pk)


class WordSearchGameViewSet(viewsets.ModelViewSet):
    queryset = WordSearchGame.objects.prefetch_related('words').select_related('category').all()
    serializer_class = WordSearchGameSerializer
    pagination_class = None
    def get_permissions(self):
        if self.action in ['list','retrieve','submit_attempt','submit']:
            return [IsApprovedMember()]
        return [IsAdminRole()]

    @action(detail=True, methods=['post'], url_path='submit_attempt')
    def submit_attempt(self, request, pk=None):
        game = self.get_object()
        found_words = {str(w).strip().upper() for w in request.data.get('found_words', [])}
        valid_words = {w.word.strip().upper() for w in game.words.all()}
        matched = len(found_words & valid_words)
        elapsed = max(0, int(request.data.get('elapsed_seconds', 0)))
        hints_used = max(0, int(request.data.get('hints_used', 0)))
        bonus = max(0, (game.time_limit_seconds - elapsed) // 20) if matched == len(valid_words) and valid_words else 0
        score = max(0, matched * game.points_per_word + bonus - hints_used * 5)
        session = GameSession.objects.create(user=request.user, game_type='word_search', game_id=game.id, completed_at=timezone.now())
        family = getattr(getattr(request.user,'profile',None),'family',None)
        result = GameResult.objects.create(session=session,user=request.user,family=family,game_type='word_search',game_id=game.id,correct_count=matched,total_items=len(valid_words),elapsed_seconds=elapsed,hints_used=hints_used,calculated_score=score)
        MemberProfile.objects.filter(user=request.user).update(points=F('points') + score)
        return Response({'score':score,'correct':matched,'total':len(valid_words),'result_id':result.id}, status=status.HTTP_201_CREATED)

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