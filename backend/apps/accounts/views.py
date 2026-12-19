import logging
import re

from django.conf import settings
from django.contrib.auth import authenticate
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError
from django.db.models import Count, F, Q
from django.utils import timezone
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from apps.members.models import MemberProfile
from apps.notifications.services import notify_users
from .models import AuditLog, User
from .permissions import IsAdminRole
from .serializers import AuditLogSerializer, RegisterSerializer, UserSerializer
from .services import (
    issue_email_verification_token,
    issue_password_reset_token,
    log_audit_event,
    send_password_reset_email,
)
from .validators import (
    build_frontend_url,
    is_valid_email,
    normalize_email,
    validate_strong_password,
)

logger = logging.getLogger(__name__)


def effective_role(user: User) -> str:
    if user.is_superuser:
        return User.Role.SUPER_ADMIN
    if user.is_staff and user.role not in [User.Role.ADMIN, User.Role.SUPER_ADMIN]:
        return User.Role.ADMIN
    return user.role


def build_auth_user(user: User) -> dict:
    profile = getattr(user, 'profile', None)
    family = profile.family if profile and profile.family_id else None
    return {
        'id': user.id,
        'email': user.email,
        'username': user.username,
        'first_name': user.first_name,
        'last_name': user.last_name,
        'role': effective_role(user),
        'is_staff': user.is_staff,
        'is_superuser': user.is_superuser,
        'is_approved': user.is_approved,
        'is_email_verified': user.is_email_verified,
        'family_id': family.id if family else None,
        'family_slug': family.slug if family else None,
        'family_name': family.name if family else None,
        'family_color': family.color_hex if family else None,
    }


def issue_tokens_for_user(user: User) -> dict:
    refresh = RefreshToken.for_user(user)
    return {'access': str(refresh.access_token), 'refresh': str(refresh), 'user': build_auth_user(user)}


class BootstrapStatusView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        has_admin = (
            User.objects.filter(role__in=[User.Role.ADMIN, User.Role.SUPER_ADMIN]).exists()
            or User.objects.filter(is_superuser=True).exists()
            or User.objects.filter(is_staff=True).exists()
        )
        import os
        configured = bool(getattr(settings, 'ADMIN_PASSCODE', '').strip() or os.environ.get('ADMIN_PASSCODE', '').strip())
        return Response({'has_admin': has_admin, 'passcode_configured': configured})


