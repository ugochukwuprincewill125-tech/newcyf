# CYF AVMCC - Django Backend

This directory contains the complete Python, Django, Django REST Framework backend for **Christian Youth Fellowship, AVMCC**.

This backend uses **Supabase Postgres** as the primary database. Put the Supabase
connection URI in `DATABASE_URL` (or `SUPABASE_CONNECTION_STRING`) in `.env`. Use
the **Transaction Pooler** (port `6543`) for app traffic; the Session pooler also
works and is required on networks without IPv6, which cannot reach the Direct
connection.

The backend continues to own all business logic, RBAC, JWT auth, privacy,
moderation, QR attendance, and scoring rules. The frontend must keep talking only
to Django under `/api/v1/*`.

For local development without Supabase you can still fall back to SQLite.

## Requirements

- Python 3.12 (recommended; Django 5.1 supports 3.10 - 3.13)
- A Supabase project (for the hosted Postgres database)
- Optional: a Supabase Storage bucket (S3-compatible) for uploaded media

## 1. Create a Supabase project

1. Sign in at <https://supabase.com> and create a new project. Save the database
   password you set during creation.
2. In **Project Settings -> Database -> Connection string**, choose
   **Transaction Pooler** (port `6543`). Copy the URI. It looks like:
   `postgresql://postgres.<PROJECT_REF>:<DB_PASSWORD>@aws-0-<REGION>.pooler.supabase.com:6543/postgres`
3. Add `?sslmode=require` to the end if it is not already present.

> Use the Transaction Pooler for app traffic. It requires `CONN_MAX_AGE=0` and
> `DISABLE_SERVER_SIDE_CURSORS=True`, which the backend enables automatically
> when `USE_SUPABASE_POOLER=True` or the URL port is `6543`.

## 2. Setup (Windows PowerShell)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
copy .env.example .env
# Edit .env and paste your Supabase DATABASE_URL (Transaction Pooler URI)
python manage.py makemigrations
python manage.py migrate
python manage.py seed_cyf
python manage.py createsuperuser
python manage.py runserver 0.0.0.0:8000
```

## 3. Setup (macOS / Linux)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
cp .env.example .env
# Edit .env and paste your Supabase DATABASE_URL (Transaction Pooler URI)
python manage.py makemigrations
python manage.py migrate
python manage.py seed_cyf
python manage.py createsuperuser
python manage.py runserver 0.0.0.0:8000
```

The API is served at `http://127.0.0.1:8000/api/v1/` and the Django admin at `http://127.0.0.1:8000/admin/`.

## 4. Environment variables

Copy `backend/.env.example` to `backend/.env` and set:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Supabase connection string (primary). Accepts the Transaction Pooler URI. |
| `SUPABASE_CONNECTION_STRING` | Alternative to `DATABASE_URL`; used when `DATABASE_URL` is unset. |
| `USE_SUPABASE_POOLER` | `True` for port `6543`; disables server-side cursors and connection reuse. |
| `DB_SSLMODE` | TLS mode, normally `require` for Supabase. |
| `SUPABASE_S3_ENDPOINT_URL` | Optional Supabase Storage S3 endpoint. |
| `SUPABASE_STORAGE_BUCKET` | Optional bucket name for uploaded media. |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | Supabase Storage S3 access keys. |
| `AWS_S3_REGION_NAME` | Region for the S3-compatible storage endpoint. |

To get the URI: open your Supabase project, click **Connect**, then choose the
**Transaction pooler** (port `6543`) or the **Session pooler**. The Session pooler
works on IPv4; the Direct connection is IPv6 only on many networks. Add
`?sslmode=require` if it is not already present. Then run `python manage.py migrate`.

Never commit real URLs, passwords, or `service_role` keys. Store them only in
`backend/.env` (git-ignored) or your deployment platform's secret manager.

## 5. Database behavior

- **Supabase / hosted Postgres (default):** set `DATABASE_URL`. SSL is enforced
  automatically for non-local hosts.
- **Pooler (port 6543):** `CONN_MAX_AGE=0` and `DISABLE_SERVER_SIDE_CURSORS=True`
  are applied to avoid PgBouncer prepared-statement/cursor errors.
- **Direct / session connection:** `CONN_MAX_AGE=60`.
- **Local fallback:** if `DATABASE_URL` is unset, `DB_ENGINE=postgres` uses the
  `DB_*` values, and `DB_ENGINE=sqlite` (default) uses `backend/db.sqlite3`.

## 6. Seeding

`python manage.py seed_cyf` is idempotent and seeds:

- The four official families: Agape (`#D97706`), God's Favor (`#DC2626`),
  Faith (`#15803D`), Jesus (`#1D4ED8`).
- Default service types: Sunday Youth Fellowship, Midweek Bible Study,
  Prayer & Revival Service, Leadership & Family Hangout.
- A baseline `CurrentChaplain` placeholder (isolated from historical records).

It never creates admin accounts or passwords. Create admins with
`python manage.py createsuperuser` or the app's first-run bootstrap.

## 7. Optional Supabase Storage (media uploads)

Leave `SUPABASE_S3_ENDPOINT_URL` and `SUPABASE_STORAGE_BUCKET` blank to store
uploads on the local filesystem under `MEDIA_ROOT`. Set both (plus
`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, and `AWS_S3_REGION_NAME`) to route
uploads to a Supabase Storage bucket via the S3-compatible API.

For Render deployments this is effectively required, because the local disk is
ephemeral. Create a bucket under **Supabase -> Storage**, generate keys under
**Storage -> S3 access**, then set:

```env
SUPABASE_S3_ENDPOINT_URL=https://<PROJECT_REF>.supabase.co/storage/v1/s3
SUPABASE_STORAGE_BUCKET=<bucket-name>
AWS_ACCESS_KEY_ID=<access-key-id>
AWS_SECRET_ACCESS_KEY=<secret-access-key>
AWS_S3_REGION_NAME=<project-region>
```

Django then returns cloud URLs for uploaded files and `/media/` is no longer
used. Make the bucket public (or keep signed URLs enabled) so `<img>` tags can
load the files.

## Deploying to Render

This repository is a monorepo, so set Render's **Root Directory** to `backend`.

| Setting | Value |
| --- | --- |
| Build Command | `./build.sh` |
| Start Command | `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT` |
| Health Check Path | `/api/v1/health/` |

Set at least `DJANGO_SECRET_KEY` and `DATABASE_URL` in the Render dashboard.
`RENDER_EXTERNAL_HOSTNAME` is provided by Render and is added to `ALLOWED_HOSTS`
automatically, so `DJANGO_ALLOWED_HOSTS` only needs custom domains. Also set
`CORS_ALLOWED_ORIGINS` to your frontend URL and `CSRF_TRUSTED_ORIGINS` to your
API URL (for example `https://newcyf.onrender.com`).

If Render's health check points at a Django endpoint and every request returns
`400 Bad Request`, the `Host` header is not in `ALLOWED_HOSTS`. Use
`/api/v1/health/` as the health check path; it returns `{"status": "ok"}` without
touching the database.

Uploaded images (family banners, gallery items, event banners, portraits, member
avatars) are written to Render's local disk by default. That disk is wiped on
every deploy and restart, so configure **Supabase Storage** (section 7) or mount
a Render persistent disk at `backend/media`. Images uploaded on your laptop live
in `backend/media/`, which is git-ignored and never transferred by a deploy, so
re-upload them after enabling cloud storage.

## Running Tests

```bash
python manage.py test
# or
pytest
```
