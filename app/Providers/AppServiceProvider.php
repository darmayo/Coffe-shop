<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Vite::prefetch(concurrency: 3);

        RateLimiter::for('orders', function (Request $request) {
            return Limit::perMinute(120)->by($request->user()?->id ?: $request->ip());
        });

        RateLimiter::for('menu-management', function (Request $request) {
            return Limit::perMinute(60)->by($request->user()?->id ?: $request->ip());
        });

        RateLimiter::for('staff-management', function (Request $request) {
            return Limit::perMinute(60)->by($request->user()?->id ?: $request->ip());
        });

        Gate::define('manage-menu', fn ($user) => in_array($user->role, ['admin', 'manager'], true));
        Gate::define('manage-staff', fn ($user) => $user->role === 'admin');
        Gate::define('view-staff', fn ($user) => in_array($user->role, ['admin', 'manager'], true));
        Gate::define('view-reports', fn ($user) => in_array($user->role, ['admin', 'manager'], true));
        Gate::define('view-audit-logs', fn ($user) => in_array($user->role, ['admin', 'manager'], true));
        Gate::define('cancel-order', fn ($user) => in_array($user->role, ['admin', 'manager'], true));
        Gate::define('void-order', fn ($user) => in_array($user->role, ['admin', 'manager'], true));
        Gate::define('refund-order', fn ($user) => in_array($user->role, ['admin', 'manager'], true));
        Gate::define('force-close-shift', fn ($user) => in_array($user->role, ['admin', 'manager'], true));
        Gate::define('manage-expenses', fn ($user) => in_array($user->role, ['admin', 'manager'], true));
        Gate::define('create-order', fn ($user) => in_array($user->role, ['admin', 'manager', 'cashier'], true));
    }
}
