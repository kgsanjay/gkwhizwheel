<?php

declare(strict_types=1);

use App\Enums\BikeDocumentType;
use App\Enums\BikeStatus;
use App\Enums\BookingStatus;
use App\Enums\FuelType;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Enums\PaymentType;
use App\Enums\StoreStatus;
use App\Enums\Transmission;
use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\Bike;
use App\Models\BikeCategory;
use App\Models\BikeModel;
use App\Models\Booking;
use App\Models\Payment;
use App\Models\Store;
use App\Models\User;
use App\Services\BikeBookingPayments;
use App\Services\BookingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    $this->store = Store::create([
        'name' => 'Honnavar Hub',
        'address_line' => 'Main Road',
        'city' => 'Honnavar',
        'state' => 'Karnataka',
        'pincode' => '581334',
        'latitude' => 14.28,
        'longitude' => 74.44,
        'status' => StoreStatus::ACTIVE,
    ]);

    $category = BikeCategory::create([
        'name' => 'Scooter',
        'base_daily_rate' => 500,
        'default_deposit_amount' => 0,
    ]);

    $this->activa = BikeModel::create([
        'category_id' => $category->id,
        'brand' => 'Honda',
        'name' => 'Activa 6G',
        'fuel_type' => FuelType::PETROL,
        'transmission' => Transmission::AUTOMATIC,
        'is_active' => true,
    ]);

    $this->access = BikeModel::create([
        'category_id' => $category->id,
        'brand' => 'Suzuki',
        'name' => 'Access 125',
        'fuel_type' => FuelType::PETROL,
        'transmission' => Transmission::AUTOMATIC,
        'is_active' => true,
    ]);

    $this->customer = User::create([
        'name' => 'Group Leader',
        'email' => 'leader@example.test',
        'phone' => '9000009911',
        'password' => 'Password123!',
        'role' => UserRole::CUSTOMER,
        'status' => UserStatus::ACTIVE,
    ]);

    $this->staff = User::create([
        'name' => 'Hub Staff',
        'email' => 'hubstaff@example.test',
        'phone' => '9000009922',
        'password' => 'Password123!',
        'role' => UserRole::STORE_MANAGER,
        'status' => UserStatus::ACTIVE,
    ]);
    $this->staff->stores()->attach($this->store->id);

    $this->start = now()->addDays(5)->toDateString();
    $this->end = now()->addDays(6)->toDateString();
});

function createCompliantBike(Store $store, BikeModel $model, string $reg): Bike
{
    $bike = Bike::create([
        'bike_model_id' => $model->id,
        'category_id' => $model->category_id,
        'home_store_id' => $store->id,
        'current_store_id' => $store->id,
        'brand' => $model->brand,
        'model_name' => $model->name,
        'registration_number' => $reg,
        'fuel_type' => $model->fuel_type,
        'transmission' => $model->transmission,
        'daily_rate' => 500,
        'deposit_amount' => 0,
        'odometer_reading' => 1200,
        'status' => BikeStatus::AVAILABLE,
    ]);

    foreach ([BikeDocumentType::RC, BikeDocumentType::INSURANCE, BikeDocumentType::EMISSION_CERTIFICATE] as $docType) {
        $bike->documents()->create([
            'document_type' => $docType,
            'document_number' => $reg . '-' . $docType->value,
            'file_path' => 'bike-documents/test.pdf',
            'verified' => true,
            'expiry_date' => now()->addMonths(6)->toDateString(),
        ]);
    }

    return $bike;
}

it('holds multi-quantity single-model booking under one reference with combined advance', function (): void {
    $b1 = createCompliantBike($this->store, $this->activa, 'KA30AA1001');
    $b2 = createCompliantBike($this->store, $this->activa, 'KA30AA1002');
    createCompliantBike($this->store, $this->activa, 'KA30AA1003');

    Sanctum::actingAs($this->customer);

    $res = $this->postJson('/api/v1/bookings/model-hold', [
        'idempotency_key' => (string) Str::uuid(),
        'items' => [
            ['bike_model_id' => $this->activa->id, 'quantity' => 2],
        ],
        'pickup_store_id' => $this->store->id,
        'return_store_id' => $this->store->id,
        'start_date' => $this->start,
        'end_date' => $this->end,
    ]);

    $res->assertCreated()
        ->assertJsonPath('success', true)
        ->assertJsonPath('data.items_count', 2);

    $booking = Booking::with('items')->findOrFail($res->json('data.id'));
    expect($booking->items)->toHaveCount(2);
    expect($booking->items->pluck('bike_id')->unique())->toHaveCount(2);
    expect($booking->items->pluck('bike_id')->all())->toContain($b1->id, $b2->id);
    expect(BikeBookingPayments::amountFor($booking, 'advance'))->toBe(200.0);
});

