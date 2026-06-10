# Deployment

This is a minimal deployment checklist for a small internal production install.

## Build

```bash
composer install --no-dev --optimize-autoloader
npm ci
npm run build
```

Deploy the application code, `.env`, `vendor`, and generated `public/build` assets.

## Environment

Set production-safe values:

```env
APP_ENV=production
APP_DEBUG=false
APP_URL=https://your-domain.example
SESSION_ENCRYPT=true
SESSION_SECURE_COOKIE=true
SESSION_SAME_SITE=lax
```

Do not use demo passwords in production. If running seeders in production, set `ADMIN_EMAIL` and `ADMIN_PASSWORD`.

## Release Commands

```bash
php artisan optimize:clear
php artisan migrate --force
php artisan storage:link
php artisan config:cache
php artisan route:cache
php artisan view:cache
```

## Health Check

The application exposes a safe health endpoint at:

```text
/health
```

Use it for basic uptime checks. It returns only status, app name, and timestamp.

Laravel also exposes the framework `/up` endpoint. Prefer `/health` for external monitors because it is documented for this app.

## Rollback

- Restore the previous build artifact.
- Restore the previous `.env` if it changed.
- Restore database backup if migrations changed data irreversibly.
