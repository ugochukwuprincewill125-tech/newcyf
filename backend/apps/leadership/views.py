from rest_framework import permissions, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.accounts.permissions import IsAdminRole
from apps.accounts.services import log_audit_event
from .models import CurrentChaplain, HistoricalLeadershipRecord
from .serializers import CurrentChaplainSerializer, HistoricalLeadershipSerializer


class CurrentChaplainView(APIView):
    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [IsAdminRole()]

    def get(self, request):
        chaplain = CurrentChaplain.objects.order_by("-updated_at").first()
        if not chaplain:
            return Response(None)
        return Response(CurrentChaplainSerializer(chaplain, context={"request": request}).data)

    def put(self, request):
        chaplain = CurrentChaplain.objects.order_by("-updated_at").first() or CurrentChaplain()
        serializer = CurrentChaplainSerializer(chaplain, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        saved = serializer.save()
        log_audit_event(request.user, "leadership.current_chaplain_updated", "CurrentChaplain", saved.id)
        return Response(CurrentChaplainSerializer(saved, context={"request": request}).data)


class HistoricalLeadershipViewSet(viewsets.ModelViewSet):
    queryset = HistoricalLeadershipRecord.objects.all()
    serializer_class = HistoricalLeadershipSerializer
    filterset_fields = ["office_role", "is_archived"]
    search_fields = ["full_name", "office_title", "years_of_service"]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [permissions.AllowAny()]
        return [IsAdminRole()]
