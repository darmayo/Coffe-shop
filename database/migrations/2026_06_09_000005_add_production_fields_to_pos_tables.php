<?php

use App\Models\Order;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('menu_items', function (Blueprint $table) {
            $table->string('image_path')->nullable()->after('image');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->boolean('is_active')->default(true)->after('role')->index();
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->string('status', 20)->default(Order::STATUS_COMPLETED)->after('payment_method')->index();
            $table->string('table_number', 30)->nullable()->after('service_type');
            $table->string('customer_name')->nullable()->after('table_number');
            $table->text('order_note')->nullable()->after('customer_name');
            $table->unsignedInteger('tax_amount')->default(0)->after('service_amount');
            $table->timestamp('cancelled_at')->nullable();
            $table->foreignId('cancelled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('voided_at')->nullable();
            $table->foreignId('voided_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('refunded_at')->nullable();
            $table->foreignId('refunded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('reason')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropConstrainedForeignId('refunded_by');
            $table->dropConstrainedForeignId('voided_by');
            $table->dropConstrainedForeignId('cancelled_by');
            $table->dropColumn([
                'status',
                'table_number',
                'customer_name',
                'order_note',
                'tax_amount',
                'cancelled_at',
                'voided_at',
                'refunded_at',
                'reason',
            ]);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('is_active');
        });

        Schema::table('menu_items', function (Blueprint $table) {
            $table->dropColumn('image_path');
        });
    }
};
