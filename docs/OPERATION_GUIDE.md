# Operation Guide

## Open A Shift

1. Log in as cashier, manager, or admin.
2. Open the POS page.
3. Enter the opening cash amount.
4. Add an optional note and submit.

Cashiers must have an open shift before checkout.

## Checkout

1. Add menu items to the order.
2. Select service type and add table or customer notes if needed.
3. Charge the order and choose Cash, QRIS, Debit, or Credit.
4. Enter the paid amount.
5. Confirm payment.

The server recalculates subtotal, discount, service, tax, total, paid amount, and change. Tracked stock is reduced only after the order is stored.

## Close A Shift

1. Review opening cash, cash sales, non-cash sales, expected cash, and non-revenue actions.
2. Count cash in drawer.
3. Enter closing cash and a shift note if needed.
4. Submit close shift.

The system calculates expected cash and cash difference.

## Force Close A Shift

1. Log in as admin or manager.
2. Open Admin Operations.
3. Filter shifts to open shifts.
4. Choose Force Close.
5. Enter closing cash and a required reason.
6. Confirm the force close.

Force close actions are written to audit logs.

## Cancel, Void, Or Refund

1. Use the authorized order action endpoint or admin workflow.
2. Provide a reason when available.
3. Only completed orders can move to cancelled, voided, or refunded.

Tracked stock is restored once per order item. Repeated attempts do not double-restore stock.

## Restock Or Adjust Stock

1. Log in as admin or manager.
2. Open Menu or Admin Operations.
3. For tracked menu items, choose Restock or Adjust.
4. Enter quantity and a required reason.
5. Submit, then confirm the stock change.

Restock adds stock. Adjustment can add or subtract stock but cannot make stock negative. Every change creates a stock movement.

## Export Reports

1. Log in as admin or manager.
2. Open Reports for analytics or Admin Operations for quick operational exports.
3. Choose export type: orders, shifts, expenses, or stock movements.
4. Apply date, payment, cashier, or status filters where available. Admin Operations quick export has its own date range fields.
5. Download CSV.

Cashiers cannot export full operational data.

## Review Audit Logs

1. Log in as admin or manager.
2. Open Admin Operations.
3. Choose the Audit Logs tab.
4. Filter by action, entity type, or date range.
5. Select a row to open the detail modal.

The detail modal shows actor, action, entity, timestamp, IP address, user agent, old values, and new values. Sensitive fields such as password, token, session, and remember token are removed from the API response.

## Disable Staff

1. Log in as admin.
2. Open Staff.
3. Select a staff member.
4. Mark the user inactive or deactivate them.

Inactive users cannot log in and cannot continue accessing POS through an old session.

## Demo Seeding

- Local/demo environments can run `php artisan db:seed`.
- Production seeding requires `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
- Never deploy demo credentials to production.
