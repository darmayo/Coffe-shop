<?php

use App\Models\CashierShift;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('cashier_shifts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamp('opened_at');
            $table->timestamp('closed_at')->nullable();
            $table->unsignedInteger('opening_cash');
            $table->unsignedInteger('closing_cash')->nullable();
            $table->unsignedInteger('expected_cash')->nullable();
            $table->integer('cash_difference')->nullable();
            $table->string('status', 20)->default(CashierShift::STATUS_OPEN)->index();
            $table->text('note')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'status']);
            $table->index('opened_at');
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->foreignId('cashier_shift_id')->nullable()->after('user_id')->constrained('cashier_shifts')->nullOnDelete();
            $table->index(['cashier_shift_id', 'payment_method']);
        });

        Schema::table('menu_items', function (Blueprint $table) {
            $table->boolean('track_stock')->default(false)->after('status')->index();
            $table->integer('stock_quantity')->nullable()->after('track_stock');
            $table->integer('low_stock_threshold')->nullable()->after('stock_quantity');
        });

        Schema::table('order_items', function (Blueprint $table) {
            $table->boolean('stock_deducted')->default(false)->after('note');
            $table->timestamp('stock_restored_at')->nullable()->after('stock_deducted');
        });

        Schema::create('expenses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('cashier_shift_id')->nullable()->constrained('cashier_shifts')->nullOnDelete();
            $table->string('category', 80);
            $table->text('description')->nullable();
            $table->unsignedInteger('amount');
            $table->date('expense_date')->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('expenses');

        Schema::table('order_items', function (Blueprint $table) {
            $table->dropColumn(['stock_deducted', 'stock_restored_at']);
        });

        Schema::table('menu_items', function (Blueprint $table) {
            $table->dropColumn(['track_stock', 'stock_quantity', 'low_stock_threshold']);
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->dropConstrainedForeignId('cashier_shift_id');
        });

        Schema::dropIfExists('cashier_shifts');
    }
};