it('renders group checkout page and holds mixed-model group booking', function (): void {
    createCompliantBike($this->store, $this->activa, 'KA30BB2001');
    createCompliantBike($this->store, $this->activa, 'KA30BB2002');
    createCompliantBike($this->store, $this->access, 'KA30BB2003');

    $checkoutRes = $this->get('/services/bikes/checkout?' . http_build_query([
        'pickup_store_id' => $this->store->id,
        'return_store_id' => $this->store->id,
        'start_date' => $this->start,
        'end_date' => $this->end,
        'items' => [
            $this->activa->id => 2,
            $this->access->id => 1,
        ],
    ]));

    $checkoutRes->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Bikes/Checkout')
            ->where('isGroupBooking', true)
            ->where('totalSelectedBikes', 3)
            ->has('groupItems', 2)
            ->has('bikeModel')
            ->where('bikeModel.id', $this->activa->id)
            ->has('pricing.total_amount')
            ->where('pricing.advance_amount', 300)
            ->has('pricing.days')
        );

    // Also verify branch-prefixed group checkout route /{branch}/services/bikes/checkout
    $this->get('/honnavar/services/bikes/checkout?' . http_build_query([
        'pickup_store_id' => $this->store->id,
        'return_store_id' => $this->store->id,
        'start_date' => $this->start,
        'end_date' => $this->end,
        'items' => [
            $this->activa->id => 2,
            $this->access->id => 1,
        ],
    ]))->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Bikes/Checkout')
            ->where('isGroupBooking', true)
            ->where('totalSelectedBikes', 3)
            ->has('groupItems', 2)
            ->has('bikeModel')
            ->has('pricing')
        );

    Sanctum::actingAs($this->customer);
    $holdRes = $this->postJson('/api/v1/bookings/model-hold', [
        'idempotency_key' => (string) Str::uuid(),
        'items' => [
            ['bike_model_id' => $this->activa->id, 'quantity' => 2],
            ['bike_model_id' => $this->access->id, 'quantity' => 1],
        ],
        'pickup_store_id' => $this->store->id,
        'return_store_id' => $this->store->id,
        'start_date' => $this->start,
        'end_date' => $this->end,
    ]);

    $holdRes->assertCreated()
        ->assertJsonPath('data.items_count', 3);

    $booking = Booking::with('items')->findOrFail($holdRes->json('data.id'));
    expect($booking->items)->toHaveCount(3);
    expect(BikeBookingPayments::amountFor($booking, 'advance'))->toBe(300.0);
});

it('enforces available_count and rejects over-allocation without creating partial holds', function (): void {
    createCompliantBike($this->store, $this->activa, 'KA30CC3001');
    createCompliantBike($this->store, $this->activa, 'KA30CC3002');

    Sanctum::actingAs($this->customer);

    $res = $this->postJson('/api/v1/bookings/model-hold', [
        'idempotency_key' => (string) Str::uuid(),
        'items' => [
            ['bike_model_id' => $this->activa->id, 'quantity' => 3],
        ],
        'pickup_store_id' => $this->store->id,
        'return_store_id' => $this->store->id,
        'start_date' => $this->start,
        'end_date' => $this->end,
    ]);

    $res->assertStatus(422);
    expect(Booking::count())->toBe(0);
});

