# Validation Checklist

Run this checklist before handing off, deploying, or publishing the project.

```bash
php artisan optimize:clear
php artisan test
composer audit
npm audit --audit-level=moderate
npm run build
php artisan route:cache
php artisan route:clear
```

Expected results:

- PHPUnit passes.
- Composer reports no security advisories.
- npm reports no moderate-or-higher vulnerabilities.
- Vite production build completes.
- Route cache can be created.
- Route cache is cleared again for local development.
- GitHub Actions runs these checks in `.github/workflows/ci.yml` using SQLite, without production secrets or MySQL.

Manual checks:

- Log in as cashier and verify POS still opens.
- Open a shift, create an order, and close the shift.
- Log in as admin or manager and verify Admin Operations loads.
- Open audit log detail and confirm no password, token, session, or remember token fields are visible.
- Export orders, shifts, expenses, and stock movements with a date range.
- Confirm CSV downloads have the selected date range in the filename.
