<?php

declare(strict_types=1);

namespace Tests\Feature;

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

uses(RefreshDatabase::class);

test('honnavar and murudeshwar bikes landing pages and model/checkout targets load cleanly', function (): void {
    $honnavar = Store::create([
        'name' => 'Honnavar Hub',
        'code' => 'HNR-01',
        'address_line' => 'Sharavathi Circle, Honnavar',
        'city' => 'Honnavar',
        'state' => 'Karnataka',
        'pincode' => '581334',
        'latitude' => 14.2800,
        'longitude' => 74.4500,
        'services' => ['two_wheelers'],
        'status' => StoreStatus::ACTIVE,
    ]);

    $murudeshwar = Store::create([
        'name' => 'Murudeshwar Hub',
        'code' => 'MRD-01',
        'address_line' => 'Temple Main Road, Murudeshwar',
        'city' => 'Murudeshwar',
        'state' => 'Karnataka',
        'pincode' => '581350',
        'latitude' => 14.0940,
        'longitude' => 74.4899,
        'services' => ['two_wheelers'],
        'status' => StoreStatus::ACTIVE,
    ]);

    $category = BikeCategory::create([
        'name' => 'Scooter',
        'base_daily_rate' => 400.00,
        'default_deposit_amount' => 0.00,
    ]);

    $model = BikeModel::create([
        'category_id' => $category->id,
        'brand' => 'Honda',
        'name' => 'Activa',
        'slug' => 'honda-activa',
        'fuel_type' => FuelType::PETROL,
        'transmission' => Transmission::AUTOMATIC,
        'is_active' => true,
        'gst_rate' => 18.00,
        'sac_code' => '997311',
    ]);

    foreach ([$honnavar, $murudeshwar] as $idx => $store) {
        BranchBikeModelPrice::create([
            'store_id' => $store->id,
            'bike_model_id' => $model->id,
            'weekday_rate' => 400.00,
            'weekend_rate' => 500.00,
        ]);

        Bike::create([
            'bike_model_id' => $model->id,
            'category_id' => $category->id,
            'home_store_id' => $store->id,
            'current_store_id' => $store->id,
            'brand' => 'Honda',
            'model_name' => 'Activa',
            'registration_number' => "KA47REG0{$idx}",
            'fuel_type' => FuelType::PETROL,
            'transmission' => Transmission::AUTOMATIC,
            'status' => BikeStatus::AVAILABLE,
        ]);
    }

    $this->get('/honnavar/services/bikes')->assertOk();
    $this->get('/murudeshwar/services/bikes')->assertOk();

    $start = now()->addDay()->toDateString();
    $end = now()->addDays(2)->toDateString();

    $this->get("/services/bikes/models/{$model->id}/honda-activa?pickup_store_id={$honnavar->id}&return_store_id={$honnavar->id}&start_date={$start}&end_date={$end}")
        ->assertOk();

    $this->get("/services/bikes/checkout?bike_model_id={$model->id}&pickup_store_id={$murudeshwar->id}&return_store_id={$murudeshwar->id}&start_date={$start}&end_date={$end}")
        ->assertOk();
});