it('confirms all units atomically via PhonePe webhook and hands over via staff QR scan', function (): void {
    $b1 = createCompliantBike($this->store, $this->activa, 'KA30DD4001');
    $b2 = createCompliantBike($this->store, $this->activa, 'KA30DD4002');
    $b3 = createCompliantBike($this->store, $this->access, 'KA30DD4003');

    Sanctum::actingAs($this->customer);
    $holdRes = $this->postJson('/api/v1/bookings/model-hold', [
        'idempotency_key' => (string) Str::uuid(),
        'items' => [
            ['bike_model_id' => $this->activa->id, 'quantity' => 2],
            ['bike_model_id' => $this->access->id, 'quantity' => 1],
        ],
        'pickup_store_id' => $this->store->id,
        'return_store_id' => $this->store->id,
        'start_date' => $this->start,
        'end_date' => $this->end,
    ])->assertCreated();

    $booking = Booking::findOrFail($holdRes->json('data.id'));
    $txnId = 'TXN_BK_' . $booking->id . '_GRP';
    $booking->update([
        'status' => BookingStatus::PENDING_PAYMENT,
        'price_breakdown_json' => [
            ...($booking->price_breakdown_json ?? []),
            'checkout_payment_option' => 'advance',
            'checkout_amount' => 300.0,
            'phonepe_transaction_id' => $txnId,
        ],
    ]);

    Payment::create([
        'booking_id' => $booking->id,
        'type' => PaymentType::ADVANCE,
        'amount' => 300.0,
        'method' => PaymentMethod::PHONEPE,
        'gateway_reference' => $txnId,
        'status' => PaymentStatus::PENDING,
    ]);

    // Simulate PhonePe PAYMENT_SUCCESS confirmation
    config()->set('services.phonepe.salt_key', 'test-salt-key');
    config()->set('services.phonepe.salt_index', '1');
    $payload = base64_encode(json_encode([
        'success' => true,
        'code' => 'PAYMENT_SUCCESS',
        'data' => [
            'merchantTransactionId' => $txnId,
            'transactionId' => 'PP_GRP_999',
            'amount' => 30000,
        ],
    ], JSON_THROW_ON_ERROR));
    $xVerify = hash('sha256', $payload . 'test-salt-key') . '###1';

    $this->postJson('/api/v1/webhooks/phonepe', ['response' => $payload], [
        'X-VERIFY' => $xVerify,
    ])->assertOk();

    $booking->refresh();
    expect($booking->status)->toBe(BookingStatus::CONFIRMED);
    expect($b1->fresh()->status)->toBe(BikeStatus::ON_RENT);
    expect($b2->fresh()->status)->toBe(BikeStatus::ON_RENT);
    expect($b3->fresh()->status)->toBe(BikeStatus::ON_RENT);

    // Staff opens QR scan page, settles remaining balance, and hands over all units
    $this->actingAs($this->staff)
        ->get("/staff/scan/{$booking->booking_reference}")
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Staff/ScanBooking')
            ->where('booking.items_count', 3)
            ->has('booking.items', 3)
        );

    $this->actingAs($this->staff)
        ->postJson("/staff/bookings/{$booking->id}/confirm-cash-balance")
        ->assertOk()
        ->assertJsonPath('balance_due', 0);

    $this->actingAs($this->staff)
        ->post("/staff/scan/{$booking->booking_reference}/handover", [
            'physical_dl_verified' => true,
            'notes' => 'All 3 riders DL verified',
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $booking->refresh();
    expect($booking->status)->toBe(BookingStatus::HANDED_OVER);
    expect($booking->items()->whereNotNull('physical_dl_verified_at')->count())->toBe(3);

    // Complete return flips all 3 bikes back to AVAILABLE
    app(BookingService::class)->markReturned($booking, 1250, 0.0, 0.0, 'All returned clean', [], $this->staff->id);
    expect($booking->fresh()->status)->toBe(BookingStatus::RETURNED);
    expect($b1->fresh()->status)->toBe(BikeStatus::AVAILABLE);
    expect($b2->fresh()->status)->toBe(BikeStatus::AVAILABLE);
    expect($b3->fresh()->status)->toBe(BikeStatus::AVAILABLE);
});

it('switches customer account on group checkout, preserves items query params, and keeps admin guard intact', function (): void {
    createCompliantBike($this->store, $this->activa, 'KA30EE5001');
    createCompliantBike($this->store, $this->access, 'KA30EE5002');

    $secondCustomer = User::create([
        'name' => 'Second Rider',
        'email' => 'second.rider@example.test',
        'phone' => '9000009988',
        'password' => 'StrongPass123!',
        'role' => UserRole::CUSTOMER,
        'status' => UserStatus::ACTIVE,
    ]);

    $checkoutUrl = '/services/bikes/checkout?' . http_build_query([
        'pickup_store_id' => $this->store->id,
        'return_store_id' => $this->store->id,
        'start_date' => $this->start,
        'end_date' => $this->end,
        'items' => [
            $this->activa->id => 1,
            $this->access->id => 1,
        ],
    ]);

    // Both customer ('web') and staff ('admin') guards active
    $this->actingAs($this->customer, 'web');
    $this->actingAs($this->staff, 'admin');

    $switchRes = $this->post('/customer/switch-account', [
        'intended' => $checkoutUrl,
    ]);

    $switchRes->assertRedirect(route('login'))
        ->assertSessionHas('status', 'Signed out. Sign in with another account to continue your booking.');

    expect(auth('web')->check())->toBeFalse();
    expect(auth('admin')->check())->toBeTrue();

    // Sign in as second customer via password login
    $loginRes = $this->post('/login', [
        'login' => 'second.rider@example.test',
        'password' => 'StrongPass123!',
    ]);

    $loginRes->assertRedirect($checkoutUrl);
    expect(auth('web')->id())->toBe($secondCustomer->id);

    // Following redirect loads the exact group checkout with new customer pre-filled
    $this->get($checkoutUrl)
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Bikes/Checkout')
            ->where('isGroupBooking', true)
            ->where('totalSelectedBikes', 2)
            ->has('groupItems', 2)
            ->where('auth.user.name', 'Second Rider')
            ->where('auth.user.phone', '9000009988')
        );
});

