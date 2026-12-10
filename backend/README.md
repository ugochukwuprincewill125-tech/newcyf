# CYF AVMCC - Django Backend

This directory contains the complete Python, Django, Django REST Framework backend for **Christian Youth Fellowship, AVMCC**.

The default configuration uses **SQLite**, so the backend runs with no external database server. Switch to PostgreSQL at any time by setting `DB_ENGINE=postgres` in `.env`.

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

- **SQLite (default):** leave `DB_ENGINE=sqlite` in `.env`. The database file is created at `backend/db.sqlite3`.
- **PostgreSQL:** set `DB_ENGINE=postgres` and fill in `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, and `DB_PORT` in `.env`.

## Running Tests

```bash
python manage.py test
# or
pytest
```
