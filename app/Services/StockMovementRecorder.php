<?php

namespace App\Services;

use App\Models\MenuItem;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\StockMovement;
use App\Models\User;

class StockMovementRecorder
{
    public function record(
        MenuItem $menuItem,
        string $type,
        int $quantityChange,
        ?int $stockBefore,
        ?int $stockAfter,
        ?User $user = null,
        ?Order $order = null,
        ?OrderItem $orderItem = null,
        ?string $reason = null,
    ): StockMovement {
        return StockMovement::create([
            'menu_item_id' => $menuItem->id,
            'order_id' => $order?->id,
            'order_item_id' => $orderItem?->id,
            'user_id' => $user?->id,
            'type' => $type,
            'quantity_change' => $quantityChange,
            'stock_before' => $stockBefore,
            'stock_after' => $stockAfter,
            'reason' => $reason,
        ]);
    }
}
