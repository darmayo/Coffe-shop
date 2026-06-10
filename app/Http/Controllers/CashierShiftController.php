<?php

namespace App\Http\Controllers;

use App\Models\CashierShift;
use App\Models\Order;
use App\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class CashierShiftController extends Controller
{
    public function __construct(private readonly AuditLogger $auditLogger)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['nullable', Rule::in([CashierShift::STATUS_OPEN, CashierShift::STATUS_CLOSED])],
            'cashier_id' => ['nullable', 'integer', 'exists:users,id'],
        ]);

        $query = CashierShift::query()->with('user')->latest('opened_at');

        if (Gate::allows('force-close-shift')) {
            if (! empty($validated['cashier_id'])) {
                $query->where('user_id', $validated['cashier_id']);
            }
        } else {
            $query->where('user_id', $request->user()->id);
        }

        if (! empty($validated['status'])) {
            $query->where('status', $validated['status']);
        }

        $shifts = $query->limit(Gate::allows('force-close-shift') ? 100 : 30)->get();

        return response()->json([
            'data' => $shifts->map(fn (CashierShift $shift) => $this->formatShift($shift))->all(),
        ]);
    }

    public function current(Request $request): JsonResponse
    {
        $shift = CashierShift::query()
            ->where('user_id', $request->user()->id)
            ->where('status', CashierShift::STATUS_OPEN)
            ->with('user')
            ->latest('opened_at')
            ->first();

        return response()->json([
            'data' => $shift ? $this->formatShift($shift) : null,
        ]);
    }

    public function open(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'opening_cash' => ['required', 'integer', 'min:0', 'max:999999999'],
            'note' => ['nullable', 'string', 'max:1000'],
        ]);

        $hasOpenShift = CashierShift::query()
            ->where('user_id', $request->user()->id)
            ->where('status', CashierShift::STATUS_OPEN)
            ->exists();

        if ($hasOpenShift) {
            throw ValidationException::withMessages([
                'shift' => 'You already have an open shift.',
            ]);
        }

        $shift = CashierShift::create([
            'user_id' => $request->user()->id,
            'opened_at' => now(),
            'opening_cash' => $validated['opening_cash'],
            'status' => CashierShift::STATUS_OPEN,
            'note' => $validated['note'] ?? null,
        ])->load('user');

        $this->auditLogger->log($request, 'shift.opened', $shift, null, $shift->toArray());

        return response()->json([
            'data' => $this->formatShift($shift),
        ], 201);
    }

    public function close(Request $request, CashierShift $shift): JsonResponse
    {
        if ($request->user()->id !== $shift->user_id && Gate::denies('force-close-shift')) {
            abort(403);
        }

        return $this->closeShift($request, $shift, false);
    }

    public function forceClose(Request $request, CashierShift $shift): JsonResponse
    {
        Gate::authorize('force-close-shift');

        return $this->closeShift($request, $shift, true);
    }

    private function closeShift(Request $request, CashierShift $shift, bool $force): JsonResponse
    {
        $validated = $request->validate([
            'closing_cash' => ['required', 'integer', 'min:0', 'max:999999999'],
            'note' => [$force ? 'required' : 'nullable', 'string', 'max:1000'],
        ]);

        $shift = DB::transaction(function () use ($request, $shift, $force, $validated): CashierShift {
            $shift = CashierShift::query()->lockForUpdate()->findOrFail($shift->id);

            if ($shift->status !== CashierShift::STATUS_OPEN) {
                throw ValidationException::withMessages([
                    'shift' => 'Shift is already closed.',
                ]);
            }

            $oldValues = $shift->toArray();
            $expectedCash = $this->expectedCash($shift);

            $shift->forceFill([
                'closed_at' => now(),
                'closing_cash' => $validated['closing_cash'],
                'expected_cash' => $expectedCash,
                'cash_difference' => $validated['closing_cash'] - $expectedCash,
                'status' => CashierShift::STATUS_CLOSED,
                'note' => $validated['note'] ?? $shift->note,
            ])->save();

            $this->auditLogger->log(
                $request,
                $force ? 'shift.force_closed' : 'shift.closed',
                $shift,
                $oldValues,
                $shift->fresh()->toArray(),
            );

            return $shift;
        });

        return response()->json([
            'data' => $this->formatShift($shift->fresh('user')),
        ]);
    }

    private function expectedCash(CashierShift $shift): int
    {
        return $shift->opening_cash + $this->reconciliation($shift)['cashSales'];
    }

    private function formatShift(CashierShift $shift): array
    {
        $reconciliation = $this->reconciliation($shift);

        return [
            'id' => $shift->id,
            'userId' => $shift->user_id,
            'cashier' => $shift->user?->name,
            'openedAt' => $shift->opened_at?->toDateTimeString(),
            'closedAt' => $shift->closed_at?->toDateTimeString(),
            'openingCash' => $shift->opening_cash,
            'closingCash' => $shift->closing_cash,
            'expectedCash' => $shift->expected_cash ?? $reconciliation['expectedCash'],
            'cashDifference' => $shift->cash_difference,
            'cashSales' => $reconciliation['cashSales'],
            'nonCashTotal' => $reconciliation['nonCashSales'],
            'transactionCount' => $reconciliation['transactionCount'],
            'reconciliation' => [
                ...$reconciliation,
                'closingCash' => $shift->closing_cash,
                'cashDifference' => $shift->cash_difference,
            ],
            'status' => $shift->status,
            'note' => $shift->note,
        ];
    }

    private function reconciliation(CashierShift $shift): array
    {
        $orders = Order::query()
            ->where('cashier_shift_id', $shift->id)
            ->get(['status', 'payment_method', 'total']);

        $completed = $orders->where('status', Order::STATUS_COMPLETED);
        $cashSales = (int) $completed->where('payment_method', 'Cash')->sum('total');
        $qrisSales = (int) $completed->where('payment_method', 'QRIS')->sum('total');
        $debitSales = (int) $completed->where('payment_method', 'Debit')->sum('total');
        $creditSales = (int) $completed->where('payment_method', 'Credit')->sum('total');
        $cancelledTotal = (int) $orders->where('status', Order::STATUS_CANCELLED)->sum('total');
        $voidedTotal = (int) $orders->where('status', Order::STATUS_VOIDED)->sum('total');
        $refundedTotal = (int) $orders->where('status', Order::STATUS_REFUNDED)->sum('total');

        return [
            'cashSales' => $cashSales,
            'qrisManual' => $qrisSales,
            'debitSales' => $debitSales,
            'creditSales' => $creditSales,
            'nonCashSales' => $qrisSales + $debitSales + $creditSales,
            'cancelledTotal' => $cancelledTotal,
            'voidedTotal' => $voidedTotal,
            'refundedTotal' => $refundedTotal,
            'nonRevenueTotal' => $cancelledTotal + $voidedTotal + $refundedTotal,
            'expectedCash' => $shift->opening_cash + $cashSales,
            'transactionCount' => $completed->count(),
        ];
    }
}
