<?php

declare(strict_types=1);

use App\Enums\BikeStatus;
use App\Enums\FuelType;
use App\Enums\StoreStatus;
use App\Enums\Transmission;
use App\Models\Bike;
use App\Models\BikeCategory;
use App\Models\BikeModel;
use App\Models\BranchBikeModelPrice;
use App\Models\Store;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('model show page computes weekend tariff 600 on weekend dates and 500 on weekday dates', function (): void {
    $store = Store::create([
        'name' => 'Honnavar Hub',
        'address_line' => 'NH 66',
        'city' => 'Honnavar',
        'state' => 'Karnataka',
        'pincode' => '581334',
        'latitude' => 14.28,
        'longitude' => 74.45,
        'status' => StoreStatus::ACTIVE,
    ]);

    $category = BikeCategory::create([
        'name' => 'Scooter',
        'base_daily_rate' => 500.00,
        'default_deposit_amount' => 500.00,
    ]);

    $model = BikeModel::create([
        'category_id' => $category->id,
        'brand' => 'Suzuki',
        'name' => 'Access 125',
        'fuel_type' => FuelType::PETROL,
        'transmission' => Transmission::AUTOMATIC,
        'gst_rate' => 18.00,
        'sac_code' => '9973',
        'is_active' => true,
    ]);

    BranchBikeModelPrice::create([
        'store_id' => $store->id,
        'bike_model_id' => $model->id,
        'weekday_rate' => 500.00,
        'weekend_rate' => 600.00,
    ]);

    Bike::create([
        'category_id' => $category->id,
        'bike_model_id' => $model->id,
        'home_store_id' => $store->id,
        'current_store_id' => $store->id,
        'brand' => 'Suzuki',
        'model_name' => 'Access 125',
        'registration_number' => 'KA47WK0001',
        'fuel_type' => FuelType::PETROL,
        'transmission' => Transmission::AUTOMATIC,
        'status' => BikeStatus::AVAILABLE,
    ]);

    // Saturday Nov 28, 2026 -> Sunday Nov 29, 2026 (Weekend)
    $this->get("/services/bikes/models/{$model->id}/suzuki-access-125?pickup_store_id={$store->id}&return_store_id={$store->id}&start_date=2026-11-28&end_date=2026-11-29&pickup_time=09:00&return_time=08:00")
        ->assertOk()
        ->assertInertia(
            fn (Assert $page) => $page
            ->component('Bikes/ModelShow')
            ->where('initialQuote.total_amount', 600)
            ->where('initialQuote.days', 1)
        );

    // Monday Nov 30, 2026 -> Tuesday Dec 01, 2026 (Weekday)
    $this->get("/services/bikes/models/{$model->id}/suzuki-access-125?pickup_store_id={$store->id}&return_store_id={$store->id}&start_date=2026-11-30&end_date=2026-12-01&pickup_time=09:00&return_time=08:00")
        ->assertOk()
        ->assertInertia(
            fn (Assert $page) => $page
            ->component('Bikes/ModelShow')
            ->where('initialQuote.total_amount', 500)
            ->where('initialQuote.days', 1)
        );
});
