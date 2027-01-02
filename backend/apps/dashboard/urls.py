from django.urls import path
from .views import (
    AdminAttentionView,
    AdminOverviewView,
    CelebrationsView,
    MemberDashboardView,
    PublicLandingView,
)

urlpatterns = [
    path('public-landing/', PublicLandingView.as_view(), name='public-landing'),
    path('admin-overview/', AdminOverviewView.as_view(), name='admin-overview'),
    path('admin-attention/', AdminAttentionView.as_view(), name='admin-attention'),
    path('member/', MemberDashboardView.as_view(), name='member-dashboard'),
    path('celebrations/', CelebrationsView.as_view(), name='celebrations'),
]