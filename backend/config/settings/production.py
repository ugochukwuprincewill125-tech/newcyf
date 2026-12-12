import os

from .base import *  # noqa: F401, F403

DEBUG = False

# Render injects RENDER_EXTERNAL_HOSTNAME (for example
# "newcyf-api.onrender.com") for every web service. Add it automatically so
# Render's health checks and API requests are not rejected by Django with
# "400 Bad Request" (DisallowedHost) when DJANGO_ALLOWED_HOSTS is unset.
_render_host = os.environ.get('RENDER_EXTERNAL_HOSTNAME', '').strip()
if _render_host and _render_host not in ALLOWED_HOSTS:
    ALLOWED_HOSTS.append(_render_host)

# Render (and Vercel) end HTTPS at their proxy and forward the request as HTTP
# with an X-Forwarded-Proto header. Without this line SECURE_SSL_REDIRECT
# causes an endless redirect loop.
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
SECURE_SSL_REDIRECT = True
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_HSTS_SECONDS = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
SECURE_CONTENT_TYPE_NOSNIFF = True

# Only needed for the Django admin login form, which uses CSRF cookies.
# Example: https://newcyf-api.onrender.com
CSRF_TRUSTED_ORIGINS = [
    origin.strip()
    for origin in os.environ.get('CSRF_TRUSTED_ORIGINS', '').split(',')
    if origin.strip()
]
