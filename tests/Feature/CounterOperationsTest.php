<?php

declare(strict_types=1);

use App\Enums\BikeDocumentType;
use App\Enums\BikeStatus;
use App\Enums\BookingChannel;
use App\Enums\BookingStatus;
use App\Enums\FuelType;
use App\Enums\PaymentStatus;
use App\Enums\StoreStatus;
use App\Enums\Transmission;
use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\Bike;
use App\Models\BikeCategory;
use App\Models\BikeDocument;
use App\Models\Booking;
use App\Models\PickupPoint;
use App\Models\Store;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    Storage::fake('public');
    Storage::fake('local');

    $this->store1 = Store::create([
        'name' => 'Honnavar Hub',
        'slug' => 'honnavar',
        'address_line' => 'NH 66, Honnavar',
        'city' => 'Honnavar',
        'state' => 'Karnataka',
        'pincode' => '581334',
        'latitude' => 14.2797,
        'longitude' => 74.4439,
        'phone' => '8660989586',
        'whatsapp_number' => '918660989586',
        'status' => StoreStatus::ACTIVE,
    ]);

    $this->store2 = Store::create([
        'name' => 'Murudeshwar Hub',
        'slug' => 'murudeshwar',
        'address_line' => 'Temple Road, Murudeshwar',
        'city' => 'Murudeshwar',
        'state' => 'Karnataka',
        'pincode' => '581350',
        'latitude' => 14.0942,
        'longitude' => 74.4845,
        'phone' => '7892094155',
        'whatsapp_number' => '917892094155',
        'status' => StoreStatus::ACTIVE,
    ]);

    $this->category = BikeCategory::create([
        'name' => 'Scooter',
        'base_daily_rate' => 500.00,
        'default_deposit_amount' => 1000.00,
    ]);

    $this->bike1 = Bike::create([
        'category_id' => $this->category->id,
        'home_store_id' => $this->store1->id,
        'current_store_id' => $this->store1->id,
        'brand' => 'Honda',
        'model_name' => 'Activa 6G',
        'registration_number' => 'KA47A1001',
        'fuel_type' => FuelType::PETROL,
        'transmission' => Transmission::AUTOMATIC,
        'odometer_reading' => 1200,
        'status' => BikeStatus::AVAILABLE,
        'sac_code' => '997311',
        'gst_rate' => 5.00,
    ]);

    $this->bike2 = Bike::create([
        'category_id' => $this->category->id,
        'home_store_id' => $this->store2->id,
        'current_store_id' => $this->store2->id,
        'brand' => 'Suzuki',
        'model_name' => 'Access 125',
        'registration_number' => 'KA47B2002',
        'fuel_type' => FuelType::PETROL,
        'transmission' => Transmission::AUTOMATIC,
        'odometer_reading' => 2500,
        'status' => BikeStatus::AVAILABLE,
    ]);

    $this->pickupPoint1 = PickupPoint::create([
        'store_id' => $this->store1->id,
        'name' => 'Honnavar Main Counter',
        'slug' => 'honnavar-counter',
        'is_default' => true,
        'is_active' => true,
        'delivery_fee' => 0,
        'return_fee' => 0,
    ]);

    $this->staff = User::create([
        'name' => 'Honnavar Staff',
        'email' => 'staff.honnavar@whizwheels.in',
        'phone' => '9000000001',
        'password' => 'Secret@1234',
        'role' => UserRole::STAFF,
        'status' => UserStatus::ACTIVE,
    ]);
    $this->staff->stores()->attach($this->store1->id);

    $this->superAdmin = User::create([
        'name' => 'Super Admin',
        'email' => 'super@whizwheels.in',
        'phone' => '9000000099',
        'password' => 'Secret@1234',
        'role' => UserRole::SUPER_ADMIN,
        'status' => UserStatus::ACTIVE,
    ]);
});

test('walk-in options are scoped to staff assigned store and reject cross-branch walk-in', function (): void {
    $this->actingAs($this->staff)
        ->getJson('/staff/walk-in-options')
        ->assertOk()
        ->assertJsonCount(1, 'stores')
        ->assertJsonPath('stores.0.id', $this->store1->id)
        ->assertJsonCount(1, 'bikes')
        ->assertJsonPath('bikes.0.id', $this->bike1->id);

    $this->actingAs($this->staff)
        ->postJson('/staff/walk-in', [
            'store_id' => $this->store2->id,
            'bike_id' => $this->bike2->id,
            'customer_name' => 'Cross Branch Rider',
            'customer_phone' => '9876543210',
            'driving_licence_number' => 'KA47 20200011223',
            'start_date' => now()->toDateString(),
            'end_date' => now()->addDay()->toDateString(),
            'payment_mode' => 'cash',
        ])
        ->assertForbidden();
});

test('staff can create walk-in booking with SAC 997311 GST, QR pass, and whatsapp url', function (): void {
    $response = $this->actingAs($this->staff)
        ->postJson('/staff/walk-in', [
            'store_id' => $this->store1->id,
            'bike_id' => $this->bike1->id,
            'customer_name' => 'Walk In Customer',
            'customer_phone' => '9876543210',
            'driving_licence_number' => 'KA47 20210055667',
            'start_date' => now()->toDateString(),
            'end_date' => now()->addDay()->toDateString(),
            'pickup_time' => '09:00',
            'return_time' => '08:00',
            'pickup_point_id' => $this->pickupPoint1->id,
            'return_point_id' => $this->pickupPoint1->id,
            'payment_mode' => 'cash',
        ]);

    $response->assertCreated()
        ->assertJsonPath('success', true)
        ->assertJsonPath('sac_code', '997311')
        ->assertJsonStructure(['booking_reference', 'qr_data_uri', 'whatsapp_url', 'tax_amount', 'taxable_amount']);

    $this->bike1->refresh();
    expect($this->bike1->status)->toBe(BikeStatus::ON_RENT);

    $booking = Booking::where('booking_reference', $response->json('booking_reference'))->first();
    expect($booking)->not->toBeNull()
        ->and((float) $booking->total_amount)->toBe(500.0)
        ->and((float) $response->json('paid_amount'))->toBe(500.0);
});

