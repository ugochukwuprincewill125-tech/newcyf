import os
from datetime import timedelta
from pathlib import Path
from urllib.parse import parse_qsl, unquote, urlsplit

import dj_database_url
from django.core.exceptions import ImproperlyConfigured
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent.parent
load_dotenv(BASE_DIR / '.env')

SECRET_KEY = os.environ.get('DJANGO_SECRET_KEY', 'dev-insecure-change-me-in-production')
DEBUG = os.environ.get('DJANGO_DEBUG', 'False').lower() == 'true'
ALLOWED_HOSTS = [
    h.strip() for h in os.environ.get('DJANGO_ALLOWED_HOSTS', 'localhost,127.0.0.1').split(',') if h.strip()
]

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'rest_framework',
    'rest_framework_simplejwt',
    'corsheaders',
    'django_filters',
    'apps.accounts',
    'apps.members',
    'apps.families',
    'apps.attendance',
    'apps.leadership',
    'apps.events',
    'apps.announcements',
    'apps.media_gallery',
    'apps.resources',
    'apps.sermons',
    'apps.daily_manna',
    'apps.prayer_requests',
    'apps.testimonies',
    'apps.notifications',
    'apps.games',
    'apps.contact_messages',
    'apps.pastoral_followup',
    'apps.dashboard',
    'apps.site_images',
    'apps.site_settings',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'django.middleware.gzip.GZipMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'config.urls'
WSGI_APPLICATION = 'config.wsgi.application'
ASGI_APPLICATION = 'config.asgi.application'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

DATABASE_URL = (
    os.environ.get('DATABASE_URL') or os.environ.get('SUPABASE_CONNECTION_STRING') or ''
).strip()

if DATABASE_URL:
    _scheme = DATABASE_URL.split('://', 1)[0].lower()
    if _scheme not in {'postgres', 'postgresql', 'postgis', 'sqlite', 'sqlite3'}:
        raise ImproperlyConfigured(
            'DATABASE_URL must start with postgresql://, postgres://, or sqlite://.'
        )


def _env_bool(name: str, default: bool = False) -> bool:
    raw = os.environ.get(name)
    if raw is None:
        return default
    return raw.strip().lower() in {'1', 'true', 'yes', 'on'}


DB_ENGINE = os.environ.get('DB_ENGINE', '').strip().lower()


def _fallback_database_url() -> str:
    user = os.environ.get('DB_USER', 'cyf_user')
    password = os.environ.get('DB_PASSWORD', '')
    host = os.environ.get('DB_HOST', '127.0.0.1')
    port = os.environ.get('DB_PORT', '5432')
    name = os.environ.get('DB_NAME', 'cyf_avmcc')
    auth = f'{user}:{password}' if password else user
    return f'postgresql://{auth}@{host}:{port}/{name}'


def _database_is_postgres() -> bool:
    if DATABASE_URL:
        return DATABASE_URL.split('://', 1)[0].lower() in {'postgres', 'postgresql', 'postgis'}
    return DB_ENGINE in {'postgres', 'postgresql'}


if _database_is_postgres():
    db_default = DATABASE_URL or _fallback_database_url()
    parsed = dj_database_url.parse(db_default)
    host = (parsed.get('HOST') or '').strip().lower()
    port = str(parsed.get('PORT') or '')
    is_local = host in {'', 'localhost', '127.0.0.1', '::1', 'host.docker.internal'} or host.endswith('.local')
    is_supabase = 'supabase.co' in host or 'supabase.com' in host
    use_pooler = _env_bool('USE_SUPABASE_POOLER', port == '6543')

    DATABASES = {
        'default': dj_database_url.config(
            default=db_default,
            conn_max_age=0 if use_pooler else 60,
            conn_health_checks=not use_pooler,
        )
    }
    db_config = DATABASES['default']
    # PgBouncer transaction pooling does not support server-side cursors or
    # long-lived prepared statements, so keep connections short-lived there.
    db_config['DISABLE_SERVER_SIDE_CURSORS'] = use_pooler

    if not is_local or is_supabase:
        options = db_config.setdefault('OPTIONS', {})
        options.setdefault('sslmode', os.environ.get('DB_SSLMODE', 'require'))
        if use_pooler:
            # PgBouncer transaction mode cannot keep prepared statements.
            options.setdefault('prepare_threshold', None)
else:
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.sqlite3',
            'NAME': BASE_DIR / 'db.sqlite3',
        }
    }

AUTH_USER_MODEL = 'accounts.User'

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator', 'OPTIONS': {'min_length': 8}},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'apps.accounts.authentication.OptionalJWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.IsAuthenticated',
    ),
    'DEFAULT_FILTER_BACKENDS': (
        'django_filters.rest_framework.DjangoFilterBackend',
        'rest_framework.filters.SearchFilter',
        'rest_framework.filters.OrderingFilter',
    ),
    'DEFAULT_THROTTLE_CLASSES': (
        'rest_framework.throttling.AnonRateThrottle',
        'rest_framework.throttling.UserRateThrottle',
        'rest_framework.throttling.ScopedRateThrottle',
    ),
    'DEFAULT_THROTTLE_RATES': {
        'anon': '60/minute',
        'user': '240/minute',
        'auth': '10/minute',
        'contact': '5/minute',
    },
    # Render forwards every request through one proxy, so the client IP is in
    # X-Forwarded-For. Without this, all visitors share one throttle counter.
    'NUM_PROXIES': 1,
}

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(hours=4),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    'ROTATE_REFRESH_TOKENS': False,
    'BLACKLIST_AFTER_ROTATION': False,
}

