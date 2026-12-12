# CYF AVMCC - Django Backend

This directory contains the complete Python, Django, Django REST Framework backend for **Christian Youth Fellowship, AVMCC**.

This backend uses **Supabase Postgres**. Put the Supabase Session pooler URI in `SUPABASE_CONNECTION_STRING` (or `DATABASE_URL`) in `.env`. Use the Session pooler, not the Direct connection, on networks without IPv6.

## Requirements

- Python 3.12 (recommended; Django 5.1 supports 3.10 - 3.13)

## Setup (Windows PowerShell)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
copy .env.example .env   # already provided as .env in this repo
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver 0.0.0.0:8000
```

## Setup (macOS / Linux)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver 0.0.0.0:8000
```

The API is served at `http://127.0.0.1:8000/api/v1/` and the Django admin at `http://127.0.0.1:8000/admin/`.

## Database

The backend uses Supabase Postgres only. There is no local SQLite fallback.

1. Open your Supabase project, then click **Connect**.
2. Choose **Session pooler** and copy the URI.
3. Put it in `backend/.env` as `SUPABASE_CONNECTION_STRING=...`.
4. Run `python manage.py migrate`.

The Session pooler works on IPv4. The Direct connection is IPv6 only on many networks.

## Running Tests

```bash
python manage.py test
# or
pytest
```
