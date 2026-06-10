<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Expense;
use App\Models\CashierShift;
use App\Models\StockMovement;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('view-reports');

        [$start, $end] = $this->dateRange($request);

        return Inertia::render('Reports', [
            'filters' => [
                'start_date' => $start->toDateString(),
                'end_date' => $end->copy()->subDay()->toDateString(),
            ],
            'report' => $this->report($start, $end),
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        Gate::authorize('view-reports');

        [$start, $end] = $this->dateRange($request);
        $validated = $request->validate([
            'type' => ['nullable', Rule::in(['orders', 'shifts', 'expenses', 'stock_movements'])],
            'cashier_id' => ['nullable', 'integer', 'exists:users,id'],
            'payment_method' => ['nullable', Rule::in(['Cash', 'QRIS', 'Debit', 'Credit'])],
            'status' => ['nullable', 'string', 'max:30'],
        ]);
        $type = $validated['type'] ?? 'orders';

        return response()->streamDownload(function () use ($type, $start, $end, $validated) {
            $handle = fopen('php://output', 'w');
            $this->writeCsv($handle, $type, $start, $end, $validated);
            fclose($handle);
        }, $type.'-'.$start->toDateString().'-'.$end->copy()->subDay()->toDateString().'.csv', [
            'Content-Type' => 'text/csv',
        ]);
    }

    private function dateRange(Request $request): array
    {
        $validated = $request->validate([
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
        ]);

        $start = Carbon::parse($validated['start_date'] ?? now()->toDateString())->startOfDay();
        $end = Carbon::parse($validated['end_date'] ?? $start->toDateString())->addDay()->startOfDay();

        return [$start, $end];
    }

    private function report(Carbon $start, Carbon $end): array
    {
        $base = Order::query()->revenue()->whereBetween('created_at', [$start, $end]);
        $sales = (int) (clone $base)->sum('total');
        $orders = (int) (clone $base)->count();
        $statusCounts = $this->orderStatusCounts($start, $end);
        $nonCompletedCount = (int) collect($statusCounts)
            ->reject(fn (array $row) => $row['status'] === Order::STATUS_COMPLETED)
            ->sum('count');
        $expenseTotal = (int) Expense::query()
            ->whereDate('expense_date', '>=', $start->toDateString())
            ->whereDate('expense_date', '<=', $end->copy()->subDay()->toDateString())
            ->sum('amount');
        $stockMovementCount = (int) StockMovement::query()
            ->whereBetween('created_at', [$start, $end])
            ->count();

        return [
            'summary' => [
                'sales' => $sales,
                'grossSales' => $sales,
                'expense' => $expenseTotal,
                'netSales' => $sales - $expenseTotal,
                'orders' => $orders,
                'averageOrder' => $orders > 0 ? (int) round($sales / $orders) : 0,
                'nonCompletedOrders' => $nonCompletedCount,
                'stockMovements' => $stockMovementCount,
            ],
            'orderStatusCounts' => $statusCounts,
            'topProducts' => $this->topProducts($start, $end),
            'salesByDay' => $this->salesByDay($start, $end),
            'salesByCashier' => $this->groupedOrders($start, $end, 'cashier_name', 'cashier'),
            'paymentMethods' => $this->groupedOrders($start, $end, 'payment_method', 'method'),
            'shiftBreakdown' => $this->shiftBreakdown($start, $end),
            'expenses' => $this->expenses($start, $end),
            'stockMovements' => $this->stockMovements($start, $end),
        ];
    }

    private function orderStatusCounts(Carbon $start, Carbon $end): array
    {
        $counts = Order::query()
            ->selectRaw('status, count(*) as count')
            ->whereBetween('created_at', [$start, $end])
            ->groupBy('status')
            ->pluck('count', 'status');

        return collect(Order::STATUSES)
            ->map(fn (string $status) => [
                'status' => $status,
                'count' => (int) ($counts[$status] ?? 0),
            ])
            ->all();
    }

    private function topProducts(Carbon $start, Carbon $end): array
    {
        return DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->selectRaw('order_items.menu_name as name, sum(order_items.quantity) as sold, sum(order_items.line_total) as total')
            ->where('orders.status', Order::STATUS_COMPLETED)
            ->whereBetween('orders.created_at', [$start, $end])
            ->groupBy('order_items.menu_name')
            ->orderByDesc('sold')
            ->limit(10)
            ->get()
            ->map(fn ($row) => ['name' => $row->name, 'sold' => (int) $row->sold, 'total' => (int) $row->total])
            ->all();
    }

    private function salesByDay(Carbon $start, Carbon $end): array
    {
        $dateExpression = match (DB::connection()->getDriverName()) {
            'mysql', 'mariadb' => 'DATE(created_at)',
            'pgsql' => 'created_at::date',
            'sqlsrv' => 'CAST(created_at AS date)',
            default => 'date(created_at)',
        };

        return Order::query()
            ->revenue()
            ->selectRaw($dateExpression.' as day, sum(total) as total, count(*) as orders')
            ->whereBetween('created_at', [$start, $end])
            ->groupBy('day')
            ->orderBy('day')
            ->get()
            ->map(fn ($row) => ['day' => (string) $row->day, 'total' => (int) $row->total, 'orders' => (int) $row->orders])
            ->all();
    }

    private function groupedOrders(Carbon $start, Carbon $end, string $column, string $label): array
    {
        return Order::query()
            ->revenue()
            ->selectRaw($column.' as '.$label.', sum(total) as total, count(*) as orders')
            ->whereBetween('created_at', [$start, $end])
            ->groupBy($column)
            ->orderByDesc('total')
            ->get()
            ->map(fn ($row) => [$label => $row->{$label}, 'total' => (int) $row->total, 'orders' => (int) $row->orders])
            ->all();
    }

    private function shiftBreakdown(Carbon $start, Carbon $end): array
    {
        return Order::query()
            ->revenue()
            ->selectRaw('cashier_shift_id, cashier_name, count(*) as orders, sum(total) as total')
            ->selectRaw("sum(case when payment_method = 'Cash' then total else 0 end) as cash")
            ->selectRaw("sum(case when payment_method = 'QRIS' then total else 0 end) as qris")
            ->selectRaw("sum(case when payment_method = 'Debit' then total else 0 end) as debit")
            ->selectRaw("sum(case when payment_method = 'Credit' then total else 0 end) as credit")
            ->whereBetween('created_at', [$start, $end])
            ->groupBy('cashier_shift_id', 'cashier_name')
            ->orderByDesc('total')
            ->get()
            ->map(fn ($row) => [
                'shiftId' => $row->cashier_shift_id,
                'cashier' => $row->cashier_name,
                'orders' => (int) $row->orders,
                'total' => (int) $row->total,
                'cash' => (int) $row->cash,
                'qris' => (int) $row->qris,
                'debit' => (int) $row->debit,
                'credit' => (int) $row->credit,
                'nonCash' => (int) $row->qris + (int) $row->debit + (int) $row->credit,
            ])
            ->all();
    }

    private function expenses(Carbon $start, Carbon $end): array
    {
        return Expense::query()
            ->whereDate('expense_date', '>=', $start->toDateString())
            ->whereDate('expense_date', '<=', $end->copy()->subDay()->toDateString())
            ->latest('expense_date')
            ->limit(20)
            ->get()
            ->map(fn (Expense $expense) => [
                'id' => $expense->id,
                'category' => $expense->category,
                'description' => $expense->description,
                'amount' => $expense->amount,
                'expenseDate' => $expense->expense_date->toDateString(),
            ])
            ->all();
    }

    private function stockMovements(Carbon $start, Carbon $end): array
    {
        return StockMovement::query()
            ->with(['menuItem', 'user'])
            ->whereBetween('created_at', [$start, $end])
            ->latest()
            ->limit(10)
            ->get()
            ->map(fn (StockMovement $movement) => [
                'id' => $movement->id,
                'time' => $movement->created_at?->toDateTimeString(),
                'menuItem' => $movement->menuItem?->name,
                'type' => $movement->type,
                'quantityChange' => $movement->quantity_change,
                'stockBefore' => $movement->stock_before,
                'stockAfter' => $movement->stock_after,
                'user' => $movement->user?->name,
            ])
            ->all();
    }

    private function writeCsv($handle, string $type, Carbon $start, Carbon $end, array $filters): void
    {
        match ($type) {
            'shifts' => $this->writeShiftCsv($handle, $start, $end, $filters),
            'expenses' => $this->writeExpenseCsv($handle, $start, $end, $filters),
            'stock_movements' => $this->writeStockMovementCsv($handle, $start, $end, $filters),
            default => $this->writeOrderCsv($handle, $start, $end, $filters),
        };
    }

    private function writeOrderCsv($handle, Carbon $start, Carbon $end, array $filters): void
    {
        $query = Order::query()
            ->whereBetween('created_at', [$start, $end])
            ->withCount('items');

        if (! empty($filters['cashier_id'])) {
            $query->where('user_id', $filters['cashier_id']);
        }

        if (! empty($filters['payment_method'])) {
            $query->where('payment_method', $filters['payment_method']);
        }

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        fputcsv($handle, ['Order Number', 'Date', 'Cashier', 'Payment', 'Status', 'Items', 'Subtotal', 'Discount', 'Service', 'Tax', 'Total']);

        $query->chunkById(500, function ($orders) use ($handle): void {
            foreach ($orders as $order) {
                fputcsv($handle, [
                    $this->csvValue($order->order_number),
                    $this->csvValue($order->created_at->format('Y-m-d H:i:s')),
                    $this->csvValue($order->cashier_name),
                    $this->csvValue($order->payment_method),
                    $this->csvValue($order->status),
                    $order->items_count,
                    $order->subtotal,
                    $order->discount_amount,
                    $order->service_amount,
                    $order->tax_amount,
                    $order->total,
                ]);
            }
        });
    }

    private function writeShiftCsv($handle, Carbon $start, Carbon $end, array $filters): void
    {
        $query = CashierShift::query()
            ->with('user')
            ->whereBetween('opened_at', [$start, $end]);

        if (! empty($filters['cashier_id'])) {
            $query->where('user_id', $filters['cashier_id']);
        }

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        fputcsv($handle, ['Shift ID', 'Cashier', 'Opened At', 'Closed At', 'Status', 'Opening Cash', 'Expected Cash', 'Closing Cash', 'Cash Difference', 'Cash Sales', 'QRIS', 'Debit', 'Credit', 'Non-Revenue Total']);

        $query->chunkById(500, function ($shifts) use ($handle): void {
            foreach ($shifts as $shift) {
                $reconciliation = $this->shiftReconciliation($shift);
                fputcsv($handle, [
                    $shift->id,
                    $this->csvValue($shift->user?->name),
                    $this->csvValue($shift->opened_at?->format('Y-m-d H:i:s')),
                    $this->csvValue($shift->closed_at?->format('Y-m-d H:i:s')),
                    $this->csvValue($shift->status),
                    $shift->opening_cash,
                    $shift->expected_cash ?? $reconciliation['expectedCash'],
                    $shift->closing_cash,
                    $shift->cash_difference,
                    $reconciliation['cashSales'],
                    $reconciliation['qrisManual'],
                    $reconciliation['debitSales'],
                    $reconciliation['creditSales'],
                    $reconciliation['nonRevenueTotal'],
                ]);
            }
        });
    }

    private function writeExpenseCsv($handle, Carbon $start, Carbon $end, array $filters): void
    {
        $query = Expense::query()
            ->with(['user', 'cashierShift'])
            ->whereDate('expense_date', '>=', $start->toDateString())
            ->whereDate('expense_date', '<=', $end->copy()->subDay()->toDateString());

        if (! empty($filters['cashier_id'])) {
            $cashierId = $filters['cashier_id'];
            $query->where(function ($query) use ($cashierId) {
                $query->where('user_id', $cashierId)
                    ->orWhereHas('cashierShift', fn ($shiftQuery) => $shiftQuery->where('user_id', $cashierId));
            });
        }

        fputcsv($handle, ['Expense ID', 'Date', 'Category', 'Description', 'Amount', 'Recorded By', 'Shift ID']);

        $query->chunkById(500, function ($expenses) use ($handle): void {
            foreach ($expenses as $expense) {
                fputcsv($handle, [
                    $expense->id,
                    $this->csvValue($expense->expense_date->toDateString()),
                    $this->csvValue($expense->category),
                    $this->csvValue($expense->description),
                    $expense->amount,
                    $this->csvValue($expense->user?->name),
                    $expense->cashier_shift_id,
                ]);
            }
        });
    }

    private function writeStockMovementCsv($handle, Carbon $start, Carbon $end, array $filters): void
    {
        $query = StockMovement::query()
            ->with(['menuItem', 'order', 'user'])
            ->whereBetween('created_at', [$start, $end]);

        if (! empty($filters['cashier_id'])) {
            $query->where('user_id', $filters['cashier_id']);
        }

        fputcsv($handle, ['Movement ID', 'Date', 'Menu Item', 'Type', 'Quantity Change', 'Stock Before', 'Stock After', 'Order Number', 'User', 'Reason']);

        $query->chunkById(500, function ($movements) use ($handle): void {
            foreach ($movements as $movement) {
                fputcsv($handle, [
                    $movement->id,
                    $this->csvValue($movement->created_at->format('Y-m-d H:i:s')),
                    $this->csvValue($movement->menuItem?->name),
                    $this->csvValue($movement->type),
                    $movement->quantity_change,
                    $movement->stock_before,
                    $movement->stock_after,
                    $this->csvValue($movement->order?->order_number),
                    $this->csvValue($movement->user?->name),
                    $this->csvValue($movement->reason),
                ]);
            }
        });
    }

    private function shiftReconciliation(CashierShift $shift): array
    {
        $orders = Order::query()
            ->where('cashier_shift_id', $shift->id)
            ->get(['status', 'payment_method', 'total']);
        $completed = $orders->where('status', Order::STATUS_COMPLETED);
        $cashSales = (int) $completed->where('payment_method', 'Cash')->sum('total');
        $qrisSales = (int) $completed->where('payment_method', 'QRIS')->sum('total');
        $debitSales = (int) $completed->where('payment_method', 'Debit')->sum('total');
        $creditSales = (int) $completed->where('payment_method', 'Credit')->sum('total');

        return [
            'cashSales' => $cashSales,
            'qrisManual' => $qrisSales,
            'debitSales' => $debitSales,
            'creditSales' => $creditSales,
            'nonRevenueTotal' => (int) $orders->whereIn('status', [
                Order::STATUS_CANCELLED,
                Order::STATUS_VOIDED,
                Order::STATUS_REFUNDED,
            ])->sum('total'),
            'expectedCash' => $shift->opening_cash + $cashSales,
        ];
    }

    private function csvValue(mixed $value): mixed
    {
        if (! is_string($value) || $value === '') {
            return $value;
        }

        return preg_match('/^[=+\-@\t\r]/', $value) ? "'".$value : $value;
    }
}
