<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\BikeConditionStage;
use App\Enums\BikeStatus;
use App\Enums\BookingChannel;
use App\Enums\BookingStatus;
use App\Enums\PaymentStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentType;
use App\Enums\RefundStatus;
use App\Enums\StoreStatus;
use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\Bike;
use App\Models\BikeCategory;
use App\Models\BikeConditionLog;
use App\Models\Booking;
use App\Models\Payment;
use App\Models\Refund;
use App\Models\Store;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    Storage::fake('public');

    $this->storeHonnavar = Store::create([
        'name' => 'Honnavar Town Hub',
        'address_line' => 'Sharavathi Circle',
        'city' => 'Honnavar',
        'state' => 'Karnataka',
        'pincode' => '581334',
        'latitude' => 14.2800,
        'longitude' => 74.4500,
        'phone' => '9876543210',
        'status' => StoreStatus::ACTIVE,
    ]);

    $this->storeMavinkurve = Store::create([
        'name' => 'Mavinkurve Jetty Hub',
        'address_line' => 'Jetty Road',
        'city' => 'Mavinkurve',
        'state' => 'Karnataka',
        'pincode' => '581334',
        'latitude' => 14.2900,
        'longitude' => 74.4600,
        'phone' => '9876543211',
        'status' => StoreStatus::ACTIVE,
    ]);

    $this->category = BikeCategory::create([
        'name' => 'Cruiser & Scooter',
        'base_daily_rate' => 600.00,
        'default_deposit_amount' => 1500.00,
    ]);

    $this->bike = Bike::create([
        'category_id' => $this->category->id,
        'current_store_id' => $this->storeHonnavar->id,
        'home_store_id' => $this->storeHonnavar->id,
        'brand' => 'Honda',
        'model_name' => 'Activa 6G',
        'registration_number' => 'KA-47-EA-1001',
        'odometer_reading' => 1250,
        'fuel_type' => 'petrol',
        'transmission' => 'automatic',
        'status' => BikeStatus::AVAILABLE,
    ]);
        \Tests\Support\VerifiedBikeDocuments::attach($this->bike);

    $this->customer = User::create([
        'name' => 'Anand Hegde',
        'email' => 'anand@example.com',
        'phone' => '9988776655',
        'password' => bcrypt('secret123'),
        'role' => UserRole::CUSTOMER,
        'status' => UserStatus::ACTIVE,
    ]);

    $this->admin = User::create([
        'name' => 'Operations Manager',
        'email' => 'admin@gkwhizwheel.com',
        'phone' => '9900112233',
        'password' => bcrypt('admin123'),
        'role' => UserRole::SUPER_ADMIN,
        'status' => UserStatus::ACTIVE,
    ]);
});

test('admin booking index returns bike odometer, rate, and condition log payload for wizards', function (): void {
    $booking = Booking::create([
        'booking_reference' => 'WHIZ-TEST-101',
        'user_id' => $this->customer->id,
        'bike_id' => $this->bike->id,
        'pickup_store_id' => $this->storeHonnavar->id,
        'return_store_id' => $this->storeHonnavar->id,
        'start_date' => Carbon::today()->toDateString(),
        'end_date' => Carbon::tomorrow()->toDateString(),
        'base_amount' => 1200.00,
        'total_amount' => 1200.00,
        'price_breakdown_json' => ['base_rate' => 600, 'total' => 1200],
        'idempotency_key' => (string) \Illuminate\Support\Str::uuid(),
        'deposit_amount' => 1500.00,
        'status' => BookingStatus::CONFIRMED,
        'channel' => BookingChannel::ONLINE,
    ]);

    $response = $this->actingAs($this->admin)->get(route('admin.bookings.index'));

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('Admin/Bookings/Index')
        ->has('bookings.data', 1)
        ->where('bookings.data.0.booking_reference', 'WHIZ-TEST-101')
        ->where('bookings.data.0.bike.odometer_reading', 1250)
        ->has('bookings.data.0.condition_logs')
    );
});

