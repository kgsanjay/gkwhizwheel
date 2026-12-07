<?php

declare(strict_types=1);

use App\Enums\BikeStatus;
use App\Enums\FuelType;
use App\Enums\StoreStatus;
use App\Enums\Transmission;
use App\Models\Bike;
use App\Models\BikeCategory;
use App\Models\Store;
use App\Services\PricingService;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('branch multi_day_discount_percent applies for 3+ day rentals and weekend_surge_percent applies on Fri-Sun', function (): void {
    $store = Store::create([
        'name' => 'Honnavar Hub',
        'code' => 'HON-PR',
        'address_line' => 'Sharavathi Circle',
        'city' => 'Honnavar',
        'state' => 'Karnataka',
        'pincode' => '581334',
        'latitude' => 14.2798,
        'longitude' => 74.4439,
        'phone' => '+918660989586',
        'status' => StoreStatus::ACTIVE,
        'multi_day_discount_percent' => 10,
        'weekend_surge_percent' => 20,
    ]);

    $category = BikeCategory::create([
        'name' => 'Scooter',
        'base_daily_rate' => 500,
        'default_deposit_amount' => 0,
    ]);

    $bike = Bike::create([
        'category_id' => $category->id,
        'brand' => 'Honda',
        'model_name' => 'Activa 6G',
        'registration_number' => 'KA-47-PR-01',
        'home_store_id' => $store->id,
        'current_store_id' => $store->id,
        'fuel_type' => FuelType::PETROL,
        'transmission' => Transmission::AUTOMATIC,
        'status' => BikeStatus::AVAILABLE,
        'odometer_reading' => 100,
        'base_daily_rate_override' => 500,
    ]);

    // 2026-12-11 (Friday) to 2026-12-13 (Sunday) = 3 days (Fri, Sat, Sun)
    // Base = 3 * 500 = 1500; Weekend Surge (+20% per day) = 3 * 100 = 300; Subtotal before multi-day = 1800
    // Multi-Day Discount (10% of 1800) = 180 -> Discount = 180, Total = 1620 (assuming 0% GST or before GST)
    $quote = app(PricingService::class)->calculateQuote(
        bike: $bike,
        startDate: '2026-12-11',
        endDate: '2026-12-13',
        pickupStore: $store,
        returnStore: $store,
    );

    expect((float) $quote['base_amount'])->toBe(1500.0)
        ->and((float) $quote['pricing_adjustments_amount'])->toBe(300.0)
        ->and((float) $quote['discount_amount'])->toBe(180.0)
        ->and((float) $quote['price_breakdown_json']['multi_day_discount_percent'])->toBe(10.0)
        ->and((float) $quote['price_breakdown_json']['multi_day_discount_amount'])->toBe(180.0);
});
