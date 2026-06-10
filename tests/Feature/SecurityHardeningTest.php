<?php

namespace Tests\Feature;

use App\Models\MenuItem;
use App\Models\Order;
use App\Models\CashierShift;
use App\Models\Expense;
use App\Models\AuditLog;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class SecurityHardeningTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_access_pos_or_management_routes(): void
    {
        foreach (['/pos', '/admin', '/menu', '/staff'] as $uri) {
            $this->get($uri)->assertRedirect('/login');
        }
    }

    public function test_cashier_can_access_pos_only(): void
    {
        $cashier = User::factory()->create(['role' => User::ROLE_CASHIER]);

        $this->actingAs($cashier)->get('/pos')->assertOk();
        $this->actingAs($cashier)->get('/admin')->assertForbidden();
        $this->actingAs($cashier)->get('/menu')->assertForbidden();
        $this->actingAs($cashier)->get('/staff')->assertForbidden();
    }

    public function test_admin_and_manager_can_access_pos_and_management_routes(): void
    {
        foreach ([User::ROLE_ADMIN, User::ROLE_MANAGER] as $role) {
            $user = User::factory()->create(['role' => $role]);

            foreach (['/pos', '/admin', '/menu', '/staff'] as $uri) {
                $this->actingAs($user)->get($uri)->assertOk();
            }
        }
    }

    public function test_unknown_role_is_forbidden(): void
    {
        $user = User::factory()->create(['role' => 'viewer']);

        $this->actingAs($user)->get('/pos')->assertForbidden();
    }

    public function test_order_is_persisted_with_server_calculated_totals(): void
    {
        $cashier = User::factory()->create(['role' => User::ROLE_CASHIER]);
        $americano = MenuItem::create([
            'name' => 'Americano',
            'category' => 'Coffee',
            'price' => 18000,
            'image' => '/images/products/americano.png',
            'status' => MenuItem::STATUS_AVAILABLE,
        ]);
        $latte = MenuItem::create([
            'name' => 'Vanilla Latte',
            'category' => 'Coffee',
            'price' => 25000,
            'image' => '/images/products/vanilla-latte.png',
            'status' => MenuItem::STATUS_AVAILABLE,
        ]);
        $shift = CashierShift::create([
            'user_id' => $cashier->id,
            'opened_at' => now(),
            'opening_cash' => 100000,
            'status' => CashierShift::STATUS_OPEN,
        ]);

        $response = $this->actingAs($cashier)->postJson('/api/orders', [
            'items' => [
                ['menu_item_id' => $americano->id, 'quantity' => 2],
                ['menu_item_id' => $latte->id, 'quantity' => 3],
            ],
            'payment_method' => 'Cash',
            'paid_amount' => 200000,
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.totals.subtotal', 111000)
            ->assertJsonPath('data.totals.discount', 5000)
            ->assertJsonPath('data.totals.service', 5300)
            ->assertJsonPath('data.totals.total', 111300)
            ->assertJsonPath('data.payment.change', 88700);

        $this->assertDatabaseHas('orders', [
            'user_id' => $cashier->id,
            'cashier_shift_id' => $shift->id,
            'status' => Order::STATUS_COMPLETED,
            'subtotal' => 111000,
            'discount_amount' => 5000,
            'service_amount' => 5300,
            'total' => 111300,
            'paid_amount' => 200000,
            'change_amount' => 88700,
        ]);
        $this->assertDatabaseHas('order_items', [
            'menu_item_id' => $latte->id,
            'menu_name' => 'Vanilla Latte',
            'unit_price' => 25000,
            'quantity' => 3,
            'line_total' => 75000,
        ]);
        $this->assertDatabaseHas('audit_logs', ['action' => 'order.created']);
    }

    public function test_unavailable_menu_item_is_rejected(): void
    {
        $cashier = User::factory()->create(['role' => User::ROLE_CASHIER]);
        $menuItem = MenuItem::create([
            'name' => 'Hidden Item',
            'category' => 'Coffee',
            'price' => 18000,
            'status' => MenuItem::STATUS_HIDDEN,
        ]);
        CashierShift::create([
            'user_id' => $cashier->id,
            'opened_at' => now(),
            'opening_cash' => 0,
            'status' => CashierShift::STATUS_OPEN,
        ]);

        $this->actingAs($cashier)->postJson('/api/orders', [
            'items' => [
                ['menu_item_id' => $menuItem->id, 'quantity' => 1],
            ],
            'payment_method' => 'Cash',
            'paid_amount' => 20000,
        ])->assertUnprocessable();

        $this->assertDatabaseCount('orders', 0);
    }

    public function test_cashier_cannot_checkout_without_open_shift_and_cannot_open_two_shifts(): void
    {
        $cashier = User::factory()->create(['role' => User::ROLE_CASHIER]);
        $menuItem = MenuItem::create([
            'name' => 'Americano',
            'category' => 'Coffee',
            'price' => 18000,
            'status' => MenuItem::STATUS_AVAILABLE,
        ]);

        $this->actingAs($cashier)->postJson('/api/orders', [
            'items' => [['menu_item_id' => $menuItem->id, 'quantity' => 1]],
            'payment_method' => 'Cash',
            'paid_amount' => 20000,
        ])->assertUnprocessable();

        $this->actingAs($cashier)->postJson('/api/shifts/open', [
            'opening_cash' => 100000,
            'note' => 'Morning',
        ])->assertCreated();
        $this->assertDatabaseHas('audit_logs', ['action' => 'shift.opened']);

        $this->actingAs($cashier)->postJson('/api/shifts/open', [
            'opening_cash' => 100000,
        ])->assertUnprocessable();
    }

    public function test_close_shift_calculates_expected_cash_and_shift_visibility_is_scoped(): void
    {
        $cashier = User::factory()->create(['role' => User::ROLE_CASHIER]);
        $otherCashier = User::factory()->create(['role' => User::ROLE_CASHIER]);
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $shift = CashierShift::create([
            'user_id' => $cashier->id,
            'opened_at' => now(),
            'opening_cash' => 100000,
            'status' => CashierShift::STATUS_OPEN,
        ]);
        CashierShift::create([
            'user_id' => $otherCashier->id,
            'opened_at' => now(),
            'opening_cash' => 50000,
            'status' => CashierShift::STATUS_OPEN,
        ]);
        Order::create([
            'order_number' => 'TRX-SHIFT-1',
            'user_id' => $cashier->id,
            'cashier_shift_id' => $shift->id,
            'cashier_name' => $cashier->name,
            'service_type' => 'Dine In',
            'payment_method' => 'Cash',
            'status' => Order::STATUS_COMPLETED,
            'subtotal' => 50000,
            'discount_amount' => 0,
            'service_amount' => 2500,
            'tax_amount' => 0,
            'total' => 52500,
            'paid_amount' => 60000,
            'change_amount' => 7500,
        ]);
        Order::create([
            'order_number' => 'TRX-SHIFT-2',
            'user_id' => $cashier->id,
            'cashier_shift_id' => $shift->id,
            'cashier_name' => $cashier->name,
            'service_type' => 'Dine In',
            'payment_method' => 'QRIS',
            'status' => Order::STATUS_COMPLETED,
            'subtotal' => 10000,
            'discount_amount' => 0,
            'service_amount' => 500,
            'tax_amount' => 0,
            'total' => 10500,
            'paid_amount' => 10500,
            'change_amount' => 0,
        ]);

        $this->actingAs($cashier)->getJson('/api/shifts')
            ->assertOk()
            ->assertJsonCount(1, 'data');
        $this->actingAs($admin)->getJson('/api/shifts')
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->actingAs($cashier)->postJson('/api/shifts/'.$shift->id.'/close', [
            'closing_cash' => 160000,
            'note' => 'Closed',
        ])->assertOk()
            ->assertJsonPath('data.expectedCash', 152500)
            ->assertJsonPath('data.cashDifference', 7500);
        $this->assertDatabaseHas('audit_logs', ['action' => 'shift.closed']);
    }

    public function test_menu_image_upload_is_stored_and_old_image_is_deleted(): void
    {
        Storage::fake('public');
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);

        $response = $this->actingAs($admin)->post('/api/menu-items', [
            'name' => 'Piccolo',
            'category' => 'Coffee',
            'price' => 22000,
            'status' => MenuItem::STATUS_AVAILABLE,
            'image_file' => UploadedFile::fake()->image('piccolo.jpg')->size(512),
        ]);

        $response->assertCreated();
        $menuItem = MenuItem::firstWhere('name', 'Piccolo');
        Storage::disk('public')->assertExists($menuItem->image_path);
        $oldPath = $menuItem->image_path;

        $this->actingAs($admin)->post('/api/menu-items/'.$menuItem->id, [
            '_method' => 'PUT',
            'name' => 'Piccolo',
            'category' => 'Coffee',
            'price' => 23000,
            'status' => MenuItem::STATUS_AVAILABLE,
            'image_file' => UploadedFile::fake()->image('piccolo-new.webp')->size(512),
        ])->assertOk();

        $menuItem->refresh();
        Storage::disk('public')->assertMissing($oldPath);
        Storage::disk('public')->assertExists($menuItem->image_path);
        $this->assertDatabaseHas('audit_logs', ['action' => 'menu.updated']);
    }

    public function test_menu_image_rejects_non_image_and_large_file(): void
    {
        Storage::fake('public');
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $payload = [
            'name' => 'Invalid Upload',
            'category' => 'Coffee',
            'price' => 22000,
            'status' => MenuItem::STATUS_AVAILABLE,
        ];

        $this->actingAs($admin)->post('/api/menu-items', [
            ...$payload,
            'image_file' => UploadedFile::fake()->create('file.txt', 10, 'text/plain'),
        ])->assertSessionHasErrors('image_file');

        $this->actingAs($admin)->post('/api/menu-items', [
            ...$payload,
            'image_file' => UploadedFile::fake()->image('large.png')->size(2049),
        ])->assertSessionHasErrors('image_file');
    }

    public function test_admin_can_crud_staff_and_manager_cannot_modify_admin(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $manager = User::factory()->create(['role' => User::ROLE_MANAGER]);

        $create = $this->actingAs($admin)->postJson('/api/staff', [
            'name' => 'Cashier One',
            'email' => 'cashier.one@example.com',
            'role' => User::ROLE_CASHIER,
            'is_active' => true,
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
        ]);

        $create->assertCreated();
        $cashier = User::firstWhere('email', 'cashier.one@example.com');
        $this->assertTrue(Hash::check('Password123!', $cashier->password));
        $this->assertDatabaseHas('audit_logs', ['action' => 'user.created']);

        $this->actingAs($admin)->putJson('/api/staff/'.$cashier->id, [
            'name' => 'Cashier Updated',
            'email' => 'cashier.one@example.com',
            'role' => User::ROLE_MANAGER,
            'is_active' => true,
        ])->assertOk();
        $this->assertDatabaseHas('audit_logs', ['action' => 'user.role_updated']);

        $this->actingAs($manager)->putJson('/api/staff/'.$admin->id, [
            'name' => $admin->name,
            'email' => $admin->email,
            'role' => User::ROLE_ADMIN,
            'is_active' => true,
        ])->assertForbidden();

        $this->actingAs($admin)->deleteJson('/api/staff/'.$cashier->id)->assertOk();
        $this->assertFalse($cashier->fresh()->is_active);
    }

    public function test_cashier_cannot_access_staff_management_and_inactive_user_cannot_login_or_use_pos(): void
    {
        $cashier = User::factory()->create(['role' => User::ROLE_CASHIER]);
        $inactive = User::factory()->create(['role' => User::ROLE_CASHIER, 'is_active' => false]);

        $this->actingAs($cashier)->get('/staff')->assertForbidden();
        $this->actingAs($cashier)->getJson('/api/staff')->assertForbidden();

        $this->post('/logout');

        $this->post('/login', [
            'email' => $inactive->email,
            'password' => 'password',
        ])->assertSessionHasErrors('email');
        $this->assertGuest();

        foreach (['/pos', '/dashboard', '/profile', '/pos-profile', '/ps-profile'] as $uri) {
            $this->actingAs($inactive)->get($uri)->assertForbidden();
        }
    }

    public function test_order_can_be_voided_and_revenue_excludes_it(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $cashier = User::factory()->create(['role' => User::ROLE_CASHIER]);
        $order = Order::create([
            'order_number' => 'TRX-TEST-VOID',
            'user_id' => $cashier->id,
            'cashier_name' => $cashier->name,
            'service_type' => 'Dine In',
            'payment_method' => 'Cash',
            'status' => Order::STATUS_COMPLETED,
            'subtotal' => 50000,
            'discount_amount' => 0,
            'service_amount' => 2500,
            'tax_amount' => 0,
            'total' => 52500,
            'paid_amount' => 60000,
            'change_amount' => 7500,
        ]);

        $this->actingAs($cashier)->postJson('/api/orders/'.$order->id.'/void', [
            'reason' => 'Wrong order',
        ])->assertForbidden();

        $this->actingAs($admin)->postJson('/api/orders/'.$order->id.'/void', [
            'reason' => 'Wrong order',
        ])->assertOk();

        $this->assertSame(Order::STATUS_VOIDED, $order->fresh()->status);
        $this->assertDatabaseHas('audit_logs', ['action' => 'order.voided']);
        $this->assertSame(0, (int) Order::revenue()->sum('total'));
    }

    public function test_stock_decrements_on_checkout_and_restores_once_on_void(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $cashier = User::factory()->create(['role' => User::ROLE_CASHIER]);
        CashierShift::create([
            'user_id' => $cashier->id,
            'opened_at' => now(),
            'opening_cash' => 0,
            'status' => CashierShift::STATUS_OPEN,
        ]);
        $menuItem = MenuItem::create([
            'name' => 'Stocked Coffee',
            'category' => 'Coffee',
            'price' => 10000,
            'status' => MenuItem::STATUS_AVAILABLE,
            'track_stock' => true,
            'stock_quantity' => 3,
            'low_stock_threshold' => 2,
        ]);

        $this->actingAs($cashier)->postJson('/api/orders', [
            'items' => [['menu_item_id' => $menuItem->id, 'quantity' => 2]],
            'payment_method' => 'Cash',
            'paid_amount' => 30000,
        ])->assertCreated();

        $this->assertSame(1, $menuItem->fresh()->stock_quantity);
        $order = Order::first();

        $this->actingAs($admin)->postJson('/api/orders/'.$order->id.'/void', [
            'reason' => 'Test restore',
        ])->assertOk();
        $this->assertSame(3, $menuItem->fresh()->stock_quantity);

        $this->actingAs($admin)->postJson('/api/orders/'.$order->id.'/refund', [
            'reason' => 'Double restore attempt',
        ])->assertUnprocessable();
        $this->assertSame(3, $menuItem->fresh()->stock_quantity);
        $this->assertDatabaseHas('audit_logs', ['action' => 'order.stock_restored']);
    }

    public function test_checkout_fails_when_stock_is_not_enough_and_untracked_item_ignores_stock(): void
    {
        $cashier = User::factory()->create(['role' => User::ROLE_CASHIER]);
        CashierShift::create([
            'user_id' => $cashier->id,
            'opened_at' => now(),
            'opening_cash' => 0,
            'status' => CashierShift::STATUS_OPEN,
        ]);
        $tracked = MenuItem::create([
            'name' => 'Limited Coffee',
            'category' => 'Coffee',
            'price' => 10000,
            'status' => MenuItem::STATUS_AVAILABLE,
            'track_stock' => true,
            'stock_quantity' => 1,
        ]);
        $untracked = MenuItem::create([
            'name' => 'Unlimited Coffee',
            'category' => 'Coffee',
            'price' => 10000,
            'status' => MenuItem::STATUS_AVAILABLE,
            'track_stock' => false,
            'stock_quantity' => 0,
        ]);

        $this->actingAs($cashier)->postJson('/api/orders', [
            'items' => [['menu_item_id' => $tracked->id, 'quantity' => 2]],
            'payment_method' => 'Cash',
            'paid_amount' => 30000,
        ])->assertUnprocessable();

        $this->actingAs($cashier)->postJson('/api/orders', [
            'items' => [['menu_item_id' => $untracked->id, 'quantity' => 2]],
            'payment_method' => 'Cash',
            'paid_amount' => 30000,
        ])->assertCreated();
    }

    public function test_menu_response_includes_low_stock_data(): void
    {
        $cashier = User::factory()->create(['role' => User::ROLE_CASHIER]);
        MenuItem::create([
            'name' => 'Low Stock Coffee',
            'category' => 'Coffee',
            'price' => 10000,
            'status' => MenuItem::STATUS_AVAILABLE,
            'track_stock' => true,
            'stock_quantity' => 2,
            'low_stock_threshold' => 3,
        ]);

        $this->actingAs($cashier)->getJson('/api/menu-items')
            ->assertOk()
            ->assertJsonPath('data.0.isLowStock', true)
            ->assertJsonPath('data.0.stockQuantity', 2);
    }

    public function test_expense_authorization_and_report_net_sales(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $cashier = User::factory()->create(['role' => User::ROLE_CASHIER]);

        $this->actingAs($cashier)->postJson('/api/expenses', [
            'category' => 'Supplies',
            'amount' => 10000,
            'expense_date' => '2026-06-09',
        ])->assertForbidden();

        $this->actingAs($admin)->postJson('/api/expenses', [
            'category' => 'Supplies',
            'description' => 'Milk',
            'amount' => 10000,
            'expense_date' => '2026-06-09',
        ])->assertCreated();
        $this->assertDatabaseHas('audit_logs', ['action' => 'expense.created']);

        Order::create([
            'order_number' => 'TRX-NET-1',
            'user_id' => $cashier->id,
            'cashier_name' => $cashier->name,
            'service_type' => 'Dine In',
            'payment_method' => 'Cash',
            'status' => Order::STATUS_COMPLETED,
            'subtotal' => 50000,
            'discount_amount' => 0,
            'service_amount' => 0,
            'tax_amount' => 0,
            'total' => 50000,
            'paid_amount' => 50000,
            'change_amount' => 0,
            'created_at' => '2026-06-09 10:00:00',
            'updated_at' => '2026-06-09 10:00:00',
        ]);

        $this->actingAs($admin)->get('/reports?start_date=2026-06-09&end_date=2026-06-09')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('report.summary.grossSales', 50000)
                ->where('report.summary.expense', 10000)
                ->where('report.summary.netSales', 40000));
    }

    public function test_report_filters_date_and_exports_csv(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $cashier = User::factory()->create(['role' => User::ROLE_CASHIER]);

        Order::create([
            'order_number' => 'TRX-REPORT-1',
            'user_id' => $cashier->id,
            'cashier_name' => $cashier->name,
            'service_type' => 'Dine In',
            'payment_method' => 'Cash',
            'status' => Order::STATUS_COMPLETED,
            'subtotal' => 100000,
            'discount_amount' => 5000,
            'service_amount' => 4750,
            'tax_amount' => 0,
            'total' => 99750,
            'paid_amount' => 100000,
            'change_amount' => 250,
            'created_at' => '2026-06-09 10:00:00',
            'updated_at' => '2026-06-09 10:00:00',
        ]);
        Order::create([
            'order_number' => 'TRX-REPORT-2',
            'user_id' => $cashier->id,
            'cashier_name' => $cashier->name,
            'service_type' => 'Dine In',
            'payment_method' => 'Cash',
            'status' => Order::STATUS_REFUNDED,
            'subtotal' => 100000,
            'discount_amount' => 0,
            'service_amount' => 0,
            'tax_amount' => 0,
            'total' => 100000,
            'paid_amount' => 100000,
            'change_amount' => 0,
            'created_at' => '2026-06-09 12:00:00',
            'updated_at' => '2026-06-09 12:00:00',
        ]);

        $this->actingAs($admin)->get('/reports?start_date=2026-06-09&end_date=2026-06-09')
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('report.summary.sales', 99750));

        $this->actingAs($admin)->get('/reports/export?start_date=2026-06-09&end_date=2026-06-09')
            ->assertOk()
            ->assertHeader('content-type', 'text/csv; charset=UTF-8');
    }

    public function test_stock_movements_are_recorded_for_sale_and_each_restore_action(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);

        foreach (['cancel', 'void', 'refund'] as $action) {
            $cashier = User::factory()->create(['role' => User::ROLE_CASHIER]);
            CashierShift::create([
                'user_id' => $cashier->id,
                'opened_at' => now(),
                'opening_cash' => 0,
                'status' => CashierShift::STATUS_OPEN,
            ]);
            $menuItem = MenuItem::create([
                'name' => 'Tracked '.$action,
                'category' => 'Coffee',
                'price' => 10000,
                'status' => MenuItem::STATUS_AVAILABLE,
                'track_stock' => true,
                'stock_quantity' => 5,
            ]);

            $this->actingAs($cashier)->postJson('/api/orders', [
                'items' => [['menu_item_id' => $menuItem->id, 'quantity' => 2]],
                'payment_method' => 'Cash',
                'paid_amount' => 30000,
            ])->assertCreated();

            $order = Order::latest('id')->first();
            $orderItem = $order->items()->first();

            $this->assertSame(3, $menuItem->fresh()->stock_quantity);
            $this->assertDatabaseHas('stock_movements', [
                'menu_item_id' => $menuItem->id,
                'order_id' => $order->id,
                'order_item_id' => $orderItem->id,
                'type' => StockMovement::TYPE_SALE,
                'quantity_change' => -2,
                'stock_before' => 5,
                'stock_after' => 3,
            ]);

            $this->actingAs($admin)->postJson('/api/orders/'.$order->id.'/'.$action, [
                'reason' => 'Restore test',
            ])->assertOk();

            $this->assertSame(5, $menuItem->fresh()->stock_quantity);
            $this->assertDatabaseHas('stock_movements', [
                'menu_item_id' => $menuItem->id,
                'order_id' => $order->id,
                'order_item_id' => $orderItem->id,
                'type' => StockMovement::TYPE_RESTORE,
                'quantity_change' => 2,
                'stock_before' => 3,
                'stock_after' => 5,
            ]);

            $this->actingAs($admin)->postJson('/api/orders/'.$order->id.'/'.$action, [
                'reason' => 'Second restore attempt',
            ])->assertUnprocessable();
            $this->assertSame(1, StockMovement::query()
                ->where('order_id', $order->id)
                ->where('type', StockMovement::TYPE_RESTORE)
                ->count());
        }
    }

    public function test_admin_and_manager_can_adjust_or_restock_but_cashier_cannot(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $manager = User::factory()->create(['role' => User::ROLE_MANAGER]);
        $cashier = User::factory()->create(['role' => User::ROLE_CASHIER]);
        $menuItem = MenuItem::create([
            'name' => 'Managed Stock',
            'category' => 'Coffee',
            'price' => 10000,
            'status' => MenuItem::STATUS_AVAILABLE,
            'track_stock' => true,
            'stock_quantity' => 5,
        ]);

        $this->actingAs($cashier)->postJson('/api/menu-items/'.$menuItem->id.'/restock', [
            'quantity' => 1,
            'reason' => 'Cashier attempt',
        ])->assertForbidden();
        $this->actingAs($cashier)->postJson('/api/menu-items/'.$menuItem->id.'/stock-adjust', [
            'quantity' => 1,
            'reason' => 'Cashier attempt',
        ])->assertForbidden();

        $this->actingAs($manager)->postJson('/api/menu-items/'.$menuItem->id.'/restock', [
            'quantity' => 4,
            'reason' => 'Supplier delivery',
        ])->assertOk()
            ->assertJsonPath('data.stockQuantity', 9);

        $this->actingAs($admin)->postJson('/api/menu-items/'.$menuItem->id.'/stock-adjust', [
            'quantity' => -3,
            'reason' => 'Count correction',
        ])->assertOk()
            ->assertJsonPath('data.stockQuantity', 6);

        $this->actingAs($admin)->postJson('/api/menu-items/'.$menuItem->id.'/restock', [
            'quantity' => 1,
        ])->assertUnprocessable();

        $this->assertDatabaseHas('stock_movements', ['type' => StockMovement::TYPE_RESTOCK, 'quantity_change' => 4]);
        $this->assertDatabaseHas('stock_movements', ['type' => StockMovement::TYPE_ADJUSTMENT, 'quantity_change' => -3]);
        $this->assertDatabaseHas('audit_logs', ['action' => 'menu.stock_restocked']);
        $this->assertDatabaseHas('audit_logs', ['action' => 'menu.stock_adjusted']);
    }

    public function test_force_close_shift_authorization_and_audit(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $manager = User::factory()->create(['role' => User::ROLE_MANAGER]);
        $cashier = User::factory()->create(['role' => User::ROLE_CASHIER]);
        $shift = CashierShift::create([
            'user_id' => $cashier->id,
            'opened_at' => now(),
            'opening_cash' => 100000,
            'status' => CashierShift::STATUS_OPEN,
        ]);

        $this->actingAs($cashier)->postJson('/api/shifts/'.$shift->id.'/force-close', [
            'closing_cash' => 100000,
            'note' => 'Cashier attempt',
        ])->assertForbidden();
        $this->actingAs($admin)->postJson('/api/shifts/'.$shift->id.'/force-close', [
            'closing_cash' => 100000,
        ])->assertUnprocessable();
        $this->actingAs($manager)->postJson('/api/shifts/'.$shift->id.'/force-close', [
            'closing_cash' => 100000,
            'note' => 'Manager close',
        ])->assertOk()
            ->assertJsonPath('data.status', CashierShift::STATUS_CLOSED);

        $this->assertDatabaseHas('audit_logs', ['action' => 'shift.force_closed']);
    }

    public function test_expense_update_delete_audit_and_net_sales_recalculation(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $cashier = User::factory()->create(['role' => User::ROLE_CASHIER]);
        $this->createOrder($cashier, [
            'order_number' => 'TRX-EXPENSE-NET',
            'total' => 50000,
            'created_at' => '2026-06-09 10:00:00',
            'updated_at' => '2026-06-09 10:00:00',
        ]);

        $expense = Expense::create([
            'user_id' => $admin->id,
            'category' => 'Supplies',
            'description' => 'Milk',
            'amount' => 10000,
            'expense_date' => '2026-06-09',
        ]);

        $this->actingAs($cashier)->putJson('/api/expenses/'.$expense->id, [
            'category' => 'Supplies',
            'amount' => 20000,
            'expense_date' => '2026-06-09',
        ])->assertForbidden();

        $this->actingAs($admin)->putJson('/api/expenses/'.$expense->id, [
            'category' => 'Supplies',
            'description' => 'Beans',
            'amount' => 20000,
            'expense_date' => '2026-06-09',
        ])->assertOk();
        $this->assertDatabaseHas('audit_logs', ['action' => 'expense.updated']);

        $this->actingAs($admin)->get('/reports?start_date=2026-06-09&end_date=2026-06-09')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('report.summary.expense', 20000)
                ->where('report.summary.netSales', 30000));

        $this->actingAs($cashier)->deleteJson('/api/expenses/'.$expense->id)->assertForbidden();
        $this->actingAs($admin)->deleteJson('/api/expenses/'.$expense->id)->assertNoContent();
        $this->assertSoftDeleted('expenses', ['id' => $expense->id]);
        $this->assertDatabaseHas('audit_logs', ['action' => 'expense.deleted']);

        $this->actingAs($admin)->get('/reports?start_date=2026-06-09&end_date=2026-06-09')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('report.summary.expense', 0)
                ->where('report.summary.netSales', 50000));
    }

    public function test_operational_exports_are_csv_and_admin_only(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $cashier = User::factory()->create(['role' => User::ROLE_CASHIER]);
        $shift = CashierShift::create([
            'user_id' => $cashier->id,
            'opened_at' => '2026-06-09 08:00:00',
            'opening_cash' => 50000,
            'status' => CashierShift::STATUS_OPEN,
        ]);
        $order = $this->createOrder($cashier, [
            'order_number' => 'TRX-EXPORT-1',
            'cashier_shift_id' => $shift->id,
            'payment_method' => 'Debit',
            'created_at' => '2026-06-09 10:00:00',
            'updated_at' => '2026-06-09 10:00:00',
        ]);
        Expense::create([
            'user_id' => $admin->id,
            'cashier_shift_id' => $shift->id,
            'category' => 'Supplies',
            'amount' => 10000,
            'expense_date' => '2026-06-09',
        ]);
        $menuItem = MenuItem::create([
            'name' => 'Export Stock',
            'category' => 'Coffee',
            'price' => 10000,
            'status' => MenuItem::STATUS_AVAILABLE,
            'track_stock' => true,
            'stock_quantity' => 10,
        ]);
        StockMovement::create([
            'menu_item_id' => $menuItem->id,
            'order_id' => $order->id,
            'user_id' => $cashier->id,
            'type' => StockMovement::TYPE_SALE,
            'quantity_change' => -1,
            'stock_before' => 10,
            'stock_after' => 9,
        ]);

        $this->actingAs($cashier)->get('/reports/export?type=orders&start_date=2026-06-09&end_date=2026-06-09')
            ->assertForbidden();

        foreach (['orders', 'shifts', 'expenses', 'stock_movements'] as $type) {
            $this->actingAs($admin)->get('/reports/export?type='.$type.'&start_date=2026-06-09&end_date=2026-06-09')
                ->assertOk()
                ->assertHeader('content-type', 'text/csv; charset=UTF-8');
        }
    }

    public function test_shift_reconciliation_calculation_excludes_non_completed_revenue(): void
    {
        $cashier = User::factory()->create(['role' => User::ROLE_CASHIER]);
        $shift = CashierShift::create([
            'user_id' => $cashier->id,
            'opened_at' => now(),
            'opening_cash' => 100000,
            'status' => CashierShift::STATUS_OPEN,
        ]);

        $this->createOrder($cashier, ['order_number' => 'TRX-REC-CASH', 'cashier_shift_id' => $shift->id, 'payment_method' => 'Cash', 'total' => 10000]);
        $this->createOrder($cashier, ['order_number' => 'TRX-REC-QRIS', 'cashier_shift_id' => $shift->id, 'payment_method' => 'QRIS', 'total' => 20000]);
        $this->createOrder($cashier, ['order_number' => 'TRX-REC-DEBIT', 'cashier_shift_id' => $shift->id, 'payment_method' => 'Debit', 'total' => 30000]);
        $this->createOrder($cashier, ['order_number' => 'TRX-REC-CREDIT', 'cashier_shift_id' => $shift->id, 'payment_method' => 'Credit', 'total' => 40000]);
        $this->createOrder($cashier, ['order_number' => 'TRX-REC-CANCEL', 'cashier_shift_id' => $shift->id, 'status' => Order::STATUS_CANCELLED, 'total' => 50000]);
        $this->createOrder($cashier, ['order_number' => 'TRX-REC-VOID', 'cashier_shift_id' => $shift->id, 'status' => Order::STATUS_VOIDED, 'total' => 60000]);
        $this->createOrder($cashier, ['order_number' => 'TRX-REC-REFUND', 'cashier_shift_id' => $shift->id, 'status' => Order::STATUS_REFUNDED, 'total' => 70000]);

        $this->actingAs($cashier)->getJson('/api/shifts/current')
            ->assertOk()
            ->assertJsonPath('data.expectedCash', 110000)
            ->assertJsonPath('data.reconciliation.cashSales', 10000)
            ->assertJsonPath('data.reconciliation.qrisManual', 20000)
            ->assertJsonPath('data.reconciliation.debitSales', 30000)
            ->assertJsonPath('data.reconciliation.creditSales', 40000)
            ->assertJsonPath('data.reconciliation.nonCashSales', 90000)
            ->assertJsonPath('data.reconciliation.nonRevenueTotal', 180000)
            ->assertJsonPath('data.transactionCount', 4);
    }

    public function test_admin_operations_page_and_new_viewer_endpoints_are_admin_only(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $manager = User::factory()->create(['role' => User::ROLE_MANAGER]);
        $cashier = User::factory()->create(['role' => User::ROLE_CASHIER]);
        $menuItem = MenuItem::create([
            'name' => 'Movement Viewer Coffee',
            'category' => 'Coffee',
            'price' => 10000,
            'status' => MenuItem::STATUS_AVAILABLE,
            'track_stock' => true,
            'stock_quantity' => 10,
        ]);
        StockMovement::create([
            'menu_item_id' => $menuItem->id,
            'user_id' => $admin->id,
            'type' => StockMovement::TYPE_ADJUSTMENT,
            'quantity_change' => 2,
            'stock_before' => 8,
            'stock_after' => 10,
            'reason' => 'Count correction',
        ]);
        AuditLog::create([
            'user_id' => $admin->id,
            'action' => 'menu.stock_adjusted',
            'auditable_type' => StockMovement::class,
            'auditable_id' => 1,
            'old_values' => ['stock_quantity' => 8, 'remember_token' => 'hidden', 'nested' => ['session_id' => 'hidden']],
            'new_values' => ['stock_quantity' => 10, 'api_token' => 'hidden', 'password' => 'hidden'],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'phpunit',
        ]);

        $this->get('/admin/operations')->assertRedirect('/login');
        $this->getJson('/api/audit-logs')->assertUnauthorized();
        $this->actingAs($cashier)->get('/admin/operations')->assertForbidden();
        $this->actingAs($admin)->get('/admin/operations')->assertOk();
        $this->actingAs($manager)->get('/admin/operations')->assertOk();

        $this->actingAs($cashier)->getJson('/api/audit-logs')->assertForbidden();
        $this->actingAs($admin)->getJson('/api/audit-logs?action=menu.stock_adjusted')
            ->assertOk()
            ->assertJsonPath('data.0.action', 'menu.stock_adjusted')
            ->assertJsonPath('data.0.actor', $admin->name)
            ->assertJsonPath('data.0.actor_name', $admin->name)
            ->assertJsonPath('data.0.actorName', $admin->name)
            ->assertJsonPath('data.0.entity_label', 'Stock Movement')
            ->assertJsonPath('data.0.entityLabel', 'Stock Movement')
            ->assertJsonPath('data.0.action_label', 'Menu Stock Adjusted')
            ->assertJsonPath('data.0.actionLabel', 'Menu Stock Adjusted')
            ->assertJsonPath('data.0.oldValues.stock_quantity', 8)
            ->assertJsonPath('data.0.newValues.stock_quantity', 10)
            ->assertJsonPath('data.0.userAgent', 'phpunit')
            ->assertJsonMissing(['remember_token' => 'hidden'])
            ->assertJsonMissing(['api_token' => 'hidden'])
            ->assertJsonMissing(['password' => 'hidden'])
            ->assertJsonMissing(['session_id' => 'hidden']);

        $this->actingAs($cashier)->getJson('/api/stock-movements')->assertForbidden();
        $this->actingAs($manager)->getJson('/api/stock-movements?type=adjustment')
            ->assertOk()
            ->assertJsonPath('data.0.type', StockMovement::TYPE_ADJUSTMENT)
            ->assertJsonPath('meta.total', 1);
    }

    public function test_security_headers_are_applied_to_web_responses(): void
    {
        $cashier = User::factory()->create(['role' => User::ROLE_CASHIER]);

        $this->actingAs($cashier)->get('/pos')
            ->assertOk()
            ->assertHeader('X-Frame-Options', 'SAMEORIGIN')
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    }

    public function test_csp_header_is_applied_in_production_environment(): void
    {
        $originalEnvironment = app()->environment();
        app()->instance('env', 'production');

        try {
            $this->get('/health')
                ->assertOk()
                ->assertHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; font-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'self'");
        } finally {
            app()->instance('env', $originalEnvironment);
        }
    }

    public function test_health_endpoint_is_public_and_does_not_expose_sensitive_config(): void
    {
        $response = $this->getJson('/health')
            ->assertOk()
            ->assertJsonPath('status', 'ok')
            ->assertJsonStructure(['status', 'app', 'timestamp']);

        $body = $response->getContent();

        foreach (['APP_KEY', 'DB_', 'password', 'token', 'debug', base_path()] as $sensitiveValue) {
            $this->assertStringNotContainsString($sensitiveValue, $body);
        }
    }

    public function test_audit_prune_deletes_only_logs_older_than_retention(): void
    {
        config(['audit.retention_days' => 180]);

        $oldLog = AuditLog::create([
            'action' => 'old.event',
            'created_at' => now()->subDays(181),
        ]);
        $newLog = AuditLog::create([
            'action' => 'new.event',
            'created_at' => now()->subDays(30),
        ]);

        $this->assertSame(0, Artisan::call('audit:prune'));

        $this->assertDatabaseMissing('audit_logs', ['id' => $oldLog->id]);
        $this->assertDatabaseHas('audit_logs', ['id' => $newLog->id]);
    }

    public function test_audit_prune_does_nothing_when_retention_is_disabled(): void
    {
        config(['audit.retention_days' => 0]);

        $oldLog = AuditLog::create([
            'action' => 'kept.event',
            'created_at' => now()->subDays(365),
        ]);

        $this->assertSame(0, Artisan::call('audit:prune'));
        $this->assertDatabaseHas('audit_logs', ['id' => $oldLog->id]);
    }

    public function test_export_respects_date_filter_used_by_admin_operations(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $cashier = User::factory()->create(['role' => User::ROLE_CASHIER]);

        $this->createOrder($cashier, [
            'order_number' => 'TRX-RANGE-IN',
            'created_at' => '2026-06-09 10:00:00',
            'updated_at' => '2026-06-09 10:00:00',
        ]);
        $this->createOrder($cashier, [
            'order_number' => 'TRX-RANGE-OUT',
            'created_at' => '2026-06-08 10:00:00',
            'updated_at' => '2026-06-08 10:00:00',
        ]);

        $response = $this->actingAs($admin)->get('/reports/export?type=orders&start_date=2026-06-09&end_date=2026-06-09');

        $response->assertOk()
            ->assertHeader('content-type', 'text/csv; charset=UTF-8');

        $csv = $response->streamedContent();
        $this->assertStringContainsString('TRX-RANGE-IN', $csv);
        $this->assertStringNotContainsString('TRX-RANGE-OUT', $csv);
    }

    public function test_csv_export_neutralizes_formula_injection_values(): void
    {
        $admin = User::factory()->create(['role' => User::ROLE_ADMIN]);
        $cashier = User::factory()->create([
            'role' => User::ROLE_CASHIER,
            'name' => '=HYPERLINK("https://evil.test")',
        ]);
        $this->createOrder($cashier, [
            'order_number' => '=SUM(1,1)',
            'created_at' => '2026-06-09 10:00:00',
            'updated_at' => '2026-06-09 10:00:00',
        ]);
        Expense::create([
            'user_id' => $admin->id,
            'category' => '+Supplies',
            'description' => '@cmd',
            'amount' => 10000,
            'expense_date' => '2026-06-09',
        ]);

        $ordersCsv = $this->actingAs($admin)
            ->get('/reports/export?type=orders&start_date=2026-06-09&end_date=2026-06-09')
            ->streamedContent();
        $expensesCsv = $this->actingAs($admin)
            ->get('/reports/export?type=expenses&start_date=2026-06-09&end_date=2026-06-09')
            ->streamedContent();

        $this->assertStringContainsString('\'=SUM(1,1)', $ordersCsv);
        $this->assertStringContainsString('\'=HYPERLINK', $ordersCsv);
        $this->assertStringContainsString('\'+Supplies', $expensesCsv);
        $this->assertStringContainsString("'@cmd", $expensesCsv);
    }

    public function test_route_cache_can_be_created(): void
    {
        $this->assertSame(0, Artisan::call('route:cache'));
        $this->assertSame(0, Artisan::call('route:clear'));
    }

    private function createOrder(User $cashier, array $overrides = []): Order
    {
        $total = $overrides['total'] ?? 50000;

        $order = Order::create([
            'order_number' => $overrides['order_number'] ?? 'TRX-'.uniqid(),
            'user_id' => $cashier->id,
            'cashier_shift_id' => $overrides['cashier_shift_id'] ?? null,
            'cashier_name' => $cashier->name,
            'service_type' => 'Dine In',
            'payment_method' => $overrides['payment_method'] ?? 'Cash',
            'status' => $overrides['status'] ?? Order::STATUS_COMPLETED,
            'subtotal' => $overrides['subtotal'] ?? $total,
            'discount_amount' => $overrides['discount_amount'] ?? 0,
            'service_amount' => $overrides['service_amount'] ?? 0,
            'tax_amount' => $overrides['tax_amount'] ?? 0,
            'total' => $total,
            'paid_amount' => $overrides['paid_amount'] ?? $total,
            'change_amount' => $overrides['change_amount'] ?? 0,
        ]);

        if (isset($overrides['created_at']) || isset($overrides['updated_at'])) {
            $order->forceFill([
                'created_at' => $overrides['created_at'] ?? $order->created_at,
                'updated_at' => $overrides['updated_at'] ?? $order->updated_at,
            ])->save();
        }

        return $order;
    }
}
