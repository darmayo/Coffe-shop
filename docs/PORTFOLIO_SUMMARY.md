# Portfolio Summary

## Project Summary

Coffee POS Laravel Inertia is a production-minded point-of-sale system for a coffee shop. It covers cashier checkout, shift control, menu management, simple stock tracking, expenses, reporting, CSV export, and auditability.

## Problem Solved

Small food and beverage operators need a POS workflow that does more than record a sale. This project addresses daily operational needs: cashier shifts, server-calculated totals, stock deduction and restoration, refund/void/cancel control, expense tracking, operational exports, and admin audit review.

## Security Features

- Authenticated and verified user access.
- Role-based middleware for admin, manager, and cashier.
- Granular Gates for sensitive operations.
- Inactive users cannot log in or continue using stale sessions.
- Server-side checkout calculation and validation.
- Audit logs for important operational events.
- Sanitized audit responses that remove password, token, session, and remember token fields.
- Menu image upload validation.
- API rate limiting by operational area.
- Basic security headers.

## POS Operational Features

- Cashier shift open and close workflow.
- Checkout with server-calculated totals.
- Persistent orders and order items.
- Order lifecycle for completed, cancelled, voided, and refunded orders.
- Stock deduction on completed checkout.
- Idempotent stock restoration on cancel, void, or refund.
- Simple menu stock tracking with low stock thresholds.
- Menu management with image uploads.
- Staff management and inactive user handling.

## Reporting Features

- Gross sales, expenses, and net sales.
- Payment method breakdown.
- Shift breakdown and cash reconciliation.
- Order status counts.
- Recent stock movement visibility.
- Expense management from the reports workflow.
- Chunked CSV exports for orders, shifts, expenses, and stock movements.
- Admin Operations page for shift control, stock movement review, audit logs, and quick exports.

## Tech Stack

- Laravel
- Inertia.js
- React
- Tailwind CSS
- Vite
- PHPUnit
- SQLite for local development, configurable production database

## Testing And Verification

Final validation commands:

```bash
php artisan optimize:clear
php artisan test
composer audit
npm audit --audit-level=moderate
npm run build
php artisan route:cache
php artisan route:clear
```

Coverage includes authentication, role authorization, inactive user blocking, checkout persistence, server-side total calculation, stock movement creation, idempotent stock restore, expense audit behavior, export authorization, audit log sanitization, security headers, and route caching.

## Known Limitations

- No real payment gateway or QRIS API integration.
- No offline mode or sync conflict handling.
- No multi-outlet support.
- Stock tracking is menu-level, not ingredient-level.
- CSV exports are operational reports, not full accounting reports.
- No advanced PDF reporting.
- Audit logs are application-level records, not database-level tamper-proof logs.
