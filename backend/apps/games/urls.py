from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import PuzzleGameViewSet, WordSearchGameViewSet

router = DefaultRouter()
router.register("puzzles", PuzzleGameViewSet, basename="puzzles")
router.register("word-searches", WordSearchGameViewSet, basename="word-searches")
urlpatterns = [path("", include(router.urls))]