it('completes 3-click express booking for both guest and logged-in customer with zero login redirects', function (): void {
    createCompliantBike($this->store, $this->activa, 'KA-47-EXP-01');
    createCompliantBike($this->store, $this->activa, 'KA-47-EXP-02');

    // Click 1: Homepage -> Service Landing with smart dates
    $this->get('/')
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('Welcome'));

    $this->get('/honnavar/services/bikes?start_date=' . $this->start . '&end_date=' . $this->end . '&pickup_time=09:00&return_time=08:00')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Services/BranchServiceLanding')
            ->where('filters.start_date', $this->start)
            ->where('filters.end_date', $this->end)
        );

    // Click 2: Direct-to-Checkout from Fleet Card (Guest, zero /login detour)
    $checkoutUrl = '/services/bikes/checkout?' . http_build_query([
        'bike_model_id' => $this->activa->id,
        'pickup_store_id' => $this->store->id,
        'return_store_id' => $this->store->id,
        'start_date' => $this->start,
        'end_date' => $this->end,
        'pickup_time' => '09:00',
        'return_time' => '08:00',
    ]);

    $this->get($checkoutUrl)
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Bikes/Checkout')
            ->where('bikeModelId', $this->activa->id)
        );

    // Click 3 (Guest): Inline express resolve + hold-model booking
    $resolveRes = $this->postJson('/api/v1/auth/checkout-resolve', [
        'name' => 'Express Guest Rider',
        'phone' => '9845001122',
    ]);
    $resolveRes->assertCreated()->assertJsonPath('status', 'authenticated');

    $guestToken = $resolveRes->json('data.token');
    expect($guestToken)->not->toBeEmpty();

    $holdRes = $this->withToken($guestToken)->postJson('/api/v1/bookings/model-hold', [
        'bike_model_id' => $this->activa->id,
        'pickup_store_id' => $this->store->id,
        'return_store_id' => $this->store->id,
        'start_date' => $this->start,
        'end_date' => $this->end,
        'pickup_time' => '09:00',
        'return_time' => '08:00',
        'idempotency_key' => (string) Str::uuid(),
    ]);
    $holdRes->assertCreated();
    expect($holdRes->json('data.id'))->not->toBeNull();

    // Logged-in customer path: pre-filled auth.user + 1-click hold
    $this->actingAs($this->customer, 'web');
    $this->get($checkoutUrl)
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Bikes/Checkout')
            ->where('auth.user.name', 'Group Leader')
        );

    Sanctum::actingAs($this->customer);
    $this->postJson('/api/v1/bookings/model-hold', [
        'bike_model_id' => $this->activa->id,
        'pickup_store_id' => $this->store->id,
        'return_store_id' => $this->store->id,
        'start_date' => $this->start,
        'end_date' => $this->end,
        'pickup_time' => '09:00',
        'return_time' => '08:00',
        'idempotency_key' => (string) Str::uuid(),
    ])->assertCreated();
});
