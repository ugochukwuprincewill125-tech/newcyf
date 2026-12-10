from django.urls import path
from .views import AdminOverviewView, CelebrationsView, MemberDashboardView

urlpatterns = [
    path('admin-overview/', AdminOverviewView.as_view(), name='admin-overview'),
    path('member/', MemberDashboardView.as_view(), name='member-dashboard'),
    path('celebrations/', CelebrationsView.as_view(), name='celebrations'),
]