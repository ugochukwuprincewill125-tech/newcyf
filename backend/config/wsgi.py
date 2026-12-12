import os
from django.core.wsgi import get_wsgi_application

# Hosted servers must not fall back to development settings (DEBUG=True).
# Local commands keep using manage.py, which still defaults to development.
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.production")
application = get_wsgi_application()