test('staff can successfully complete bike handover with photos and signature', function (): void {
    $booking = Booking::create([
        'booking_reference' => 'WHIZ-HANDOVER-201',
        'user_id' => $this->customer->id,
        'bike_id' => $this->bike->id,
        'pickup_store_id' => $this->storeHonnavar->id,
        'return_store_id' => $this->storeHonnavar->id,
        'start_date' => Carbon::today()->toDateString(),
        'end_date' => Carbon::tomorrow()->toDateString(),
        'base_amount' => 1200.00,
        'total_amount' => 1200.00,
        'price_breakdown_json' => ['base_rate' => 600, 'total' => 1200],
        'idempotency_key' => (string) \Illuminate\Support\Str::uuid(),
        'deposit_amount' => 1500.00,
        'status' => BookingStatus::CONFIRMED,
        'channel' => BookingChannel::ONLINE,
    ]);

    $photo1 = UploadedFile::fake()->image('front_inspection.jpg');
    $photo2 = UploadedFile::fake()->image('odometer_cluster.jpg');

    $response = $this->actingAs($this->admin)->post(route('admin.bookings.handover', $booking->id), [
        'odometer_reading' => 1260,
        'helmets_issued' => 2,
        'fuel_level' => 'Full (100%)',
        'notes' => 'Tires inspected, clean condition.',
        'signature' => 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        'condition_photos' => [$photo1, $photo2],
    ]);

    $response->assertRedirect();
    $response->assertSessionHas('success');

    $booking->refresh();
    expect($booking->status)->toBe(BookingStatus::HANDED_OVER);
    expect($booking->agreement_signed_at)->not->toBeNull();

    $this->bike->refresh();
    expect($this->bike->status)->toBe(BikeStatus::ON_RENT);
    expect($this->bike->odometer_reading)->toBe(1260);

    $this->assertDatabaseHas('bike_condition_logs', [
        'booking_id' => $booking->id,
        'stage' => BikeConditionStage::HANDOVER->value,
        'odometer_reading' => 1260,
    ]);

    $this->assertDatabaseHas('activity_logs', [
        'subject_type' => Booking::class,
        'subject_id' => $booking->id,
        'action' => 'booking_handed_over',
    ]);
});

test('handover rejects bookings that are not in confirmed status', function (): void {
    $booking = Booking::create([
        'booking_reference' => 'WHIZ-CANCELLED-301',
        'user_id' => $this->customer->id,
        'bike_id' => $this->bike->id,
        'pickup_store_id' => $this->storeHonnavar->id,
        'return_store_id' => $this->storeHonnavar->id,
        'start_date' => Carbon::today()->toDateString(),
        'end_date' => Carbon::tomorrow()->toDateString(),
        'base_amount' => 1200.00,
        'total_amount' => 1200.00,
        'price_breakdown_json' => ['base_rate' => 600, 'total' => 1200],
        'idempotency_key' => (string) \Illuminate\Support\Str::uuid(),
        'deposit_amount' => 1500.00,
        'status' => BookingStatus::CANCELLED,
        'channel' => BookingChannel::ONLINE,
    ]);

    $response = $this->actingAs($this->admin)->post(route('admin.bookings.handover', $booking->id), [
        'odometer_reading' => 1270,
        'helmets_issued' => 1,
    ]);

    $response->assertSessionHasErrors('booking');
});

