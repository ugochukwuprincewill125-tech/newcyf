from django.utils import timezone
from rest_framework import permissions, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.accounts.permissions import IsContentEditor, is_content_editor
from apps.accounts.services import log_audit_event
from .models import CurrentChaplain, HistoricalLeadershipRecord
from .serializers import CurrentChaplainSerializer, HistoricalLeadershipSerializer


class CurrentChaplainView(APIView):
    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [IsContentEditor()]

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


class CurrentChaplainRetireView(APIView):
    """Move the current Chaplain into the past-leaders list so a new Chaplain can be entered."""

    permission_classes = [IsContentEditor]

    def post(self, request):
        chaplain = CurrentChaplain.objects.order_by("-updated_at").first()
        if not chaplain:
            return Response({"detail": "There is no current Chaplain to retire."}, status=404)
        this_year = timezone.localdate().year
        start_year = chaplain.tenure_start.year if chaplain.tenure_start else this_year
        record = HistoricalLeadershipRecord.objects.create(
            full_name=chaplain.full_name,
            office_role=HistoricalLeadershipRecord.OfficeRole.CHAPLAIN,
            office_title=chaplain.official_title,
            years_of_service=f"{start_year} - {this_year}",
            tenure_start_year=start_year,
            tenure_end_year=this_year,
            description=chaplain.introduction,
            portrait=chaplain.portrait.name if chaplain.portrait else None,
            is_archived=True,
            is_current=False,
        )
        chaplain.delete()
        log_audit_event(request.user, "leadership.chaplain_retired", "HistoricalLeadershipRecord", record.id)
        return Response(HistoricalLeadershipSerializer(record, context={"request": request}).data, status=201)


class HistoricalLeadershipViewSet(viewsets.ModelViewSet):
    queryset = HistoricalLeadershipRecord.objects.all()
    serializer_class = HistoricalLeadershipSerializer
    filterset_fields = ["office_role", "is_archived", "is_current"]
    search_fields = ["full_name", "office_title", "years_of_service"]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [permissions.AllowAny()]
        return [IsContentEditor()]
