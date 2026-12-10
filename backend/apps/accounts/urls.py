from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    AuditLogViewSet,
    BootstrapAdminView,
    BootstrapStatusView,
    LoginView,
    LogoutView,
    MeView,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    RegisterView,
    UserManagementViewSet,
    VerifyEmailView,
)

router = DefaultRouter()
router.register('users', UserManagementViewSet, basename='user-management')
router.register('audit-logs', AuditLogViewSet, basename='audit-logs')

urlpatterns = [
    path('register/', RegisterView.as_view(), name='auth-register'),
    path('login/', LoginView.as_view(), name='auth-login'),
    path('logout/', LogoutView.as_view(), name='auth-logout'),
    path('refresh/', TokenRefreshView.as_view(), name='auth-refresh'),
    path('me/', MeView.as_view(), name='auth-me'),
    path('bootstrap-status/', BootstrapStatusView.as_view(), name='auth-bootstrap-status'),
    path('bootstrap-admin/', BootstrapAdminView.as_view(), name='auth-bootstrap-admin'),
    path('verify-email/', VerifyEmailView.as_view(), name='auth-verify-email'),
    path('password-reset/', PasswordResetRequestView.as_view(), name='auth-password-reset'),
    path('password-reset/confirm/', PasswordResetConfirmView.as_view(), name='auth-password-reset-confirm'),
    path('', include(router.urls)),
]