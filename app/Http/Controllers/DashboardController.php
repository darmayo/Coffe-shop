<?php

namespace App\Http\Controllers;

use App\Models\Order;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(): Response
    {
        $start = Carbon::today();
        $end = Carbon::tomorrow();

        $orders = Order::query()
            ->revenue()
            ->whereBetween('created_at', [$start, $end])
            ->latest()
            ->withCount('items')
            ->limit(20)
            ->get();

        $sales = (int) Order::revenue()->whereBetween('created_at', [$start, $end])->sum('total');
        $orderCount = (int) Order::revenue()->whereBetween('created_at', [$start, $end])->count();

        return Inertia::render('Dashboard', [
            'summary' => [
                'sales' => $sales,
                'orders' => $orderCount,
                'averageOrder' => $orderCount > 0 ? (int) round($sales / $orderCount) : 0,
            ],
            'salesByHour' => $this->salesByHour($start, $end),
            'topProducts' => $this->topProducts($start, $end),
            'transactions' => $orders->map(fn (Order $order) => [
                'id' => $order->order_number,
                'cashier' => $order->cashier_name,
                'items' => $order->items_count,
                'method' => $order->payment_method,
                'total' => $order->total,
                'time' => $order->created_at->format('H:i'),
            ])->all(),
        ]);
    }

    private function salesByHour(Carbon $start, Carbon $end): array
    {
        $hourExpression = match (DB::connection()->getDriverName()) {
            'mysql', 'mariadb' => 'DATE_FORMAT(created_at, "%H")',
            'pgsql' => 'to_char(created_at, \'HH24\')',
            'sqlsrv' => 'FORMAT(created_at, \'HH\')',
            default => 'strftime("%H", created_at)',
        };

        $rows = Order::query()
            ->revenue()
            ->selectRaw($hourExpression.' as hour, count(*) as orders')
            ->whereBetween('created_at', [$start, $end])
            ->groupBy('hour')
            ->pluck('orders', 'hour');

        return collect(range(9, 21))
            ->map(fn (int $hour) => [
                'hour' => str_pad((string) $hour, 2, '0', STR_PAD_LEFT),
                'orders' => (int) ($rows[str_pad((string) $hour, 2, '0', STR_PAD_LEFT)] ?? 0),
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
            ->limit(5)
            ->get()
            ->map(fn ($row) => [
                'name' => $row->name,
                'sold' => (int) $row->sold,
                'total' => (int) $row->total,
            ])
            ->all();
    }
}
