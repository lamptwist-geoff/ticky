#!/bin/bash
set -e

# Run database migrations
python manage.py migrate --noinput

# Start Gunicorn
exec gunicorn core.wsgi:application --bind 0.0.0.0:8000 --workers 3 --timeout 120 --access-logfile - --error-logfile -
