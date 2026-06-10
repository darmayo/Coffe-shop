<?php

use App\Http\Controllers\AdminOperationsController;
use App\Http\Controllers\AuditLogController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\CashierShiftController;
use App\Http\Controllers\ExpenseController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\MenuItemController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\PageController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\StaffController;
use App\Http\Controllers\StockMovementController;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class)
    ->name('health');

Route::redirect('/', '/pos')
    ->middleware(['auth', 'verified', 'role:admin,manager,cashier'])
    ->name('home');

Route::get('/pos', [PageController::class, 'pos'])
    ->middleware(['auth', 'verified', 'role:admin,manager,cashier'])
    ->name('pos');

Route::get('/dashboard', DashboardController::class)
    ->middleware(['auth', 'verified', 'role:admin,manager,cashier'])
    ->name('dashboard');

Route::get('/admin', [PageController::class, 'admin'])
    ->middleware(['auth', 'verified', 'role:admin,manager'])
    ->name('admin.index');
Route::get('/admin/operations', AdminOperationsController::class)
    ->middleware(['auth', 'verified', 'role:admin,manager'])
    ->name('admin.operations');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/menu', [MenuItemController::class, 'index'])
        ->middleware('role:admin,manager')
        ->name('menu.management');

    Route::get('/staff', [StaffController::class, 'index'])
        ->middleware('role:admin,manager')
        ->name('staff');

    Route::get('/reports', [ReportController::class, 'index'])
        ->middleware('role:admin,manager')
        ->name('reports.index');
    Route::get('/reports/export', [ReportController::class, 'export'])
        ->middleware('role:admin,manager')
        ->name('reports.export');

    Route::get('/pos-profile', [PageController::class, 'profile'])
        ->middleware('role:admin,manager,cashier')
        ->name('pos.profile');

    Route::get('/ps-profile', [PageController::class, 'profile'])
        ->middleware('role:admin,manager,cashier')
        ->name('ps.profile');

    Route::get('/profile', [ProfileController::class, 'edit'])
        ->middleware('role:admin,manager,cashier')
        ->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])
        ->middleware('role:admin,manager,cashier')
        ->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])
        ->middleware('role:admin,manager,cashier')
        ->name('profile.destroy');
});

Route::middleware(['auth', 'verified', 'role:admin,manager,cashier'])->prefix('api')->group(function () {
    Route::get('/menu-items', [MenuItemController::class, 'apiIndex'])
        ->middleware('throttle:menu-management')
        ->name('api.menu-items.index');
    Route::post('/orders', [OrderController::class, 'store'])
        ->middleware('throttle:orders')
        ->name('api.orders.store');
    Route::get('/shifts/current', [CashierShiftController::class, 'current'])
        ->middleware('throttle:orders')
        ->name('api.shifts.current');
    Route::get('/shifts', [CashierShiftController::class, 'index'])
        ->middleware('throttle:orders')
        ->name('api.shifts.index');
    Route::post('/shifts/open', [CashierShiftController::class, 'open'])
        ->middleware('throttle:orders')
        ->name('api.shifts.open');
    Route::post('/shifts/{shift}/close', [CashierShiftController::class, 'close'])
        ->middleware('throttle:orders')
        ->name('api.shifts.close');
});

Route::middleware(['auth', 'verified', 'role:admin,manager'])->prefix('api')->group(function () {
    Route::post('/menu-items', [MenuItemController::class, 'store'])
        ->middleware('throttle:menu-management')
        ->name('api.menu-items.store');
    Route::put('/menu-items/{menuItem}', [MenuItemController::class, 'update'])
        ->middleware('throttle:menu-management')
        ->name('api.menu-items.update');
    Route::delete('/menu-items/{menuItem}', [MenuItemController::class, 'destroy'])
        ->middleware('throttle:menu-management')
        ->name('api.menu-items.destroy');
    Route::post('/menu-items/{menuItem}/stock-adjust', [MenuItemController::class, 'adjustStock'])
        ->middleware('throttle:menu-management')
        ->name('api.menu-items.stock-adjust');
    Route::post('/menu-items/{menuItem}/restock', [MenuItemController::class, 'restock'])
        ->middleware('throttle:menu-management')
        ->name('api.menu-items.restock');

    Route::get('/staff', [StaffController::class, 'apiIndex'])
        ->middleware('throttle:staff-management')
        ->name('api.staff.index');
    Route::post('/staff', [StaffController::class, 'store'])
        ->middleware('throttle:staff-management')
        ->name('api.staff.store');
    Route::put('/staff/{user}', [StaffController::class, 'update'])
        ->middleware('throttle:staff-management')
        ->name('api.staff.update');
    Route::delete('/staff/{user}', [StaffController::class, 'destroy'])
        ->middleware('throttle:staff-management')
        ->name('api.staff.destroy');

    Route::post('/orders/{order}/cancel', [OrderController::class, 'cancel'])
        ->middleware('throttle:orders')
        ->name('api.orders.cancel');
    Route::post('/orders/{order}/void', [OrderController::class, 'void'])
        ->middleware('throttle:orders')
        ->name('api.orders.void');
    Route::post('/orders/{order}/refund', [OrderController::class, 'refund'])
        ->middleware('throttle:orders')
        ->name('api.orders.refund');
    Route::post('/shifts/{shift}/force-close', [CashierShiftController::class, 'forceClose'])
        ->middleware('throttle:orders')
        ->name('api.shifts.force-close');

    Route::get('/expenses', [ExpenseController::class, 'index'])
        ->middleware('throttle:staff-management')
        ->name('api.expenses.index');
    Route::post('/expenses', [ExpenseController::class, 'store'])
        ->middleware('throttle:staff-management')
        ->name('api.expenses.store');
    Route::put('/expenses/{expense}', [ExpenseController::class, 'update'])
        ->middleware('throttle:staff-management')
        ->name('api.expenses.update');
    Route::delete('/expenses/{expense}', [ExpenseController::class, 'destroy'])
        ->middleware('throttle:staff-management')
        ->name('api.expenses.destroy');

    Route::get('/audit-logs', [AuditLogController::class, 'index'])
        ->middleware('throttle:staff-management')
        ->name('api.audit-logs.index');
    Route::get('/stock-movements', [StockMovementController::class, 'index'])
        ->middleware('throttle:menu-management')
        ->name('api.stock-movements.index');
});

require __DIR__.'/auth.php';
