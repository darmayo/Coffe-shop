<?php

namespace Database\Seeders;

use App\Models\MenuItem;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use RuntimeException;

class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        $this->seedUsers();

        if (app()->environment('production')) {
            return;
        }

        $this->seedMenuItems();
    }

    private function seedUsers(): void
    {
        if (app()->environment('production')) {
            $email = env('ADMIN_EMAIL');
            $password = env('ADMIN_PASSWORD');

            if (! $email || ! $password) {
                throw new RuntimeException('Set ADMIN_EMAIL and ADMIN_PASSWORD before seeding production.');
            }

            User::updateOrCreate(
                ['email' => $email],
                [
                    'name' => env('ADMIN_NAME', 'Production Admin'),
                    'password' => Hash::make($password),
                    'role' => User::ROLE_ADMIN,
                    'is_active' => true,
                    'email_verified_at' => now(),
                ],
            );

            return;
        }

        $demoPassword = env('DEMO_PASSWORD', 'password');

        foreach ([
            ['name' => 'Demo Admin', 'email' => env('DEMO_ADMIN_EMAIL', 'admin@example.com'), 'role' => User::ROLE_ADMIN],
            ['name' => 'Demo Manager', 'email' => env('DEMO_MANAGER_EMAIL', 'manager@example.com'), 'role' => User::ROLE_MANAGER],
            ['name' => 'Demo Cashier', 'email' => env('DEMO_CASHIER_EMAIL', 'cashier@example.com'), 'role' => User::ROLE_CASHIER],
        ] as $user) {
            User::updateOrCreate(
                ['email' => $user['email']],
                [
                    'name' => $user['name'],
                    'password' => Hash::make($demoPassword),
                    'role' => $user['role'],
                    'is_active' => true,
                    'email_verified_at' => now(),
                ],
            );
        }
    }

    private function seedMenuItems(): void
    {
        collect([
            ['name' => 'Americano', 'category' => 'Coffee', 'price' => 18000, 'image' => '/images/products/americano.png', 'status' => MenuItem::STATUS_AVAILABLE, 'track_stock' => true, 'stock_quantity' => 50, 'low_stock_threshold' => 10],
            ['name' => 'Bolognese', 'category' => 'Food', 'price' => 27000, 'image' => '/images/products/bolognese.png', 'status' => MenuItem::STATUS_AVAILABLE, 'track_stock' => true, 'stock_quantity' => 25, 'low_stock_threshold' => 5],
            ['name' => 'Chicken Karage', 'category' => 'Food', 'price' => 27000, 'image' => '/images/products/chicken-karage.png', 'status' => MenuItem::STATUS_SOLD_OUT, 'track_stock' => true, 'stock_quantity' => 0, 'low_stock_threshold' => 5],
            ['name' => 'Chocolate', 'category' => 'Coffee', 'price' => 25000, 'image' => '/images/products/chocolate.png', 'status' => MenuItem::STATUS_AVAILABLE, 'track_stock' => true, 'stock_quantity' => 30, 'low_stock_threshold' => 8],
            ['name' => 'Espresso', 'category' => 'Coffee', 'price' => 15000, 'image' => '/images/products/espresso.png', 'status' => MenuItem::STATUS_AVAILABLE, 'track_stock' => false],
            ['name' => 'French Fries', 'category' => 'Snack', 'price' => 20000, 'image' => '/images/products/french-fries.png', 'status' => MenuItem::STATUS_AVAILABLE, 'track_stock' => true, 'stock_quantity' => 40, 'low_stock_threshold' => 8],
            ['name' => 'Lemon Tea', 'category' => 'Tea', 'price' => 17000, 'image' => '/images/products/lemon-tea.png', 'status' => MenuItem::STATUS_AVAILABLE, 'track_stock' => false],
            ['name' => 'Sausage Fries', 'category' => 'Food', 'price' => 25000, 'image' => '/images/products/sausage-fries.png', 'status' => MenuItem::STATUS_HIDDEN, 'track_stock' => true, 'stock_quantity' => 12, 'low_stock_threshold' => 4],
            ['name' => 'Vanilla Latte', 'category' => 'Coffee', 'price' => 25000, 'image' => '/images/products/vanilla-latte.png', 'status' => MenuItem::STATUS_AVAILABLE, 'track_stock' => true, 'stock_quantity' => 35, 'low_stock_threshold' => 8],
        ])->each(fn (array $item) => MenuItem::updateOrCreate(
            ['name' => $item['name']],
            $item,
        ));
    }
}
