# Monitoring

Use this as a lightweight monitoring guide for a small internal POS deployment.

## Uptime

- Check `GET /health` from an external uptime monitor.
- Alert when the endpoint is unavailable or does not return `status: ok`.
- Keep the response free of secrets, environment dumps, database credentials, and server paths.

## Logs

- Review Laravel logs in `storage/logs`.
- Configure log rotation for Laravel and web server logs.
- Watch for repeated authentication failures, authorization failures, checkout errors, export errors, and upload errors.

## Disk And Storage

- Check available disk space regularly.
- Monitor `storage/logs` growth.
- Monitor `storage/app/public/menu-items` growth for uploaded menu images.
- Confirm `php artisan storage:link` remains valid after deployments.

## Backups

- Confirm database backup success daily for production.
- Confirm `storage/app/public/menu-items` backup success.
- Run a restore drill on a staging or local environment at least monthly for internal deployments.
- Keep restore drill notes with date, backup artifact, result, and follow-up items.

## Queues And Scheduler

- This project does not require queues for the current POS flow.
- If queues are introduced later, monitor failed jobs and worker health.
- If scheduled tasks are introduced later, monitor scheduler execution and missed runs.

## Error Monitoring

- Use an external error monitoring tool if the deployment is customer-facing or business-critical.
- Alert on repeated 500 errors, migration failures, failed exports, and failed login spikes.
- Avoid logging passwords, tokens, session IDs, or sensitive staff data.

## Incident Checklist

1. Confirm `/health` status.
2. Check recent deploy or config changes.
3. Check Laravel logs and web server logs.
4. Check database connectivity and disk space.
5. Confirm backups are available before applying risky fixes.
6. Put the app in maintenance mode if data integrity is at risk.
7. Document cause, fix, and prevention after recovery.
