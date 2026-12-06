#!/usr/bin/env bash
# Exit on error
set -o errexit

pip install -r requirements.txt

python manage.py collectstatic --no-input

# Run Django migrations over Neon's direct (unpooled) connection when available
USE_DIRECT_DB=1 python manage.py migrate --no-input

# Seed initial menu/settings only on a fresh empty database so admin edits are preserved
python manage.py shell -c "from api.models import FoodItem; import sys; sys.exit(0 if FoodItem.objects.exists() else 1)" || python manage.py seed_data