CORS_ALLOWED_ORIGINS = [
    o.strip() for o in os.environ.get('CORS_ALLOWED_ORIGINS', 'http://localhost:5173').split(',') if o.strip()
]
# Optional patterns for changing domains, e.g. Vercel preview deploys:
# CORS_ALLOWED_ORIGIN_REGEXES=https://.*\.vercel\.app
CORS_ALLOWED_ORIGIN_REGEXES = [
    r.strip() for r in os.environ.get('CORS_ALLOWED_ORIGIN_REGEXES', '').split(',') if r.strip()
]
CORS_ALLOW_CREDENTIALS = True
# Let the browser read the attendance PDF filename and ETag validation headers.
CORS_EXPOSE_HEADERS = ['Content-Disposition', 'ETag']

CACHES = {
    'default': {
        'BACKEND': 'django.core.cache.backends.locmem.LocMemCache',
        'LOCATION': 'cyf-avmcc-public-cache',
        'TIMEOUT': 300,
        'OPTIONS': {'MAX_ENTRIES': 250},
    }
}

FRONTEND_URL = os.environ.get('FRONTEND_URL', 'http://localhost:3000').strip().rstrip('/')

# Password reset email. The console backend prints the email to the server log.
# Set EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend and the EMAIL_* values
# below to deliver real email.
EMAIL_BACKEND = os.environ.get('EMAIL_BACKEND', 'django.core.mail.backends.console.EmailBackend')
EMAIL_HOST = os.environ.get('EMAIL_HOST', '')
EMAIL_PORT = int(os.environ.get('EMAIL_PORT', '587'))
EMAIL_HOST_USER = os.environ.get('EMAIL_HOST_USER', '')
EMAIL_HOST_PASSWORD = os.environ.get('EMAIL_HOST_PASSWORD', '')
EMAIL_USE_TLS = os.environ.get('EMAIL_USE_TLS', 'True').lower() == 'true'
EMAIL_USE_SSL = os.environ.get('EMAIL_USE_SSL', 'False').lower() == 'true'
EMAIL_TIMEOUT = int(os.environ.get('EMAIL_TIMEOUT', '15'))
DEFAULT_FROM_EMAIL = os.environ.get('DEFAULT_FROM_EMAIL', 'CYF AVMCC <no-reply@cyfavmcc.org>')

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'Africa/Lagos'
USE_I18N = True
USE_TZ = True

STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'static'
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

# Cloudinary stores the images uploaded from the admin Images tab.
CLOUDINARY_CLOUD_NAME = os.environ.get('CLOUDINARY_CLOUD_NAME', '').strip()
CLOUDINARY_API_KEY = os.environ.get('CLOUDINARY_API_KEY', '').strip()
CLOUDINARY_API_SECRET = os.environ.get('CLOUDINARY_API_SECRET', '').strip()

SUPABASE_S3_ENDPOINT_URL = os.environ.get('SUPABASE_S3_ENDPOINT_URL', '').strip()
SUPABASE_STORAGE_BUCKET = os.environ.get('SUPABASE_STORAGE_BUCKET', '').strip()

CLOUDINARY_CONFIGURED = bool(CLOUDINARY_CLOUD_NAME and CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET)

if CLOUDINARY_CONFIGURED:
    # Keep every admin upload on Cloudinary. Render's local disk is temporary
    # and loses files after a restart or spin-down.
    STORAGES = {
        'default': {'BACKEND': 'apps.common.cloudinary_storage.CloudinaryMediaStorage'},
        'staticfiles': {'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage'},
    }
elif SUPABASE_S3_ENDPOINT_URL and SUPABASE_STORAGE_BUCKET:
    AWS_S3_ENDPOINT_URL = SUPABASE_S3_ENDPOINT_URL
    AWS_STORAGE_BUCKET_NAME = SUPABASE_STORAGE_BUCKET
    AWS_ACCESS_KEY_ID = os.environ.get('AWS_ACCESS_KEY_ID', '')
    AWS_SECRET_ACCESS_KEY = os.environ.get('AWS_SECRET_ACCESS_KEY', '')
    AWS_S3_REGION_NAME = os.environ.get('AWS_S3_REGION_NAME', 'us-east-1')
    AWS_S3_ADDRESSING_STYLE = 'path'
    AWS_DEFAULT_ACL = None
    AWS_QUERYSTRING_AUTH = True
    AWS_S3_FILE_OVERWRITE = False
    STORAGES = {
        'default': {'BACKEND': 'storages.backends.s3.S3Storage'},
        'staticfiles': {'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage'},
    }
else:
    STORAGES = {
        'default': {
            'BACKEND': 'django.core.files.storage.FileSystemStorage',
            'OPTIONS': {'location': MEDIA_ROOT, 'base_url': MEDIA_URL},
        },
        'staticfiles': {'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage'},
    }

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'
ADMIN_PASSCODE = os.environ.get('ADMIN_PASSCODE', '').strip()