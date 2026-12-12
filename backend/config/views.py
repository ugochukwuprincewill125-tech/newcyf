from django.http import JsonResponse
from django.views.decorators.http import require_GET


@require_GET
def health(request):
    """Lightweight liveness check for Render (no database access)."""
    return JsonResponse({'status': 'ok'})