class BootstrapAdminView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        import os
        has_admin = (
            User.objects.filter(role__in=[User.Role.ADMIN, User.Role.SUPER_ADMIN]).exists()
            or User.objects.filter(is_superuser=True).exists()
            or User.objects.filter(is_staff=True).exists()
        )
        configured_passcode = (getattr(settings, 'ADMIN_PASSCODE', '') or os.environ.get('ADMIN_PASSCODE', '')).strip()
        if not settings.DEBUG:
            # Production: always require a configured passcode for bootstrap safety.
            if not configured_passcode:
                return Response({'detail': 'Bootstrap is disabled in production without ADMIN_PASSCODE.'}, status=status.HTTP_403_FORBIDDEN)
        if has_admin:
            if not configured_passcode:
                return Response({'detail': 'Administrator already exists.'}, status=status.HTTP_403_FORBIDDEN)
            if request.data.get('passcode', '') != configured_passcode:
                return Response({'detail': 'Invalid setup passcode.'}, status=status.HTTP_403_FORBIDDEN)
        else:
            # No admin yet: in production passcode is required; in dev optional but recommended.
            if not settings.DEBUG and not configured_passcode:
                return Response({'detail': 'ADMIN_PASSCODE is required in production.'}, status=status.HTTP_403_FORBIDDEN)
            if configured_passcode and request.data.get('passcode', '') != configured_passcode:
                return Response({'detail': 'Invalid setup passcode.'}, status=status.HTTP_403_FORBIDDEN)
        email = (request.data.get('email') or '').strip().lower()
        password = request.data.get('password') or ''
        if not email or len(password) < 8:
            return Response({'detail': 'Email and a password with at least 8 characters are required.'}, status=status.HTTP_400_BAD_REQUEST)
        if User.objects.filter(email=email).exists():
            return Response({'detail': 'A user with this email already exists.'}, status=status.HTTP_400_BAD_REQUEST)
        username = email.split('@')[0]
        base = username
        i = 1
        while User.objects.filter(username=username).exists():
            i += 1
            username = f"{base}{i}"
        user = User.objects.create_user(
            email=email,
            username=username,
            first_name=request.data.get('first_name', ''),
            last_name=request.data.get('last_name', ''),
            password=password,
            role=User.Role.SUPER_ADMIN,
            is_staff=True,
            is_superuser=True,
            is_approved=True,
            is_email_verified=True,
        )
        MemberProfile.objects.get_or_create(user=user)
        log_audit_event(user, 'user.bootstrap_admin', 'User', user.id)
        return Response(issue_tokens_for_user(user), status=status.HTTP_201_CREATED)


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        payload = request.data.copy()
        if not payload.get('username'):
            base = re.sub(r'[^a-z0-9_]', '', (str(payload.get('email') or 'member')).split('@')[0].lower()) or 'member'
            username = base
            i = 1
            while User.objects.filter(username=username).exists():
                i += 1
                username = f"{base}{i}"
            payload['username'] = username
        serializer = RegisterSerializer(data=payload)
        serializer.is_valid(raise_exception=True)
        try:
            user = serializer.save()
        except IntegrityError:
            logger.warning('Registration integrity error for %s', payload.get('email'))
            return Response(
                {'detail': 'An account with this email already exists. Please sign in instead.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        issue_email_verification_token(user)
        log_audit_event(user, 'user.registered', 'User', user.id)
        notify_users(
            [user],
            'announcement',
            'Welcome to CYF AVMCC',
            'Your fellowship account is active. Explore your family space, Daily Manna, and upcoming services.',
            '/dashboard',
        )
        return Response(issue_tokens_for_user(user), status=status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        email = normalize_email(request.data.get('email'))
        password = request.data.get('password')
        if not email or not password:
            return Response(
                {'detail': 'Please enter your email address and password.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not is_valid_email(email):
            return Response(
                {'detail': 'Enter a valid email address.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user = authenticate(request, username=email, password=password)
        if not user:
            return Response({'detail': 'Invalid email or password.'}, status=status.HTTP_401_UNAUTHORIZED)
        if not user.is_active:
            return Response({'detail': 'This account is inactive. Contact a fellowship administrator.'}, status=status.HTTP_403_FORBIDDEN)
        return Response(issue_tokens_for_user(user))


class LogoutView(APIView):
    def post(self, request):
        return Response({'detail': 'Logged out.'})


class MeView(APIView):
    def get(self, request):
        return Response(build_auth_user(request.user))


class VerifyEmailView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        token = request.data.get('token', '')
        user = User.objects.filter(email_verification_token=token).exclude(email_verification_token='').first()
        if not user:
            return Response({'detail': 'Invalid verification token.'}, status=status.HTTP_400_BAD_REQUEST)
        user.is_email_verified = True
        user.email_verification_token = ''
        user.save(update_fields=['is_email_verified', 'email_verification_token'])
        return Response({'detail': 'Email verified.'})


class PasswordResetRequestView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        email = normalize_email(request.data.get('email'))
        if not email:
            return Response(
                {'detail': 'Please enter the email address for your account.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not is_valid_email(email):
            return Response({'detail': 'Enter a valid email address.'}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.filter(email__iexact=email).first()
        if user and user.is_active:
            token = issue_password_reset_token(user)
            reset_url = build_frontend_url(request, f'/reset-password?token={token}')
            sent = send_password_reset_email(user, reset_url)
            if not sent:
                logger.warning('Password reset link for %s: %s', email, reset_url)
            log_audit_event(user, 'user.password_reset_requested', 'User', user.id)
        return Response({'detail': 'If an account exists, a password reset link has been sent to that email.'})


class PasswordResetConfirmView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_scope = 'auth'

    def post(self, request):
        token = str(request.data.get('token') or '').strip()
        new_password = str(request.data.get('new_password') or '')
        confirm_password = request.data.get('confirm_password')
        if not token:
            return Response(
                {'detail': 'This reset link is invalid. Request a new link from the sign-in page.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not new_password:
            return Response({'detail': 'Please enter your new password.'}, status=status.HTTP_400_BAD_REQUEST)
        if confirm_password is not None and new_password != str(confirm_password):
            return Response({'detail': 'The two passwords do not match.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            validate_strong_password(new_password)
        except DjangoValidationError as exc:
            return Response({'detail': ' '.join(exc.messages)}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.filter(
            password_reset_token=token,
            password_reset_expires_at__gt=timezone.now(),
        ).first()
        if not user:
            return Response(
                {'detail': 'This reset link is invalid or has expired. Request a new link.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user.set_password(new_password)
        user.password_reset_token = ''
        user.password_reset_expires_at = None
        user.save(update_fields=['password', 'password_reset_token', 'password_reset_expires_at'])
        log_audit_event(user, 'user.password_reset_completed', 'User', user.id)
        return Response({'detail': 'Your password has been changed. You can now sign in.'})


class UserManagementViewSet(viewsets.ModelViewSet):
    queryset = User.objects.select_related('profile', 'profile__family').all().order_by('-date_joined')
    serializer_class = UserSerializer
    permission_classes = [IsAdminRole]
    pagination_class = None
    # Accounts are created through registration and changed only through the
    # explicit actions below; generic create/update is not exposed.
    http_method_names = ['get', 'post', 'delete', 'head', 'options']

    @staticmethod
    def _is_privileged(user) -> bool:
        return bool(user.is_staff or user.is_superuser or effective_role(user) in (User.Role.ADMIN, User.Role.SUPER_ADMIN))

    @staticmethod
    def _actor_is_super(actor) -> bool:
        return bool(actor.is_superuser or effective_role(actor) == User.Role.SUPER_ADMIN)

    def create(self, request, *args, **kwargs):
        return Response({'detail': 'Method not allowed.'}, status=status.HTTP_405_METHOD_NOT_ALLOWED)

    def list(self, request, *args, **kwargs):
        users = []
        for u in self.get_queryset():
            profile = getattr(u, 'profile', None)
            family = profile.family if profile and profile.family_id else None
            users.append({
                'id': u.id,
                'email': u.email,
                'username': u.username,
                'first_name': u.first_name,
                'last_name': u.last_name,
                'role': effective_role(u),
                'is_approved': 1 if u.is_approved else 0,
                'is_staff': u.is_staff,
                'is_superuser': u.is_superuser,
                'created_at': u.date_joined.isoformat() if u.date_joined else '',
                'family_name': family.name if family else None,
                'family_slug': family.slug if family else None,
                'membership_status': profile.membership_status if profile else None,
                'points': profile.points if profile else 0,
            })
        return Response(users)

    @action(detail=True, methods=['post'], url_path='assign-role')
    def assign_role(self, request, pk=None):
        target = self.get_object()
        actor = request.user
        # Only super admins can assign admin/super_admin roles
        if not (actor.is_superuser or effective_role(actor) == User.Role.SUPER_ADMIN):
            return Response({'detail': 'Only super administrators can change roles.'}, status=status.HTTP_403_FORBIDDEN)
        if target.id == actor.id:
            return Response({'detail': 'You cannot change your own role.'}, status=status.HTTP_403_FORBIDDEN)
        role = request.data.get('role')
        if role not in User.Role.values:
            return Response({'detail': 'Invalid role.'}, status=status.HTTP_400_BAD_REQUEST)
        # Protect last super admin: cannot demote/remove super admin if this is the last one
        if target.is_superuser and role != User.Role.SUPER_ADMIN:
            super_count = User.objects.filter(is_superuser=True).count()
            if super_count <= 1:
                return Response({'detail': 'Cannot demote the last super administrator.'}, status=status.HTTP_400_BAD_REQUEST)
        target.role = role
        target.is_staff = role in [User.Role.ADMIN, User.Role.SUPER_ADMIN]
        target.is_superuser = role == User.Role.SUPER_ADMIN
        target.save(update_fields=['role', 'is_staff', 'is_superuser'])
        log_audit_event(request.user, 'user.role_updated', 'User', target.id, {'role': role})
        return Response(build_auth_user(target))

    def destroy(self, request, *args, **kwargs):
        target = self.get_object()
        if target.id == request.user.id:
            return Response({'detail': 'You cannot delete your own account.'}, status=status.HTTP_400_BAD_REQUEST)
        if self._is_privileged(target) and not self._actor_is_super(request.user):
            return Response({'detail': 'Only super administrators can delete administrator accounts.'}, status=status.HTTP_403_FORBIDDEN)
        if target.is_superuser:
            super_count = User.objects.filter(is_superuser=True).count()
            if super_count <= 1:
                return Response({'detail': 'Cannot delete the last super administrator.'}, status=status.HTTP_400_BAD_REQUEST)
        return super().destroy(request, *args, **kwargs)

    @action(detail=True, methods=['post'], url_path='set-approval')
    def set_approval(self, request, pk=None):
        user = self.get_object()
        if self._is_privileged(user) and not self._actor_is_super(request.user):
            return Response({'detail': 'Only super administrators can change approval for administrator accounts.'}, status=status.HTTP_403_FORBIDDEN)
        if user.id == request.user.id and not bool(request.data.get('is_approved', True)):
            return Response({'detail': 'You cannot unapprove your own account.'}, status=status.HTTP_400_BAD_REQUEST)
        user.is_approved = bool(request.data.get('is_approved', True))
        user.save(update_fields=['is_approved'])
        log_audit_event(request.user, 'user.approval_updated', 'User', user.id, {'is_approved': user.is_approved})
        return Response(build_auth_user(user))


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AuditLog.objects.select_related('actor').all()
    serializer_class = AuditLogSerializer
    permission_classes = [IsAdminRole]
    pagination_class = None

    def list(self, request, *args, **kwargs):
        rows = []
        for log in self.get_queryset()[:200]:
            rows.append({
                'id': log.id,
                'actor_email': log.actor.email if log.actor else None,
                'action': log.action,
                'target_model': log.target_model,
                'target_id': log.target_id,
                'created_at': log.created_at.isoformat() if log.created_at else '',
            })
        return Response(rows)