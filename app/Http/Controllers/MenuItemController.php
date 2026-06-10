<?php

namespace App\Http\Controllers;

use App\Models\MenuItem;
use App\Models\StockMovement;
use App\Services\AuditLogger;
use App\Services\StockMovementRecorder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class MenuItemController extends Controller
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
        private readonly StockMovementRecorder $stockMovementRecorder,
    )
    {
    }

    public function index(): Response
    {
        Gate::authorize('manage-menu');

        return Inertia::render('MenuManagement', [
            'menuItems' => $this->menuItems(),
        ]);
    }

    public function apiIndex(): JsonResponse
    {
        return response()->json([
            'data' => $this->menuItems(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        Gate::authorize('manage-menu');

        $validated = $this->validated($request);

        if ($request->hasFile('image_file')) {
            $validated['image_path'] = $request->file('image_file')->store('menu-items', 'public');
        }

        $menuItem = MenuItem::create($validated);
        $this->auditLogger->log($request, 'menu.created', $menuItem, null, $menuItem->fresh()->toArray());

        return response()->json([
            'data' => $this->formatMenuItem($menuItem),
        ], 201);
    }

    public function update(Request $request, MenuItem $menuItem): JsonResponse
    {
        Gate::authorize('manage-menu');

        $oldValues = $menuItem->toArray();
        $validated = $this->validated($request);
        $oldImagePath = $menuItem->image_path;

        if ($request->hasFile('image_file')) {
            $validated['image_path'] = $request->file('image_file')->store('menu-items', 'public');
        }

        $menuItem->update($validated);

        if ($request->hasFile('image_file') && $oldImagePath) {
            Storage::disk('public')->delete($oldImagePath);
        }

        $this->auditLogger->log($request, 'menu.updated', $menuItem, $oldValues, $menuItem->fresh()->toArray());

        return response()->json([
            'data' => $this->formatMenuItem($menuItem),
        ]);
    }

    public function destroy(Request $request, MenuItem $menuItem): JsonResponse
    {
        Gate::authorize('manage-menu');

        $oldValues = $menuItem->toArray();
        $imagePath = $menuItem->image_path;

        $menuItem->delete();

        if ($imagePath) {
            Storage::disk('public')->delete($imagePath);
        }

        $this->auditLogger->log($request, 'menu.deleted', $menuItem, $oldValues, null);

        return response()->json(status: 204);
    }

    public function adjustStock(Request $request, MenuItem $menuItem): JsonResponse
    {
        Gate::authorize('manage-menu');

        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'not_in:0', 'min:-999999', 'max:999999'],
            'reason' => ['required', 'string', 'max:1000'],
        ]);

        $menuItem = DB::transaction(function () use ($request, $menuItem, $validated): MenuItem {
            $lockedMenuItem = MenuItem::query()->lockForUpdate()->findOrFail($menuItem->id);
            $this->assertStockTracked($lockedMenuItem);

            $stockBefore = $lockedMenuItem->stock_quantity ?? 0;
            $stockAfter = $stockBefore + $validated['quantity'];

            if ($stockAfter < 0) {
                throw ValidationException::withMessages([
                    'quantity' => 'Stock adjustment cannot make stock negative.',
                ]);
            }

            $oldValues = $lockedMenuItem->toArray();
            $lockedMenuItem->forceFill(['stock_quantity' => $stockAfter])->save();

            $movement = $this->stockMovementRecorder->record(
                $lockedMenuItem,
                StockMovement::TYPE_ADJUSTMENT,
                $validated['quantity'],
                $stockBefore,
                $stockAfter,
                $request->user(),
                reason: $validated['reason'],
            );

            $this->auditLogger->log($request, 'menu.stock_adjusted', $movement, $oldValues, $lockedMenuItem->fresh()->toArray());

            return $lockedMenuItem->fresh('latestStockMovement.user');
        });

        return response()->json([
            'data' => $this->formatMenuItem($menuItem),
        ]);
    }

    public function restock(Request $request, MenuItem $menuItem): JsonResponse
    {
        Gate::authorize('manage-menu');

        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:1', 'max:999999'],
            'reason' => ['required', 'string', 'max:1000'],
        ]);

        $menuItem = DB::transaction(function () use ($request, $menuItem, $validated): MenuItem {
            $lockedMenuItem = MenuItem::query()->lockForUpdate()->findOrFail($menuItem->id);
            $this->assertStockTracked($lockedMenuItem);

            $stockBefore = $lockedMenuItem->stock_quantity ?? 0;
            $stockAfter = $stockBefore + $validated['quantity'];
            $oldValues = $lockedMenuItem->toArray();

            $lockedMenuItem->forceFill(['stock_quantity' => $stockAfter])->save();

            $movement = $this->stockMovementRecorder->record(
                $lockedMenuItem,
                StockMovement::TYPE_RESTOCK,
                $validated['quantity'],
                $stockBefore,
                $stockAfter,
                $request->user(),
                reason: $validated['reason'],
            );

            $this->auditLogger->log($request, 'menu.stock_restocked', $movement, $oldValues, $lockedMenuItem->fresh()->toArray());

            return $lockedMenuItem->fresh('latestStockMovement.user');
        });

        return response()->json([
            'data' => $this->formatMenuItem($menuItem),
        ]);
    }

    private function validated(Request $request): array
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'category' => ['required', 'string', 'max:40'],
            'price' => ['required', 'integer', 'min:0', 'max:999999999'],
            'image_file' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'status' => ['required', Rule::in(MenuItem::STATUSES)],
            'track_stock' => ['sometimes', 'boolean'],
            'stock_quantity' => ['nullable', 'integer', 'min:0', 'max:999999'],
            'low_stock_threshold' => ['nullable', 'integer', 'min:0', 'max:999999'],
        ]);

        $validated['track_stock'] = (bool) ($validated['track_stock'] ?? false);

        if (! $validated['track_stock']) {
            $validated['stock_quantity'] = null;
            $validated['low_stock_threshold'] = null;
        }

        return $validated;
    }

    private function menuItems(): array
    {
        return MenuItem::query()
            ->with('latestStockMovement.user')
            ->orderBy('name')
            ->get()
            ->map(fn (MenuItem $menuItem) => $this->formatMenuItem($menuItem))
            ->all();
    }

    private function formatMenuItem(MenuItem $menuItem): array
    {
        return [
            'id' => $menuItem->id,
            'name' => $menuItem->name,
            'category' => $menuItem->category,
            'price' => $menuItem->price,
            'image' => $menuItem->imageUrl(),
            'imagePath' => $menuItem->image_path,
            'status' => $menuItem->status,
            'trackStock' => $menuItem->track_stock,
            'stockQuantity' => $menuItem->stock_quantity,
            'lowStockThreshold' => $menuItem->low_stock_threshold,
            'isOutOfStock' => $menuItem->isOutOfStock(),
            'isLowStock' => $menuItem->isLowStock(),
            'latestStockMovement' => $this->formatStockMovement($menuItem->latestStockMovement),
        ];
    }

    private function assertStockTracked(MenuItem $menuItem): void
    {
        if (! $menuItem->track_stock) {
            throw ValidationException::withMessages([
                'menu_item' => 'Stock is not tracked for this menu item.',
            ]);
        }
    }

    private function formatStockMovement(?StockMovement $movement): ?array
    {
        if (! $movement) {
            return null;
        }

        return [
            'id' => $movement->id,
            'type' => $movement->type,
            'quantityChange' => $movement->quantity_change,
            'stockBefore' => $movement->stock_before,
            'stockAfter' => $movement->stock_after,
            'reason' => $movement->reason,
            'user' => $movement->user?->name,
            'createdAt' => $movement->created_at?->toDateTimeString(),
        ];
    }
}
