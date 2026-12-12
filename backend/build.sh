#!/usr/bin/env bash
# Build script for Render (backend service).
# Render runs this on every deploy.
set -o errexit

# Use production settings even when the dashboard variable is not set.
export DJANGO_SETTINGS_MODULE="${DJANGO_SETTINGS_MODULE:-config.settings.production}"

pip install --upgrade pip
pip install -r requirements.txt

python manage.py collectstatic --no-input
python manage.py migrate --noinput
