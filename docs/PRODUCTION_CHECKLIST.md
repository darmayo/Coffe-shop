# Production Checklist

Use this checklist before deploying the POS to a public production environment.

## Environment

- Set `APP_ENV=production`.
- Set `APP_DEBUG=false`.
- Set `APP_URL` to the real HTTPS domain.
- Configure the production database connection and credentials.
- Set `SESSION_SECURE_COOKIE=true`.
- Set `SESSION_ENCRYPT=true`.
- Set `AUDIT_LOG_RETENTION_DAYS=180` or another approved retention period. Use `0` only when pruning is intentionally disabled.
- Serve the app only over HTTPS.
- Keep `.env` out of version control and server-readable only by the app user.

## Install And Build

- Run `composer install --no-dev --optimize-autoloader`.
- Build frontend assets with `npm ci` and `npm run build`.
- Deploy the generated `public/build` artifact.
- Run `php artisan migrate --force`.
- Run `php artisan storage:link` for menu image uploads.
- Run `php artisan config:cache`.
- Run `php artisan route:cache`.
- Run `php artisan view:cache`.
- Run the final validation checklist before release: [VALIDATION_CHECKLIST.md](VALIDATION_CHECKLIST.md).

## Admin Seed

- Do not use demo passwords in production.
- Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` before running seeders in production.
- Run `php artisan db:seed --force` only after confirming the admin credentials are correct.
- Rotate the seeded admin password after first login if credentials were shared during deployment.

## Storage And Permissions

- Ensure `storage` and `bootstrap/cache` are writable by the PHP process.
- Keep uploaded menu images on the public disk only.
- Back up both database data and `storage/app/public`.

## Operations

- Configure database backups and restore drills.
- See [DEPLOYMENT.md](DEPLOYMENT.md) for release commands.
- See [BACKUP_RESTORE.md](BACKUP_RESTORE.md) for backup and restore testing.
- See [MONITORING.md](MONITORING.md) for uptime, log, disk, and incident checks.
- Run `php artisan audit:prune` on an approved schedule if audit retention is enabled.
- Configure log rotation for Laravel logs and web server logs.
- If queues are introduced later, run a supervised queue worker.
- If scheduled tasks are introduced later, add the Laravel scheduler to cron.
- Re-run `php artisan optimize:clear`, `php artisan test`, `composer audit`, `npm audit --audit-level=moderate`, `npm run build`, and `php artisan route:cache` before release.
