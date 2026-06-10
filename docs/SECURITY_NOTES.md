# Security Notes

## Authentication And Roles

- Routes are protected with Laravel auth and verified middleware.
- POS, admin, menu, staff, reports, and admin operations require authenticated users.
- Role middleware blocks users outside allowed roles.
- Granular Gates protect sensitive actions such as order lifecycle changes, staff management, force close shift, stock adjustment, expense management, reports, exports, and audit logs.
- Inactive users cannot log in and cannot continue using POS from an old session.

## Server-Side Order Calculation

- Checkout totals are recalculated on the server.
- Client-submitted totals are not trusted.
- The server validates menu availability, stock quantity, payment method, paid amount, and open cashier shift.
- Non-completed orders are excluded from primary revenue calculations.

## Audit Logging

- Important business events are written to audit logs.
- Audit log API responses use friendly entity and action labels for the UI.
- Sensitive keys are removed recursively from audit values, including password, remember token, token, and session fields.
- Audit logs are available only to admin and manager roles.
- Audit retention is controlled by `AUDIT_LOG_RETENTION_DAYS` and pruned with `php artisan audit:prune`; values `<= 0` disable pruning.

## Upload Validation

- Menu images are validated as image files.
- Allowed menu image MIME extensions are jpg, jpeg, png, and webp.
- Uploaded menu images are stored on Laravel's public disk.
- Old menu images are removed when replaced.

## Rate Limiting

- Order APIs use the `orders` limiter.
- Menu management APIs use the `menu-management` limiter.
- Staff, expense, and audit APIs use the `staff-management` limiter.

## Security Headers

The web middleware adds:

- `X-Frame-Options: SAMEORIGIN`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- In production only, a basic Content Security Policy with `default-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, and related asset directives.

The CSP keeps `style-src 'unsafe-inline'` for compatibility with existing Laravel/Inertia/Tailwind output. Review this before tightening CSP further.

## Operational Exports

- CSV exports are restricted to admin and manager roles.
- Exported text values are neutralized when they begin with spreadsheet formula trigger characters such as `=`, `+`, `-`, `@`, tab, or carriage return.

## Internal Indexing

- `robots.txt` disallows crawling.
- The Inertia root template includes `noindex,nofollow` metadata because POS and dashboard pages are internal application screens.

## Known Limitations

- No real payment gateway or QRIS API integration.
- No offline mode or sync conflict handling.
- No multi-outlet permission boundary.
- Stock tracking is per menu item, not ingredient-level inventory.
- CSV exports are operational reports, not accounting statements.
- Audit logs are append-only at application level, but database-level tamper protection is not implemented.
