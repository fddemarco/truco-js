#!/bin/sh
# The backend's build on Vercel (vercel.json, services.backend.buildCommand). A production
# build first brings the database to the latest migration (python -m app.db migrate, on the
# DATABASE_URL Vercel holds), so the new code goes live on its schema; a failed migration
# fails the build, and the deployment never goes live. Previews (made by hand)
# share the production database, so they never migrate: a branch with a new migration can't be
# tried on a preview until a release has it. See docs/deployment.md, "Database migrations".
set -eu

if [ "${VERCEL_ENV:-}" != "production" ]; then
  echo "Not a production build (VERCEL_ENV=${VERCEL_ENV:-unset}): no migrations."
  exit 0
fi

if [ -z "${DATABASE_URL:-}" ]; then
  echo "DATABASE_URL is not set for Production builds in Vercel: can't migrate." >&2
  exit 1
fi

if command -v uv >/dev/null 2>&1; then
  uv run --frozen --no-dev python -m app.db migrate
else
  python3 -m app.db migrate
fi
