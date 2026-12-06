<?php

declare(strict_types=1);

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            StoreSeeder::class,
            BikeCategorySeeder::class,
            UserSeeder::class,
            PricingRuleSeeder::class,
            ServiceItemSeeder::class,
        ]);

        if (filter_var(env('WHIZWHEEL_SEED_LIVE', false), FILTER_VALIDATE_BOOLEAN)) {
            $this->call(LiveInventorySeeder::class);
        }
    }
}
