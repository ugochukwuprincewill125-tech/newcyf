from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import AuditLog, User
from .permissions import IsAdminRole
from .serializers import AuditLogSerializer, RegisterSerializer, UserSerializer
from .services import issue_email_verification_token, issue_password_reset_token, log_audit_event


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = "auth"

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        issue_email_verification_token(user)
        log_audit_event(user, "user.registered", "User", user.id)
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class LoginView(TokenObtainPairView):
    throttle_scope = "auth"


class MeView(APIView):
    def get(self, request):
        return Response(UserSerializer(request.user).data)


class VerifyEmailView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        token = request.data.get("token", "")
        user = User.objects.filter(email_verification_token=token).exclude(email_verification_token="").first()
        if not user:
            return Response({"detail": "Invalid verification token."}, status=status.HTTP_400_BAD_REQUEST)
        user.is_email_verified = True
        user.email_verification_token = ""
        user.save(update_fields=["is_email_verified", "email_verification_token"])
        return Response({"detail": "Email verified."})


class PasswordResetRequestView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = "auth"

    def post(self, request):
        email = request.data.get("email", "").strip().lower()
        user = User.objects.filter(email=email).first()
        if user:
            issue_password_reset_token(user)
        return Response({"detail": "If an account exists, reset instructions have been issued."})


class PasswordResetConfirmView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        token = request.data.get("token", "")
        new_password = request.data.get("new_password", "")
        if len(new_password) < 8:
            return Response({"detail": "Password must be at least 8 characters."}, status=status.HTTP_400_BAD_REQUEST)
        user = User.objects.filter(
            password_reset_token=token,
            password_reset_expires_at__gt=timezone.now(),
        ).first()
        if not user:
            return Response({"detail": "Reset token is invalid or expired."}, status=status.HTTP_400_BAD_REQUEST)
        user.set_password(new_password)
        user.password_reset_token = ""
        user.password_reset_expires_at = None
        user.save(update_fields=["password", "password_reset_token", "password_reset_expires_at"])
        return Response({"detail": "Password reset successful."})


class UserManagementViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().order_by("-date_joined")
    serializer_class = UserSerializer
    permission_classes = [IsAdminRole]

    @action(detail=True, methods=["post"])
    def assign_role(self, request, pk=None):
        user = self.get_object()
        role = request.data.get("role")
        if role not in User.Role.values:
            return Response({"detail": "Invalid role."}, status=status.HTTP_400_BAD_REQUEST)
        user.role = role
        user.save(update_fields=["role"])
        log_audit_event(request.user, "user.role_updated", "User", user.id, {"role": role})
        return Response(UserSerializer(user).data)

    @action(detail=True, methods=["post"])
    def set_approval(self, request, pk=None):
        user = self.get_object()
        user.is_approved = bool(request.data.get("is_approved", True))
        user.save(update_fields=["is_approved"])
        log_audit_event(request.user, "user.approval_updated", "User", user.id, {"is_approved": user.is_approved})
        return Response(UserSerializer(user).data)


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AuditLog.objects.select_related("actor").all()
    serializer_class = AuditLogSerializer
    permission_classes = [IsAdminRole]
