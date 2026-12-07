<?php

declare(strict_types=1);

use App\Enums\BikeStatus;
use App\Enums\BookingChannel;
use App\Enums\FuelType;
use App\Enums\StoreStatus;
use App\Enums\Transmission;
use App\Enums\UserRole;
use App\Models\Bike;
use App\Models\BikeCategory;
use App\Models\BikeModel;
use App\Models\Booking;
use App\Models\Store;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    config()->set('bike_gst.price_mode', 'inclusive');
    config()->set('bike_gst.rate_percent', 18);
    config()->set('bike_gst.sac', '9973');

    $this->store = Store::create([
        'name' => 'Honnavar Hub',
        'address_line' => 'NH 66',
        'city' => 'Honnavar',
        'state' => 'Karnataka',
        'pincode' => '581334',
        'latitude' => 14.28,
        'longitude' => 74.45,
        'status' => StoreStatus::ACTIVE,
    ]);

    $this->category = BikeCategory::create([
        'name' => 'Standard 550',
        'base_daily_rate' => 550.00,
        'default_deposit_amount' => 500.00,
    ]);

    $this->evModel = BikeModel::create([
        'category_id' => $this->category->id,
        'brand' => 'Ather',
        'name' => '450X',
        'fuel_type' => FuelType::ELECTRIC,
        'transmission' => Transmission::AUTOMATIC,
        'gst_rate' => 5.00,
        'sac_code' => '9973',
        'is_active' => true,
    ]);
    $this->evBike = Bike::create([
        'category_id' => $this->category->id,
        'bike_model_id' => $this->evModel->id,
        'home_store_id' => $this->store->id,
        'current_store_id' => $this->store->id,
        'brand' => 'Ather',
        'model_name' => '450X',
        'registration_number' => 'KA47EV0001',
        'fuel_type' => FuelType::ELECTRIC,
        'transmission' => Transmission::AUTOMATIC,
        'daily_rate_override' => 550.00,
        'status' => BikeStatus::AVAILABLE,
    ]);

    $this->standardModel = BikeModel::create([
        'category_id' => $this->category->id,
        'brand' => 'Honda',
        'name' => 'Activa 6G',
        'fuel_type' => FuelType::PETROL,
        'transmission' => Transmission::AUTOMATIC,
        'engine_cc' => 110,
        'gst_rate' => 18.00,
        'sac_code' => '9973',
        'is_active' => true,
    ]);
    $this->standardBike = Bike::create([
        'category_id' => $this->category->id,
        'bike_model_id' => $this->standardModel->id,
        'home_store_id' => $this->store->id,
        'current_store_id' => $this->store->id,
        'brand' => 'Honda',
        'model_name' => 'Activa 6G',
        'registration_number' => 'KA47ST0002',
        'fuel_type' => FuelType::PETROL,
        'transmission' => Transmission::AUTOMATIC,
        'daily_rate_override' => 550.00,
        'status' => BikeStatus::AVAILABLE,
    ]);

    $this->heavyModel = BikeModel::create([
        'category_id' => $this->category->id,
        'brand' => 'Royal Enfield',
        'name' => 'Himalayan 450',
        'fuel_type' => FuelType::PETROL,
        'transmission' => Transmission::MANUAL,
        'engine_cc' => 452,
        'gst_rate' => 40.00,
        'sac_code' => '9973',
        'is_active' => true,
    ]);
    $this->heavyBike = Bike::create([
        'category_id' => $this->category->id,
        'bike_model_id' => $this->heavyModel->id,
        'home_store_id' => $this->store->id,
        'current_store_id' => $this->store->id,
        'brand' => 'Royal Enfield',
        'model_name' => 'Himalayan 450',
        'registration_number' => 'KA47HV0003',
        'fuel_type' => FuelType::PETROL,
        'transmission' => Transmission::MANUAL,
        'daily_rate_override' => 550.00,
        'status' => BikeStatus::AVAILABLE,
    ]);
});

test('public price quote reverse-calculates 5%, 18%, and 40% tax-inclusive totals at 550', function (): void {
    $start = now()->next(Carbon::MONDAY)->toDateString();
    $end = Carbon::parse($start)->addDay()->toDateString();

    $cases = [
        [$this->evBike, 5, 523.81, 13.1, 13.09, 26.19],
        [$this->standardBike, 18, 466.1, 41.95, 41.95, 83.9],
        [$this->heavyBike, 40, 392.86, 78.57, 78.57, 157.14],
    ];

    foreach ($cases as [$bike, $rate, $taxable, $cgst, $sgst, $tax]) {
        $response = $this->postJson("/api/v1/bikes/{$bike->id}/price-quote", [
            'start_date' => $start,
            'end_date' => $end,
            'pickup_time' => '09:00',
            'return_time' => '09:00',
            'pickup_store_id' => $this->store->id,
            'return_store_id' => $this->store->id,
        ]);

        $response->assertOk()
            ->assertJsonPath('data.total_amount', 550)
            ->assertJsonPath('data.gst_rate', $rate)
            ->assertJsonPath('data.sac_code', '997311')
            ->assertJsonPath('data.taxable_amount', $taxable)
            ->assertJsonPath('data.cgst_amount', $cgst)
            ->assertJsonPath('data.sgst_amount', $sgst)
            ->assertJsonPath('data.tax_amount', $tax)
            ->assertJsonPath('data.is_tax_inclusive', true);
    }
});

