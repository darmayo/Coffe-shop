<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'menu_item_id',
    'order_id',
    'order_item_id',
    'user_id',
    'type',
    'quantity_change',
    'stock_before',
    'stock_after',
    'reason',
])]
class StockMovement extends Model
{
    use HasFactory;

    public const TYPE_SALE = 'sale';

    public const TYPE_RESTORE = 'restore';

    public const TYPE_ADJUSTMENT = 'adjustment';

    public const TYPE_RESTOCK = 'restock';

    public const TYPES = [
        self::TYPE_SALE,
        self::TYPE_RESTORE,
        self::TYPE_ADJUSTMENT,
        self::TYPE_RESTOCK,
    ];

    protected function casts(): array
    {
        return [
            'quantity_change' => 'integer',
            'stock_before' => 'integer',
            'stock_after' => 'integer',
        ];
    }

    public function menuItem(): BelongsTo
    {
        return $this->belongsTo(MenuItem::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function orderItem(): BelongsTo
    {
        return $this->belongsTo(OrderItem::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
