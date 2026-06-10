<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Facades\Storage;

#[Fillable([
    'name',
    'category',
    'price',
    'image',
    'image_path',
    'status',
    'track_stock',
    'stock_quantity',
    'low_stock_threshold',
])]
class MenuItem extends Model
{
    use HasFactory;

    public const STATUS_AVAILABLE = 'Available';

    public const STATUS_SOLD_OUT = 'Sold Out';

    public const STATUS_HIDDEN = 'Hidden';

    public const STATUSES = [
        self::STATUS_AVAILABLE,
        self::STATUS_SOLD_OUT,
        self::STATUS_HIDDEN,
    ];

    protected function casts(): array
    {
        return [
            'price' => 'integer',
            'track_stock' => 'boolean',
            'stock_quantity' => 'integer',
            'low_stock_threshold' => 'integer',
        ];
    }

    public function imageUrl(): string
    {
        if ($this->image_path) {
            return Storage::disk('public')->url($this->image_path);
        }

        return $this->image ?: '/images/products/americano.png';
    }

    public function isOutOfStock(): bool
    {
        return $this->track_stock && ($this->stock_quantity ?? 0) <= 0;
    }

    public function isLowStock(): bool
    {
        if (! $this->track_stock || $this->low_stock_threshold === null) {
            return false;
        }

        return ($this->stock_quantity ?? 0) > 0
            && ($this->stock_quantity ?? 0) <= $this->low_stock_threshold;
    }

    public function stockMovements(): HasMany
    {
        return $this->hasMany(StockMovement::class);
    }

    public function latestStockMovement(): HasOne
    {
        return $this->hasOne(StockMovement::class)->latestOfMany();
    }
}