test('customer checkout persists immutable tax snapshot on booking', function (): void {
    $customer = User::factory()->create(['role' => UserRole::CUSTOMER]);
    Sanctum::actingAs($customer, ['customer']);

    $start = now()->next(Carbon::MONDAY)->toDateString();
    $end = Carbon::parse($start)->addDay()->toDateString();

    $response = $this->withHeaders(['Idempotency-Key' => 'cust-gst-test-1'])
        ->postJson('/api/v1/bookings/hold', [
            'bike_id' => $this->standardBike->id,
            'pickup_store_id' => $this->store->id,
            'return_store_id' => $this->store->id,
            'start_date' => $start,
            'end_date' => $end,
            'pickup_time' => '09:00',
            'return_time' => '09:00',
            'channel' => BookingChannel::ONLINE->value,
        ]);

    $response->assertCreated()
        ->assertJsonPath('data.total_amount', 550)
        ->assertJsonPath('data.gst_rate', 18)
        ->assertJsonPath('data.sac_code', '997311')
        ->assertJsonPath('data.taxable_amount', 466.1)
        ->assertJsonPath('data.cgst_amount', 41.95)
        ->assertJsonPath('data.sgst_amount', 41.95)
        ->assertJsonPath('data.tax_amount', 83.9)
        ->assertJsonPath('data.is_tax_inclusive', true);

    $bookingId = $response->json('data.id');

    // Mutating the BikeModel rate later must not drift the historical booking snapshot.
    $this->standardModel->update(['gst_rate' => 40.00]);

    $booking = Booking::findOrFail($bookingId);
    expect((float) $booking->total_amount)->toBe(550.0)
        ->and((float) $booking->gst_rate)->toBe(18.0)
        ->and((float) $booking->taxable_amount)->toBe(466.10)
        ->and((float) $booking->cgst_amount)->toBe(41.95)
        ->and((float) $booking->sgst_amount)->toBe(41.95)
        ->and((float) $booking->tax_amount)->toBe(83.90)
        ->and($booking->is_tax_inclusive)->toBeTrue();
});

test('staff walk-in booking uses per-bike GST slab and stores inclusive tax snapshot', function (): void {
    $staff = User::factory()->create(['role' => UserRole::STAFF]);
    $staff->stores()->attach($this->store->id);
    $customer = User::factory()->create(['role' => UserRole::CUSTOMER]);

    Sanctum::actingAs($staff, ['staff']);

    $this->heavyBike->update(['deposit_amount_override' => 0.00]);

    $start = now()->next(Carbon::TUESDAY)->toDateString();
    $end = $start;

    $response = $this->withHeaders(['Idempotency-Key' => 'staff-gst-test-1'])
        ->postJson('/api/v1/staff/bookings', [
            'user_id' => $customer->id,
            'bike_id' => $this->heavyBike->id,
            'pickup_store_id' => $this->store->id,
            'return_store_id' => $this->store->id,
            'start_date' => $start,
            'end_date' => $end,
            'pickup_time' => '09:00',
            'return_time' => '18:00',
        ]);

    $response->assertCreated()
        ->assertJsonPath('data.total_amount', 550)
        ->assertJsonPath('data.gst_rate', 40)
        ->assertJsonPath('data.taxable_amount', 392.86)
        ->assertJsonPath('data.cgst_amount', 78.57)
        ->assertJsonPath('data.sgst_amount', 78.57)
        ->assertJsonPath('data.tax_amount', 157.14)
        ->assertJsonPath('data.is_tax_inclusive', true);
});

test('admin bike model update persists gst_rate, engine_cc, and sac_code with auto-slab fallback', function (): void {
    $admin = User::factory()->create(['role' => UserRole::SUPER_ADMIN]);

    // Explicit gst_rate update via Admin Web controller
    $this->actingAs($admin)->put("/admin/bike-models/{$this->standardModel->id}", [
        'category_id' => $this->category->id,
        'brand' => 'Honda',
        'name' => 'Activa 6G',
        'fuel_type' => FuelType::PETROL->value,
        'transmission' => Transmission::AUTOMATIC->value,
        'engine_cc' => 110,
        'gst_rate' => 18.0,
        'sac_code' => '9973',
        'is_active' => true,
    ])->assertRedirect();

    $this->standardModel->refresh();
    expect((float) $this->standardModel->gst_rate)->toBe(18.0)
        ->and($this->standardModel->engine_cc)->toBe(110)
        ->and($this->standardModel->sac_code)->toBe('9973');

    // Auto-slab when gst_rate is omitted on >350cc
    $this->actingAs($admin)->put("/admin/bike-models/{$this->standardModel->id}", [
        'category_id' => $this->category->id,
        'brand' => 'Royal Enfield',
        'name' => 'Interceptor 650',
        'fuel_type' => FuelType::PETROL->value,
        'transmission' => Transmission::MANUAL->value,
        'engine_cc' => 648,
        'is_active' => true,
    ])->assertRedirect();

    $this->standardModel->refresh();
    expect((float) $this->standardModel->gst_rate)->toBe(40.0)
        ->and($this->standardModel->engine_cc)->toBe(648);
});