test('staff can process return with multi-store relocation and automatic deposit settlement', function (): void {
    $this->bike->update([
        'status' => BikeStatus::ON_RENT,
        'odometer_reading' => 1260,
    ]);

    $booking = Booking::create([
        'booking_reference' => 'WHIZ-RETURN-401',
        'user_id' => $this->customer->id,
        'bike_id' => $this->bike->id,
        'pickup_store_id' => $this->storeHonnavar->id,
        'return_store_id' => $this->storeHonnavar->id,
        'start_date' => Carbon::yesterday()->toDateString(),
        'end_date' => Carbon::today()->toDateString(),
        'base_amount' => 1200.00,
        'total_amount' => 1200.00,
        'price_breakdown_json' => ['base_rate' => 600, 'total' => 1200],
        'idempotency_key' => (string) \Illuminate\Support\Str::uuid(),
        'deposit_amount' => 2000.00,
        'status' => BookingStatus::HANDED_OVER,
        'channel' => BookingChannel::ONLINE,
    ]);

    // The refundable security deposit must actually have been collected.
    Payment::create([
        'booking_id' => $booking->id,
        'type' => PaymentType::DEPOSIT,
        'amount' => 2000.00,
        'method' => PaymentMethod::CASH,
        'status' => PaymentStatus::SUCCESS,
    ]);

    // Initial handover log
    BikeConditionLog::create([
        'booking_id' => $booking->id,
        'stage' => BikeConditionStage::HANDOVER,
        'odometer_reading' => 1260,
        'logged_by' => $this->admin->id,
    ]);

    $returnPhoto = UploadedFile::fake()->image('return_photo.jpg');

    // Customer returns bike at Mavinkurve Jetty Hub instead of Honnavar
    // with 200 km driven, 300 damage fee, and 0 late fee
    $response = $this->actingAs($this->admin)->post(route('admin.bookings.return', $booking->id), [
        'odometer_reading' => 1460,
        'return_store_id' => $this->storeMavinkurve->id,
        'damage_fee' => 300.00,
        'late_fee_override' => 0.00,
        'deposit_refund_amount' => 1700.00,
        'notes' => 'Returned at jetty point in good order, minor scrape settled.',
        'condition_photos' => [$returnPhoto],
    ]);

    $response->assertRedirect();
    $response->assertSessionHas('success');

    $booking->refresh();
    expect($booking->status)->toBe(BookingStatus::RETURNED);
    expect($booking->return_store_id)->toBe($this->storeMavinkurve->id);
    expect((float) $booking->damage_fee_amount)->toBe(300.00);

    // Bike relocated and AVAILABLE at Mavinkurve store
    $this->bike->refresh();
    expect($this->bike->status)->toBe(BikeStatus::AVAILABLE);
    expect($this->bike->current_store_id)->toBe($this->storeMavinkurve->id);
    expect($this->bike->odometer_reading)->toBe(1460);

    // Return condition logged
    $this->assertDatabaseHas('bike_condition_logs', [
        'booking_id' => $booking->id,
        'stage' => BikeConditionStage::RETURN->value,
        'odometer_reading' => 1460,
    ]);

    // Security deposit refund settled as pending gateway processing (2000 deposit - 300 damage = 1700)
    $this->assertDatabaseHas('refunds', [
        'booking_id' => $booking->id,
        'amount' => 1700.00,
        'status' => RefundStatus::PENDING->value,
    ]);

    $this->assertDatabaseHas('activity_logs', [
        'subject_type' => Booking::class,
        'subject_id' => $booking->id,
        'action' => 'booking_returned',
        'store_id' => $this->storeMavinkurve->id,
    ]);
});

test('staff assigned only to return branch cannot hand over bike at pickup branch', function (): void {
    $staff = User::create([
        'name' => 'Return Branch Staff', 'email' => 'return-only@whizwheel.test',
        'phone' => '9000012341', 'password' => bcrypt('Password123!'),
        'role' => UserRole::STAFF, 'status' => UserStatus::ACTIVE,
    ]);
    $staff->stores()->attach($this->storeMavinkurve->id);
    $booking = Booking::create([
        'booking_reference' => 'WHIZ-HANDOVER-ACCESS-1',
        'user_id' => $this->customer->id,
        'bike_id' => $this->bike->id,
        'pickup_store_id' => $this->storeHonnavar->id,
        'return_store_id' => $this->storeMavinkurve->id,
        'start_date' => Carbon::today()->toDateString(),
        'end_date' => Carbon::tomorrow()->toDateString(),
        'base_amount' => 1200, 'total_amount' => 1200,
        'deposit_amount' => 0,
        'price_breakdown_json' => [],
        'idempotency_key' => (string) \Illuminate\Support\Str::uuid(),
        'status' => BookingStatus::CONFIRMED,
        'channel' => BookingChannel::ONLINE,
    ]);
    $this->actingAs($staff)
        ->post(route('admin.bookings.handover', $booking->id), [
            'odometer_reading' => 1300,
        ])->assertForbidden();
    expect($booking->fresh()->status)->toBe(BookingStatus::CONFIRMED);
});

test('manager assigned only to pickup branch cannot redirect return to unassigned destination', function (): void {
    $manager = User::create([
        'name' => 'Pickup Branch Manager', 'email' => 'pickup-only@whizwheel.test',
        'phone' => '9000012342', 'password' => bcrypt('Password123!'),
        'role' => UserRole::STORE_MANAGER, 'status' => UserStatus::ACTIVE,
    ]);
    $manager->stores()->attach($this->storeHonnavar->id);
    $this->bike->update(['status' => BikeStatus::ON_RENT, 'odometer_reading' => 1300]);
    $booking = Booking::create([
        'booking_reference' => 'WHIZ-RETURN-ACCESS-1',
        'user_id' => $this->customer->id,
        'bike_id' => $this->bike->id,
        'pickup_store_id' => $this->storeHonnavar->id,
        'return_store_id' => $this->storeHonnavar->id,
        'start_date' => Carbon::yesterday()->toDateString(),
        'end_date' => Carbon::today()->toDateString(),
        'base_amount' => 1200, 'total_amount' => 1200,
        'deposit_amount' => 0,
        'price_breakdown_json' => [],
        'idempotency_key' => (string) \Illuminate\Support\Str::uuid(),
        'status' => BookingStatus::HANDED_OVER,
        'channel' => BookingChannel::ONLINE,
    ]);
    $this->actingAs($manager)
        ->post(route('admin.bookings.return', $booking->id), [
            'odometer_reading' => 1350,
            'return_store_id' => $this->storeMavinkurve->id,
        ])->assertForbidden();
    expect($booking->fresh()->status)->toBe(BookingStatus::HANDED_OVER);
    expect($this->bike->fresh()->current_store_id)->toBe($this->storeHonnavar->id);
});

