# Coffee POS Laravel Inertia

A production-minded point-of-sale system for a coffee shop, built with Laravel, Inertia, React, and Tailwind CSS. The project focuses on daily cashier operations, admin control, auditability, and reporting without relying on mock transaction data.

## Features

- Role-based authentication for admin, manager, and cashier.
- POS checkout with server-side total calculation.
- Persistent orders and order items.
- Order lifecycle: completed, cancelled, voided, refunded.
- Cashier shifts with open, close, force close, expected cash, and cash difference.
- Menu management with image upload through Laravel public storage.
- Simple menu-level stock tracking with low stock indicators.
- Stock movement history for sales, restores, restocks, and adjustments.
- Expense create, edit, delete, and net sales reporting.
- Reports for gross sales, expenses, net sales, payment breakdown, order status, and shift breakdown.
- Chunked CSV export for orders, shifts, expenses, and stock movements.
- Admin Operations page for shift control, stock movement viewing, audit logs, and quick exports.
- Audit log viewer with friendly labels and sanitized detail payloads.

## Tech Stack

- Laravel
- Inertia.js
- React
- Tailwind CSS
- Vite
- SQLite for local development, configurable database for production
- PHPUnit feature tests

## Security Features

- Auth, verified email middleware, role middleware, and granular Gates.
- Inactive users cannot log in and cannot keep using old POS sessions.
- Server recalculates all order totals during checkout.
- Cashiers must open a shift before checkout.
- Admin/manager-only controls for menu, staff, reports, exports, stock adjustment, force close, and audit logs.
- Audit logging for important business actions.
- Sensitive audit fields are sanitized, including password, token, remember token, and session data.
- Image upload validation for menu images.
- Rate limits on operational API groups.
- Security headers: `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, and production-only CSP.

More detail: [docs/SECURITY_NOTES.md](docs/SECURITY_NOTES.md)

## POS Operational Flow

1. Cashier logs in and opens a shift.
2. Cashier selects menu items and confirms payment.
3. Backend validates item availability, recalculates totals, stores the order, and deducts tracked stock.
4. Admin or manager can cancel, void, or refund completed orders.
5. Stock is restored once for each deducted order item.
6. Cashier closes shift with closing cash.
7. Admin or manager reviews reports, exports CSV, and audits activity.

Full guide: [docs/OPERATION_GUIDE.md](docs/OPERATION_GUIDE.md)

## Roles

- `admin`: full operational access, staff management, reports, exports, audit logs.
- `manager`: operational admin access except admin-only staff restrictions.
- `cashier`: POS checkout and own shift workflow.

## Local Setup

```bash
composer install
npm install
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan db:seed
php artisan storage:link
npm run dev
php artisan serve
```

Local/demo seeding creates demo admin, manager, cashier, and menu data. Production seeding requires `ADMIN_EMAIL` and `ADMIN_PASSWORD`.

## Testing And Validation

```bash
php artisan optimize:clear
php artisan test
composer audit
npm audit --audit-level=moderate
npm run build
php artisan route:cache
php artisan route:clear
```

Checklist: [docs/VALIDATION_CHECKLIST.md](docs/VALIDATION_CHECKLIST.md)

GitHub Actions CI runs the same core validation on pull requests and pushes through `.github/workflows/ci.yml`.

## Production

Use [docs/PRODUCTION_CHECKLIST.md](docs/PRODUCTION_CHECKLIST.md) before deploying. Key requirements include `APP_ENV=production`, `APP_DEBUG=false`, HTTPS, secure encrypted sessions, production database credentials, storage backups, and no demo production password.

## Documentation

- [Production checklist](docs/PRODUCTION_CHECKLIST.md)
- [Operation guide](docs/OPERATION_GUIDE.md)
- [Security notes](docs/SECURITY_NOTES.md)
- [Validation checklist](docs/VALIDATION_CHECKLIST.md)
- [Deployment guide](docs/DEPLOYMENT.md)
- [Backup and restore](docs/BACKUP_RESTORE.md)
- [Monitoring guide](docs/MONITORING.md)
- [Portfolio summary](docs/PORTFOLIO_SUMMARY.md)
- [Screenshot guide](docs/SCREENSHOT_GUIDE.md)

## Screenshots

Screenshot paths are reserved for portfolio publishing:

- Login: `docs/screenshots/login.png`
- POS: `docs/screenshots/pos.png`
- Payment: `docs/screenshots/payment.png`
- Receipt: `docs/screenshots/receipt.png`
- Menu management: `docs/screenshots/menu-management.png`
- Staff management: `docs/screenshots/staff-management.png`
- Reports: `docs/screenshots/reports.png`
- Admin Operations: `docs/screenshots/admin-operations.png`
- Audit log detail: `docs/screenshots/audit-log.png`
