from rest_framework import permissions, serializers, viewsets
from apps.accounts.permissions import IsAdminRole
from .models import Sermon


class SermonSerializer(serializers.ModelSerializer):
    class Meta:
        model = Sermon
        fields = [
            "id",
            "title",
            "speaker",
            "sermon_date",
            "scripture_references",
            "series",
            "description",
            "audio_file",
            "video_url",
            "duration_minutes",
        ]


class SermonViewSet(viewsets.ModelViewSet):
    queryset = Sermon.objects.all()
    serializer_class = SermonSerializer
    filterset_fields = ["speaker", "series"]
    search_fields = ["title", "speaker", "scripture_references", "description"]

    def get_permissions(self):
        return [permissions.AllowAny()] if self.action in ["list", "retrieve"] else [IsAdminRole()]