test('bike return rejects a lower odometer without relocating inventory', function (): void {
    $this->bike->update(['status' => BikeStatus::ON_RENT, 'odometer_reading' => 1500]);
    $booking = Booking::create([
        'booking_reference' => 'WHIZ-RETURN-ODOMETER-1',
        'user_id' => $this->customer->id,
        'bike_id' => $this->bike->id,
        'pickup_store_id' => $this->storeHonnavar->id,
        'return_store_id' => $this->storeMavinkurve->id,
        'start_date' => Carbon::yesterday()->toDateString(),
        'end_date' => Carbon::today()->toDateString(),
        'base_amount' => 1200, 'total_amount' => 1200,
        'deposit_amount' => 0, 'price_breakdown_json' => [],
        'idempotency_key' => (string) \Illuminate\Support\Str::uuid(),
        'status' => BookingStatus::HANDED_OVER,
        'channel' => BookingChannel::ONLINE,
    ]);
    $this->actingAs($this->admin)
        ->post(route('admin.bookings.return', $booking->id), [
            'odometer_reading' => 1400,
            'return_store_id' => $this->storeMavinkurve->id,
        ])->assertSessionHasErrors('odometer_reading');
    expect($booking->fresh()->status)->toBe(BookingStatus::HANDED_OVER);
    expect($this->bike->fresh()->current_store_id)->toBe($this->storeHonnavar->id);
});

test('staff can complete streamlined Verify DL & Handover Bike with balance collection and return', function (): void {
    $booking = Booking::create([
        'booking_reference' => 'WHIZ-DL-HANDOVER-1',
        'user_id' => $this->customer->id,
        'bike_id' => $this->bike->id,
        'pickup_store_id' => $this->storeHonnavar->id,
        'return_store_id' => $this->storeHonnavar->id,
        'start_date' => Carbon::today()->toDateString(),
        'end_date' => Carbon::tomorrow()->toDateString(),
        'base_amount' => 600,
        'total_amount' => 600,
        'deposit_amount' => 0,
        'price_breakdown_json' => ['checkout_payment_option' => 'advance'],
        'idempotency_key' => (string) \Illuminate\Support\Str::uuid(),
        'status' => BookingStatus::CONFIRMED,
        'channel' => BookingChannel::ONLINE,
    ]);

    \App\Models\Payment::create([
        'booking_id' => $booking->id,
        'type' => \App\Enums\PaymentType::ADVANCE,
        'amount' => 100,
        'method' => \App\Enums\PaymentMethod::PHONEPE,
        'status' => \App\Enums\PaymentStatus::SUCCESS,
        'gateway_reference' => 'OM-ADV-DL-1',
    ]);

    // Single streamlined Verify DL & Handover Bike action
    $this->actingAs($this->admin, 'admin')
        ->post(route('admin.bookings.handover', $booking->id), [
            'physical_dl_verified' => true,
            'collect_balance' => true,
            'payment_method' => 'upi',
            'odometer_reading' => 1250,
            'helmets_issued' => 2,
            'fuel_level' => 'Full (100%)',
        ])
        ->assertRedirect();

    $booking->refresh();
    expect($booking->status)->toBe(BookingStatus::HANDED_OVER);
    expect($booking->physical_dl_verified_at)->not->toBeNull();
    expect($booking->verified_by_user_id)->toBe($this->admin->id);
    expect(\App\Services\BikeBookingPayments::remainder($booking))->toBe(0.0);

    // Complete Return frees bike
    $this->actingAs($this->admin, 'admin')
        ->post(route('admin.bookings.return', $booking->id), [
            'odometer_reading' => 1310,
            'return_store_id' => $this->storeHonnavar->id,
        ])
        ->assertRedirect();

    expect($booking->fresh()->status)->toBe(BookingStatus::RETURNED);
    expect($this->bike->fresh()->status)->toBe(BikeStatus::AVAILABLE);
});
