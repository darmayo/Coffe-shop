# Backup And Restore

## What To Back Up

- Production database.
- `storage/app/public` for uploaded menu images.
- `.env` stored securely outside the repository.
- Deployment artifact or release tag.

## Suggested Schedule

- Daily database backup for small internal deployments.
- Weekly restore test.
- Immediate backup before production migrations.

## MySQL Backup Example

```bash
mysqldump --single-transaction --routines --triggers --databases your_database > backup.sql
```

Store backups outside the application server when possible.

## Public Storage Backup

```bash
tar -czf public-storage.tar.gz storage/app/public
```

## Restore Order

1. Put the application in maintenance mode.
2. Restore database.
3. Restore `storage/app/public`.
4. Run `php artisan storage:link` if symlink is missing.
5. Run `php artisan optimize:clear`.
6. Smoke test login, POS checkout, reports, and Admin Operations.
7. Disable maintenance mode.

## Restore Test

A backup strategy is incomplete until restore has been tested. At minimum, restore to a staging database and verify:

- Admin login works.
- Menu images render.
- Orders and order items are present.
- Shift summaries and reports load.
- Stock movements and audit logs are available.

## Restore Drill Checklist

1. Create a fresh database backup.
2. Back up `storage/app/public/menu-items`.
3. Restore the database to staging or local.
4. Restore `storage/app/public/menu-items`.
5. Run `php artisan migrate:status`.
6. Run `php artisan storage:link` if the public storage symlink is missing.
7. Log in as admin.
8. Verify one sample order and related report output.
9. Verify menu images load from public storage.
10. Record the drill date, backup file, restore target, result, and unresolved issues.
