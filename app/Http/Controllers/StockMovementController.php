<?php

namespace App\Http\Controllers;

use App\Models\StockMovement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class StockMovementController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        Gate::authorize('manage-menu');

        $validated = $request->validate([
            'type' => ['nullable', Rule::in(StockMovement::TYPES)],
            'menu_item_id' => ['nullable', 'integer', 'exists:menu_items,id'],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = StockMovement::query()
            ->with(['menuItem', 'order', 'user'])
            ->latest('created_at')
            ->latest('id');

        if (! empty($validated['type'])) {
            $query->where('type', $validated['type']);
        }

        if (! empty($validated['menu_item_id'])) {
            $query->where('menu_item_id', $validated['menu_item_id']);
        }

        if (! empty($validated['start_date'])) {
            $query->where('created_at', '>=', Carbon::parse($validated['start_date'])->startOfDay());
        }

        if (! empty($validated['end_date'])) {
            $query->where('created_at', '<', Carbon::parse($validated['end_date'])->addDay()->startOfDay());
        }

        $movements = $query->paginate($validated['per_page'] ?? 20);

        return response()->json([
            'data' => $movements->getCollection()->map(fn (StockMovement $movement) => [
                'id' => $movement->id,
                'time' => $movement->created_at?->toDateTimeString(),
                'menuItem' => $movement->menuItem?->name,
                'menuItemId' => $movement->menu_item_id,
                'orderNumber' => $movement->order?->order_number,
                'user' => $movement->user?->name,
                'type' => $movement->type,
                'quantityChange' => $movement->quantity_change,
                'stockBefore' => $movement->stock_before,
                'stockAfter' => $movement->stock_after,
                'reason' => $movement->reason,
            ])->all(),
            'meta' => [
                'currentPage' => $movements->currentPage(),
                'lastPage' => $movements->lastPage(),
                'perPage' => $movements->perPage(),
                'total' => $movements->total(),
            ],
        ]);
    }
}
