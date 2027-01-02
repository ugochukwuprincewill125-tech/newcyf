from django.utils import timezone
from rest_framework import permissions, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.accounts.permissions import IsContentEditor, is_content_editor
from apps.accounts.services import log_audit_event
from apps.common.public_cache import get_or_build, invalidate_public_cache, public_etag_response
from .models import CurrentChaplain, HistoricalLeadershipRecord
from .serializers import CurrentChaplainSerializer, HistoricalLeadershipSerializer


def get_cached_current_chaplain(request=None) -> tuple[dict | None, str]:
    def _build():
        chaplain = CurrentChaplain.objects.order_by("-updated_at").first()
        if not chaplain:
            return None
        return CurrentChaplainSerializer(chaplain, context={"request": request} if request else {}).data

    return get_or_build("current_chaplain", _build)


class CurrentChaplainView(APIView):
    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [IsContentEditor()]

    def get(self, request):
        data, etag = get_cached_current_chaplain(request)
        return public_etag_response(request, data, etag)

    def put(self, request):
        chaplain = CurrentChaplain.objects.order_by("-updated_at").first() or CurrentChaplain()
        serializer = CurrentChaplainSerializer(chaplain, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        saved = serializer.save()
        invalidate_public_cache()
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
        invalidate_public_cache()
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

    def list(self, request, *args, **kwargs):
        if not request.query_params.get("search") and not request.user.is_authenticated:
            role = request.query_params.get("office_role") or request.query_params.get("role") or ""
            is_current = request.query_params.get("is_current") or ""
            is_archived = request.query_params.get("is_archived") or ""
            cache_name = f"leadership_archive:{role}:{is_current}:{is_archived}"
            data, etag = get_or_build(
                cache_name,
                lambda: self.get_serializer(self.filter_queryset(self.get_queryset()), many=True).data,
            )
            return public_etag_response(request, data, etag)
        return super().list(request, *args, **kwargs)

    def perform_create(self, serializer):
        serializer.save()
        invalidate_public_cache()

    def perform_update(self, serializer):
        serializer.save()
        invalidate_public_cache()

    def perform_destroy(self, instance):
        instance.delete()
        invalidate_public_cache()
