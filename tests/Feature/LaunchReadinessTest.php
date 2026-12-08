<?php

declare(strict_types=1);

use App\Enums\BikeStatus;
use App\Enums\FuelType;
use App\Enums\StoreStatus;
use App\Enums\Transmission;
use App\Models\Bike;
use App\Models\BikeCategory;
use App\Models\BikeModel;
use App\Models\Booking;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

test('track-booking page renders and looks up pass by reference or mobile plus pickup date', function (): void {
    $store = Store::create([
        'name' => 'Honnavar Hub',
        'address_line' => 'Sharavathi Circle',
        'city' => 'Honnavar',
        'state' => 'Karnataka',
        'pincode' => '581334',
        'latitude' => 14.28,
        'longitude' => 74.44,
        'status' => StoreStatus::ACTIVE,
    ]);
    $category = BikeCategory::create([
        'name' => 'Scooter',
        'base_daily_rate' => 400,
        'default_deposit_amount' => 0,
    ]);
    $model = BikeModel::create([
        'category_id' => $category->id,
        'brand' => 'Honda',
        'name' => 'Activa 6G',
        'fuel_type' => FuelType::PETROL,
        'transmission' => Transmission::AUTOMATIC,
    ]);
    $bike = Bike::create([
        'bike_model_id' => $model->id,
        'category_id' => $category->id,
        'brand' => 'Honda',
        'model_name' => 'Activa 6G',
        'registration_number' => 'KA47A99999',
        'home_store_id' => $store->id,
        'current_store_id' => $store->id,
        'fuel_type' => FuelType::PETROL,
        'transmission' => Transmission::AUTOMATIC,
        'status' => BikeStatus::AVAILABLE,
    ]);
    $user = User::factory()->create(['phone' => '+919876543210']);

    $booking = Booking::create([
        'user_id' => $user->id,
        'bike_id' => $bike->id,
        'pickup_store_id' => $store->id,
        'return_store_id' => $store->id,
        'booking_reference' => 'WW-TEST-20261208',
        'idempotency_key' => 'test-launch-readiness-1',
        'channel' => 'online',
        'start_date' => '2026-12-10',
        'end_date' => '2026-12-11',
        'base_amount' => 400,
        'total_amount' => 400,
        'price_breakdown_json' => ['base_amount' => 400],
        'paid_amount' => 100,
        'deposit_amount' => 0,
        'status' => 'confirmed',
        'custom_pickup_maps_url' => 'https://maps.google.com/?q=14.2799,74.4439',
    ]);

    $this->get('/track-booking')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('Bookings/TrackBooking')->where('pass', null));

    $this->post('/track-booking', [
        'mode' => 'reference',
        'booking_reference' => 'ww-test-20261208',
    ])->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Bookings/TrackBooking')
            ->where('pass.booking_reference', 'WW-TEST-20261208')
            ->where('pass.pickup_maps_url', 'https://maps.google.com/?q=14.2799,74.4439')
            ->where('lookupError', null));

    $this->post('/track-booking', [
        'mode' => 'mobile',
        'mobile' => '9876543210',
        'pickup_date' => '2026-12-10',
    ])->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('Bookings/TrackBooking')
            ->where('pass.booking_reference', $booking->booking_reference));
});

test('track-booking lookup is rate limited after 10 requests per minute', function (): void {
    for ($i = 0; $i < 10; $i++) {
        $this->post('/track-booking', [
            'mode' => 'reference',
            'booking_reference' => 'WW-NONE-' . $i,
        ])->assertOk();
    }

    $this->post('/track-booking', [
        'mode' => 'reference',
        'booking_reference' => 'WW-NONE-11',
    ])->assertStatus(429);
});

test('missing route renders branded 404 error page', function (): void {
    $response = $this->get('/non-existent-coastal-route-check');

    $response->assertNotFound();
    $response->assertSee('404', false);
    $response->assertSee('Browse Bikes', false);
    $response->assertSee('WhatsApp Help', false);
});

test('home page injects LocalBusiness and FAQPage JSON-LD structured data', function (): void {
    $response = $this->get('/');

    $response->assertOk();
    $response->assertSee('application/ld+json', false);
    $response->assertSee('AutoRental', false);
    $response->assertSee('LodgingBusiness', false);
    $response->assertSee('Sharavathi Circle', false);
    $response->assertSee('G.K. WhizWheel Store, Murudeshwar', false);
    $response->assertSee('FAQPage', false);
    $response->assertDontSee('/manifest.webmanifest?v=3', false);
});

test('OPS manifest loads strictly on admin/staff routes and /admin/login redirects signed-in ops users', function (): void {
    $this->get('/admin/login')
        ->assertOk()
        ->assertSee('/manifest.webmanifest?v=3', false);

    $admin = User::factory()->create(['role' => \App\Enums\UserRole::ADMIN]);
    $this->actingAs($admin, 'admin')
        ->get('/admin/login')
        ->assertRedirect('/admin/dashboard');

    $staff = User::factory()->create(['role' => \App\Enums\UserRole::STAFF]);
    $this->actingAs($staff, 'admin')
        ->get('/admin/login')
        ->assertRedirect('/staff/scan');
});
