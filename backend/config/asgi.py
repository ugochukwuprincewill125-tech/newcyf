import os
from django.core.asgi import get_asgi_application

# Hosted servers must not fall back to development settings (DEBUG=True).
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.production")
application = get_asgi_application()
