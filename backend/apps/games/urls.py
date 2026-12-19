from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import AchievementViewSet, PuzzleGameViewSet, WordSearchGameViewSet, LeaderboardView

router = DefaultRouter()
router.register('puzzles', PuzzleGameViewSet, basename='puzzles')
router.register('word-searches', WordSearchGameViewSet, basename='word-searches')
router.register('achievements', AchievementViewSet, basename='achievements')
urlpatterns = [
    path('leaderboard/', LeaderboardView.as_view(), name='games-leaderboard'),
    path('', include(router.urls)),
]