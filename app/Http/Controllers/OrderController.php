<?php

namespace App\Http\Controllers;

use App\Models\MenuItem;
use App\Models\Order;
use App\Models\CashierShift;
use App\Models\StockMovement;
use App\Services\AuditLogger;
use App\Services\StockMovementRecorder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
        private readonly StockMovementRecorder $stockMovementRecorder,
    )
    {
    }

    public function store(Request $request): JsonResponse
    {
        Gate::authorize('create-order');

        $validated = $request->validate([
            'items' => ['required', 'array', 'min:1', 'max:100'],
            'items.*.menu_item_id' => ['required', 'integer'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
            'items.*.note' => ['nullable', 'string', 'max:255'],
            'payment_method' => ['required', Rule::in(['Cash', 'QRIS', 'Debit', 'Credit'])],
            'paid_amount' => ['required', 'integer', 'min:0', 'max:999999999'],
            'service_type' => ['nullable', Rule::in(['Dine In', 'Take Away'])],
            'table_number' => ['nullable', 'string', 'max:30'],
            'customer_name' => ['nullable', 'string', 'max:255'],
            'order_note' => ['nullable', 'string', 'max:1000'],
        ]);

        $shift = CashierShift::query()
            ->where('user_id', $request->user()->id)
            ->where('status', CashierShift::STATUS_OPEN)
            ->first();

        if (! $shift) {
            throw ValidationException::withMessages([
                'shift' => 'Open a cashier shift before checkout.',
            ]);
        }

        $order = DB::transaction(function () use ($request, $validated, $shift): Order {
            $menuItems = MenuItem::query()
                ->whereIn('id', collect($validated['items'])->pluck('menu_item_id')->unique())
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $orderLines = [];
            $saleMovements = [];
            $subtotal = 0;

            foreach ($validated['items'] as $line) {
                $menuItem = $menuItems->get($line['menu_item_id']);

                if (! $menuItem || $menuItem->status !== MenuItem::STATUS_AVAILABLE || $menuItem->isOutOfStock()) {
                    throw ValidationException::withMessages([
                        'items' => 'Selected menu item is unavailable.',
                    ]);
                }

                if ($menuItem->track_stock && ($menuItem->stock_quantity ?? 0) < $line['quantity']) {
                    throw ValidationException::withMessages([
                        'items' => $menuItem->name.' stock is not enough.',
                    ]);
                }

                $lineTotal = $menuItem->price * $line['quantity'];
                $subtotal += $lineTotal;
                $stockDeducted = (bool) $menuItem->track_stock;
                $stockBefore = $menuItem->stock_quantity;
                $stockAfter = $stockBefore;

                if ($stockDeducted) {
                    $stockAfter = ($stockBefore ?? 0) - $line['quantity'];
                    $menuItem->forceFill(['stock_quantity' => $stockAfter])->save();
                }

                $lineIndex = count($orderLines);
                $orderLines[] = [
                    'menu_item_id' => $menuItem->id,
                    'menu_name' => $menuItem->name,
                    'unit_price' => $menuItem->price,
                    'quantity' => $line['quantity'],
                    'line_total' => $lineTotal,
                    'note' => $line['note'] ?? null,
                    'stock_deducted' => $stockDeducted,
                ];

                if ($stockDeducted) {
                    $saleMovements[$lineIndex] = [
                        'menu_item' => $menuItem,
                        'quantity_change' => -$line['quantity'],
                        'stock_before' => $stockBefore,
                        'stock_after' => $stockAfter,
                    ];
                }
            }

            $discount = $subtotal >= 100000 ? 5000 : 0;
            $service = (int) round(max($subtotal - $discount, 0) * 0.05);
            $tax = 0;
            $total = max($subtotal - $discount + $service + $tax, 0);

            if ($validated['paid_amount'] < $total) {
                throw ValidationException::withMessages([
                    'paid_amount' => 'Paid amount must be equal to or greater than total payment.',
                ]);
            }

            $order = Order::create([
                'order_number' => $this->makeOrderNumber(),
                'user_id' => $request->user()->id,
                'cashier_shift_id' => $shift->id,
                'cashier_name' => $request->user()->name,
                'service_type' => $validated['service_type'] ?? 'Dine In',
                'table_number' => $validated['table_number'] ?? null,
                'customer_name' => $validated['customer_name'] ?? null,
                'order_note' => $validated['order_note'] ?? null,
                'payment_method' => $validated['payment_method'],
                'status' => Order::STATUS_COMPLETED,
                'subtotal' => $subtotal,
                'discount_amount' => $discount,
                'service_amount' => $service,
                'tax_amount' => 0,
                'total' => $total,
                'paid_amount' => $validated['paid_amount'],
                'change_amount' => $validated['paid_amount'] - $total,
            ]);

            $createdItems = $order->items()->createMany($orderLines);

            foreach ($createdItems as $index => $orderItem) {
                if (! isset($saleMovements[$index])) {
                    continue;
                }

                $movement = $saleMovements[$index];

                $this->stockMovementRecorder->record(
                    $movement['menu_item'],
                    StockMovement::TYPE_SALE,
                    $movement['quantity_change'],
                    $movement['stock_before'],
                    $movement['stock_after'],
                    $request->user(),
                    $order,
                    $orderItem,
                    'Checkout sale',
                );
            }

            return $order->load('items');
        });

        $this->auditLogger->log($request, 'order.created', $order, null, $order->toArray());

        return response()->json([
            'data' => $this->formatReceipt($order),
        ], 201);
    }

    public function cancel(Request $request, Order $order): JsonResponse
    {
        Gate::authorize('cancel-order');

        return $this->transition($request, $order, Order::STATUS_CANCELLED, 'order.cancelled', 'cancelled_at', 'cancelled_by');
    }

    public function void(Request $request, Order $order): JsonResponse
    {
        Gate::authorize('void-order');

        return $this->transition($request, $order, Order::STATUS_VOIDED, 'order.voided', 'voided_at', 'voided_by');
    }

    public function refund(Request $request, Order $order): JsonResponse
    {
        Gate::authorize('refund-order');

        return $this->transition($request, $order, Order::STATUS_REFUNDED, 'order.refunded', 'refunded_at', 'refunded_by');
    }

    private function makeOrderNumber(): string
    {
        do {
            $number = 'TRX-'.now()->format('ymd').'-'.Str::upper(Str::random(6));
        } while (Order::where('order_number', $number)->exists());

        return $number;
    }

    private function formatReceipt(Order $order): array
    {
        return [
            'id' => $order->order_number,
            'date' => Carbon::parse($order->created_at)->locale('id')->translatedFormat('d M Y H:i'),
            'cashier' => $order->cashier_name,
            'cashierShiftId' => $order->cashier_shift_id,
            'serviceType' => $order->service_type,
            'status' => $order->status,
            'tableNumber' => $order->table_number,
            'customerName' => $order->customer_name,
            'orderNote' => $order->order_note,
            'items' => $order->items->map(fn ($item) => [
                'id' => $item->id,
                'name' => $item->menu_name,
                'price' => $item->unit_price,
                'quantity' => $item->quantity,
                'note' => $item->note,
            ])->all(),
            'totals' => [
                'subtotal' => $order->subtotal,
                'discount' => $order->discount_amount,
                'service' => $order->service_amount,
                'tax' => $order->tax_amount,
                'total' => $order->total,
            ],
            'payment' => [
                'method' => $order->payment_method,
                'paidAmount' => $order->paid_amount,
                'change' => $order->change_amount,
            ],
        ];
    }

    private function transition(
        Request $request,
        Order $order,
        string $status,
        string $action,
        string $timestampColumn,
        string $userColumn,
    ): JsonResponse {
        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:1000'],
        ]);

        $order = DB::transaction(function () use ($request, $order, $status, $timestampColumn, $userColumn, $validated): Order {
            $order = Order::query()->lockForUpdate()->findOrFail($order->id);

            if ($order->status !== Order::STATUS_COMPLETED) {
                throw ValidationException::withMessages([
                    'order' => 'Only completed orders can be changed.',
                ]);
            }

            $oldValues = $order->toArray();

            $order->forceFill([
                'status' => $status,
                $timestampColumn => now(),
                $userColumn => $request->user()->id,
                'reason' => $validated['reason'] ?? null,
            ])->save();

            $this->restoreStock($request, $order);
            $this->auditLogger->log($request, 'order.stock_restored', $order, $oldValues, $order->fresh()->toArray());

            return $order;
        });

        $this->auditLogger->log($request, $action, $order, null, $order->fresh()->toArray());

        return response()->json([
            'data' => $this->formatReceipt($order->fresh('items')),
        ]);
    }

    private function restoreStock(Request $request, Order $order): void
    {
        $items = $order->items()
            ->with('menuItem')
            ->lockForUpdate()
            ->get();

        foreach ($items as $item) {
            if (! $item->stock_deducted || $item->stock_restored_at || ! $item->menuItem) {
                continue;
            }

            $menuItem = MenuItem::query()->lockForUpdate()->find($item->menu_item_id);

            if (! $menuItem) {
                continue;
            }

            $stockBefore = $menuItem->stock_quantity;
            $stockAfter = ($stockBefore ?? 0) + $item->quantity;

            $menuItem->forceFill(['stock_quantity' => $stockAfter])->save();
            $item->forceFill(['stock_restored_at' => now()])->save();

            $this->stockMovementRecorder->record(
                $menuItem,
                StockMovement::TYPE_RESTORE,
                $item->quantity,
                $stockBefore,
                $stockAfter,
                $request->user(),
                $order,
                $item,
                $order->reason ?: 'Order stock restore',
            );
        }
    }
}
