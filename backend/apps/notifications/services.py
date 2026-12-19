from django.conf import settings
from django.core.mail import send_mail
from apps.accounts.models import User
from .models import Notification, NotificationPreference

EMAIL_PREFERENCE_FIELDS = {
    'announcement': 'email_announcements',
    'event': 'email_events',
    'celebration': 'email_celebrations',
    'game': 'email_games',
}


def notify_users(users, category, title, message, action_url=''):
    recipients = {}
    for user in users:
        if not getattr(user, 'is_active', False):
            continue
        if not getattr(user, 'is_approved', False):
            continue
        recipients[user.id] = user
    if not recipients:
        return 0

    Notification.objects.bulk_create([
        Notification(
            recipient=user,
            category=category,
            title=title,
            message=message,
            action_url=action_url,
        )
        for user in recipients.values()
    ])

    preference_field = EMAIL_PREFERENCE_FIELDS.get(category)
    if preference_field:
        frontend_url = str(getattr(settings, 'FRONTEND_URL', '')).rstrip('/')
        absolute_url = f"{frontend_url}{action_url}" if action_url.startswith('/') else action_url
        for user in recipients.values():
            prefs, _ = NotificationPreference.objects.get_or_create(user=user)
            if not getattr(prefs, preference_field):
                continue
            send_mail(
                title,
                f"{message}\n\n{absolute_url}" if absolute_url else message,
                getattr(settings, 'DEFAULT_FROM_EMAIL', 'no-reply@cyfavmcc.org'),
                [user.email],
                fail_silently=True,
            )
    return len(recipients)


def notify_members(target_family=None):
    queryset = User.objects.filter(is_active=True, is_approved=True)
    if target_family is not None:
        queryset = queryset.filter(profile__family_id=target_family.id)
    return queryset


def notify_leadership():
    return User.objects.filter(
        is_active=True,
        is_approved=True,
        role__in=['pastoral_leader', 'admin', 'super_admin'],
    )


def notify_newly_published(was_published, obj, category, title, message, action_url, target_family=None):
    if was_published or not getattr(obj, 'is_published', False):
        return 0
    return notify_users(
        notify_members(target_family),
        category,
        title,
        message,
        action_url,
    )
