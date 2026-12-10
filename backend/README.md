# CYF AVMCC — Django & PostgreSQL Backend

This directory contains the complete Python, Django, Django REST Framework, and PostgreSQL backend for **Christian Youth Fellowship, AVMCC**.

## Setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Configure PostgreSQL credentials in .env
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver 0.0.0.0:8000
```

## Running Tests

```bash
python manage.py test
```