test('staff handover and overdue return persist inspection photos, odometer, fuel, helmets, and late fee', function (): void {
    $customer = User::create([
        'name' => 'Rider One',
        'email' => 'rider1@example.com',
        'phone' => '+919988776655',
        'password' => 'Secret@1234',
        'role' => UserRole::CUSTOMER,
        'status' => UserStatus::ACTIVE,
    ]);

    foreach ([BikeDocumentType::RC, BikeDocumentType::INSURANCE, BikeDocumentType::EMISSION_CERTIFICATE] as $docType) {
        BikeDocument::create([
            'bike_id' => $this->bike1->id,
            'document_type' => $docType,
            'file_path' => 'bike-documents/test.pdf',
            'expiry_date' => now()->addYear()->toDateString(),
            'verified' => true,
        ]);
    }

    $booking = Booking::create([
        'booking_reference' => 'WW-INSP-001',
        'user_id' => $customer->id,
        'bike_id' => $this->bike1->id,
        'pickup_store_id' => $this->store1->id,
        'return_store_id' => $this->store1->id,
        'channel' => BookingChannel::OFFLINE,
        'start_date' => now()->subDays(2),
        'end_date' => now()->subHours(3),
        'base_amount' => 1000.00,
        'deposit_amount' => 0,
        'total_amount' => 1000.00,
        'status' => BookingStatus::CONFIRMED,
        'idempotency_key' => 'test-insp-001',
        'price_breakdown_json' => [
            'pickup_time' => '09:00',
            'return_time' => now()->subHours(3)->format('H:i'),
        ],
    ]);

    $handoverPhoto = UploadedFile::fake()->image('front.webp', 800, 600);
    $signature = 'data:image/png;base64,' . base64_encode('fake-sig-bytes');

    $this->actingAs($this->staff)
        ->post("/staff/scan/{$booking->booking_reference}/handover", [
            'physical_dl_verified' => '1',
            'payment_method' => 'cash',
            'pickup_odometer' => 1210,
            'pickup_fuel_level' => 'Full',
            'helmets_issued' => 2,
            'signature' => $signature,
            'condition_photos' => [$handoverPhoto],
        ])
        ->assertSessionHasNoErrors()
        ->assertRedirect();

    $booking->refresh();
    expect($booking->status)->toBe(BookingStatus::HANDED_OVER)
        ->and($booking->pickup_odometer)->toBe(1210)
        ->and($booking->pickup_fuel_level)->toBe('Full')
        ->and($booking->helmets_issued)->toBe(2)
        ->and($booking->handover_photos)->toHaveCount(1);

    $returnPhoto = UploadedFile::fake()->image('return.webp', 800, 600);

    $this->actingAs($this->staff)
        ->post("/staff/scan/{$booking->booking_reference}/return", [
            'odometer_reading' => 1295,
            'return_fuel_level' => '3/4',
            'condition_photos' => [$returnPhoto],
        ])
        ->assertSessionHasNoErrors()
        ->assertRedirect();

    $booking->refresh();
    expect($booking->status)->toBe(BookingStatus::RETURNED)
        ->and($booking->return_odometer)->toBe(1295)
        ->and($booking->return_fuel_level)->toBe('3/4')
        ->and($booking->return_photos)->toHaveCount(1)
        ->and((float) $booking->late_fee_amount)->toBeGreaterThanOrEqual(200.0);
});

test('bike compliance fields and dashboard alerts flag expiring insurance/puc and due service', function (): void {
    $this->actingAs($this->superAdmin)
        ->put("/admin/bikes/{$this->bike1->id}", [
            'bike_model_id' => null,
            'brand' => $this->bike1->brand,
            'model_name' => $this->bike1->model_name,
            'registration_number' => $this->bike1->registration_number,
            'category_id' => $this->category->id,
            'home_store_id' => $this->store1->id,
            'current_store_id' => $this->store1->id,
            'fuel_type' => FuelType::PETROL->value,
            'transmission' => Transmission::AUTOMATIC->value,
            'odometer_reading' => 4800,
            'status' => BikeStatus::AVAILABLE->value,
            'insurance_expiry' => Carbon::today()->addDays(5)->toDateString(),
            'puc_expiry' => Carbon::today()->subDay()->toDateString(),
            'last_service_km' => 2000,
            'next_service_km' => 5000,
        ])
        ->assertSessionHasNoErrors()
        ->assertRedirect();

    $this->bike1->refresh();
    $summary = $this->bike1->complianceSummary();

    expect($summary['status'])->toBe('expired')
        ->and($summary['badge'])->toBe('Expired')
        ->and($summary['issues'])->toContain('Service due in 200 km');

    $this->actingAs($this->superAdmin)
        ->get('/admin/dashboard')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('compliance_alerts_list.0.id', $this->bike1->id)
        );
});
