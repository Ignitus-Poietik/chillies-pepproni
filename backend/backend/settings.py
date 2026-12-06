from pathlib import Path
import os
import dj_database_url
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = BASE_DIR.parent

# Load local env files without overriding platform-injected environment variables (Render/Vercel/CI)
load_dotenv(REPO_ROOT / '.env.local', override=False)
load_dotenv(REPO_ROOT / '.env', override=False)
load_dotenv(BASE_DIR / '.env', override=False)

SECRET_KEY = os.environ.get(
    'SECRET_KEY',
    'chilies-and-pepperoni-insecure-key-development-2026-very-secure',
)

DEBUG = os.environ.get('DEBUG', 'True').lower() in ('1', 'true', 'yes')


def _csv_env(name, default=None):
    raw = os.environ.get(name, '')
    items = [item.strip() for item in raw.split(',') if item.strip()]
    return items if items else (default or [])


ALLOWED_HOSTS = _csv_env('ALLOWED_HOSTS', ['localhost', '127.0.0.1'])
RENDER_EXTERNAL_HOSTNAME = os.environ.get('RENDER_EXTERNAL_HOSTNAME')
if RENDER_EXTERNAL_HOSTNAME and RENDER_EXTERNAL_HOSTNAME not in ALLOWED_HOSTS:
    ALLOWED_HOSTS.append(RENDER_EXTERNAL_HOSTNAME)
if DEBUG and '*' not in ALLOWED_HOSTS:
    ALLOWED_HOSTS.append('*')

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',

    # Third party apps
    'corsheaders',
    'rest_framework',

    # Local apps
    'api',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'backend.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'backend.wsgi.application'

# Database: Lakebase Postgres on Neon via DATABASE_URL (pooled for app traffic,
# DATABASE_URL_UNPOOLED when USE_DIRECT_DB=1 for migrations/admin), SQLite fallback locally.
USE_DIRECT_DB = os.environ.get('USE_DIRECT_DB', '').lower() in ('1', 'true', 'yes')
ACTIVE_DATABASE_URL = (
    os.environ.get('DATABASE_URL_UNPOOLED')
    if USE_DIRECT_DB and os.environ.get('DATABASE_URL_UNPOOLED')
    else os.environ.get('DATABASE_URL')
)

if ACTIVE_DATABASE_URL:
    is_pooled = '-pooler' in ACTIVE_DATABASE_URL
    db_config = dj_database_url.parse(
        ACTIVE_DATABASE_URL,
        conn_max_age=0 if is_pooled else 600,
        conn_health_checks=True,
        ssl_require=ACTIVE_DATABASE_URL.startswith(('postgres://', 'postgresql://')),
    )
    if is_pooled:
        # Required for PgBouncer transaction pooling (Neon -pooler)
        db_config['DISABLE_SERVER_SIDE_CURSORS'] = True
    DATABASES = {'default': db_config}
else:
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.sqlite3',
            'NAME': BASE_DIR / 'db.sqlite3',
        }
    }

AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
STORAGES = {
    'default': {
        'BACKEND': 'django.core.files.storage.FileSystemStorage',
    },
    'staticfiles': {
        'BACKEND': 'whitenoise.storage.CompressedStaticFilesStorage',
    },
}

MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

# Neon Object Storage (S3-compatible, branch-scoped)
AWS_ACCESS_KEY_ID = os.environ.get('AWS_ACCESS_KEY_ID', '')
AWS_SECRET_ACCESS_KEY = os.environ.get('AWS_SECRET_ACCESS_KEY', '')
AWS_ENDPOINT_URL_S3 = os.environ.get('AWS_ENDPOINT_URL_S3', '')
AWS_REGION = os.environ.get('AWS_REGION', 'us-east-2')
NEON_STORAGE_BUCKET = os.environ.get('NEON_STORAGE_BUCKET', 'assets')

# CORS & CSRF (Production-safe for Vercel frontend + Render backend)
FRONTEND_URL = os.environ.get('FRONTEND_URL', '').rstrip('/')
CORS_ALLOWED_ORIGINS = _csv_env('CORS_ALLOWED_ORIGINS', [])
if FRONTEND_URL and FRONTEND_URL not in CORS_ALLOWED_ORIGINS:
    CORS_ALLOWED_ORIGINS.append(FRONTEND_URL)

# Allow all origins in local dev or if no explicit production origin is configured yet
CORS_ALLOW_ALL_ORIGINS = DEBUG or (len(CORS_ALLOWED_ORIGINS) == 0)
CORS_ALLOW_CREDENTIALS = True

CSRF_TRUSTED_ORIGINS = _csv_env('CSRF_TRUSTED_ORIGINS', [])
if FRONTEND_URL and FRONTEND_URL not in CSRF_TRUSTED_ORIGINS:
    CSRF_TRUSTED_ORIGINS.append(FRONTEND_URL)
if RENDER_EXTERNAL_HOSTNAME:
    render_origin = f"https://{RENDER_EXTERNAL_HOSTNAME}"
    if render_origin not in CSRF_TRUSTED_ORIGINS:
        CSRF_TRUSTED_ORIGINS.append(render_origin)

# Production HTTPS & Security Headers (behind Render TLS proxy)
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = 'DENY'
if not DEBUG:
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_SSL_REDIRECT = os.environ.get('SECURE_SSL_REDIRECT', 'True').lower() in ('1', 'true', 'yes')
    SECURE_HSTS_SECONDS = 31536000
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_HSTS_PRELOAD = True

# REST Framework
REST_FRAMEWORK = {
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.AllowAny',
    ],
    'DEFAULT_RENDERER_CLASSES': [
        'rest_framework.renderers.JSONRenderer',
        'rest_framework.renderers.BrowsableAPIRenderer',
    ] if DEBUG else [
        'rest_framework.renderers.JSONRenderer',
    ],
}

# Paystack API Keys (override via Render environment variables in production)
PAYSTACK_PUBLIC_KEY = os.environ.get(
    'PAYSTACK_PUBLIC_KEY',
    'pk_test_f6de2516f0f131877c2e4f6e4c0fce3f9d85d5ff',
)
PAYSTACK_SECRET_KEY = os.environ.get(
    'PAYSTACK_SECRET_KEY',
    'sk_test_f0a8b2ee5dc0776e8629b4bb5a81b5cab6173ca5',
)

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'
