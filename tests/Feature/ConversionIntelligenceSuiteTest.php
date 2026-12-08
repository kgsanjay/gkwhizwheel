<?php

declare(strict_types=1);

use App\Enums\BikeDocumentType;
use App\Enums\BikeStatus;
use App\Enums\BookingChannel;
use App\Enums\BookingStatus;
use App\Enums\FuelType;
use App\Enums\StoreStatus;
use App\Enums\Transmission;
use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\Bike;
use App\Models\BikeCategory;
use App\Models\BikeDocument;
use App\Models\BikeModel;
use App\Models\Booking;
use App\Models\Coupon;
use App\Models\StaffPushSubscription;
use App\Models\Store;
use App\Models\User;
use App\Services\BookingService;
use App\Services\DocumentComplianceService;
use App\Services\PricingService;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    $this->store = Store::create([
        'name' => 'Honnavar Hub',
        'address_line' => 'NH 66, Honnavar',
        'city' => 'Honnavar',
        'state' => 'Karnataka',
        'pincode' => '581334',
        'latitude' => 14.2797,
        'longitude' => 74.4439,
        'phone' => '8660989586',
        'whatsapp' => '918660989586',
        'google_review_url' => 'https://g.page/r/honnavar-review/review',
        'multi_day_discount_percent' => 10,
        'multi_day_7plus_discount_percent' => 18,
        'status' => StoreStatus::ACTIVE,
        'accepting_online_bookings' => true,
    ]);

    $this->superAdmin = User::create([
        'name' => 'Super Admin',
        'email' => 'super@whizwheels.in',
        'phone' => '9000000201',
        'password' => 'Secret@1234',
        'role' => UserRole::SUPER_ADMIN,
        'status' => UserStatus::ACTIVE,
    ]);

    $this->customer = User::create([
        'name' => 'Rider One',
        'email' => 'rider@whizwheels.in',
        'phone' => '9000000202',
        'password' => 'Secret@1234',
        'role' => UserRole::CUSTOMER,
        'status' => UserStatus::ACTIVE,
    ]);

    $this->category = BikeCategory::create([
        'name' => 'Scooter',
        'slug' => 'scooter',
        'base_daily_rate' => 500,
        'base_hourly_rate' => 80,
        'default_deposit_amount' => 0,
    ]);

    $this->bikeModel = BikeModel::create([
        'category_id' => $this->category->id,
        'brand' => 'Honda',
        'name' => 'Activa 6G',
        'fuel_type' => FuelType::PETROL,
        'transmission' => Transmission::AUTOMATIC,
        'engine_cc' => 110,
        'gst_rate' => 18.0,
        'sac_code' => '997311',
        'model_3d_url' => 'https://cdn.whizwheels.in/models/activa.glb',
        'is_active' => true,
    ]);

    $this->bike = Bike::create([
        'category_id' => $this->category->id,
        'bike_model_id' => $this->bikeModel->id,
        'home_store_id' => $this->store->id,
        'current_store_id' => $this->store->id,
        'brand' => 'Honda',
        'model_name' => 'Activa 6G',
        'registration_number' => 'KA30CONV01',
        'status' => BikeStatus::AVAILABLE,
        'fuel_type' => FuelType::PETROL,
        'transmission' => Transmission::AUTOMATIC,
        'year' => 2024,
    ]);
});

it('applies 3+ day and 7+ day multi-day discount tiers automatically', function (): void {
    $pricing = app(PricingService::class);

    $quote3d = $pricing->calculateQuote(
        $this->bike,
        now()->addDays(1)->toDateString(),
        now()->addDays(3)->toDateString(),
        $this->store,
        $this->store
    );
    expect($quote3d['price_breakdown_json']['multi_day_discount_percent'])->toBe(10.0);

    $quote7d = $pricing->calculateQuote(
        $this->bike,
        now()->addDays(1)->toDateString(),
        now()->addDays(7)->toDateString(),
        $this->store,
        $this->store
    );
    expect($quote7d['price_breakdown_json']['multi_day_discount_percent'])->toBe(18.0);
});

it('auto-blocks bikes with expired insurance past grace period and sets compliance_hold', function (): void {
    BikeDocument::create([
        'bike_id' => $this->bike->id,
        'document_type' => BikeDocumentType::INSURANCE,
        'document_number' => 'INS-EXP-001',
        'file_path' => 'docs/ins.pdf',
        'expiry_date' => now()->subDays(15)->toDateString(),
    ]);

    $result = app(DocumentComplianceService::class)->checkAndHandleExpiry([
        'grace_period_days' => 5,
        'hard_block_expired' => true,
        'notify_admins' => false,
    ]);

    $this->bike->refresh();
    expect($result['hard_blocked_count'])->toBe(1)
        ->and($this->bike->status)->toBe(BikeStatus::MAINTENANCE)
        ->and($this->bike->compliance_hold)->toBeTrue();
});

it('generates a single-use WHIZ50 repeat-rider promo code on clean bike return', function (): void {
    $booking = Booking::create([
        'booking_reference' => 'WW-RET-501',
        'bike_id' => $this->bike->id,
        'bike_model_id' => $this->bikeModel->id,
        'user_id' => $this->customer->id,
        'pickup_store_id' => $this->store->id,
        'return_store_id' => $this->store->id,
        'channel' => BookingChannel::ONLINE,
        'status' => BookingStatus::HANDED_OVER,
        'start_date' => now()->subDay()->toDateString(),
        'end_date' => now()->toDateString(),
        'base_amount' => 500,
        'deposit_amount' => 0,
        'total_amount' => 500,
        'price_breakdown_json' => ['days' => 1],
        'idempotency_key' => 'idem-ret-501',
    ]);

    app(BookingService::class)->markReturned(
        $booking,
        odometerReading: 12500,
        lateFee: 0.0,
        damageFee: 0.0,
        notes: 'Clean ride',
        photoPaths: [],
        staffId: $this->superAdmin->id,
        returnStoreId: $this->store->id
    );

    $promo = Coupon::where('code', 'like', 'WHIZ50-%')->first();
    expect($promo)->not->toBeNull()
        ->and((float) $promo->value)->toBe(50.0)
        ->and($promo->max_uses_total)->toBe(1);
});

it('stores staff push subscription scoped by store and exports UTM ROI and SAC 997311 GST CSV', function (): void {
    $this->actingAs($this->superAdmin, 'admin')
        ->postJson('/admin/push/subscribe', [
            'endpoint' => 'https://fcm.googleapis.com/fcm/send/test-endpoint-123',
            'keys' => [
                'p256dh' => 'test-p256dh-key',
                'auth' => 'test-auth-key',
            ],
        ])
        ->assertOk();

    expect(StaffPushSubscription::where('user_id', $this->superAdmin->id)->count())->toBe(1);

    Booking::create([
        'booking_reference' => 'WW-UTM-101',
        'bike_id' => $this->bike->id,
        'bike_model_id' => $this->bikeModel->id,
        'user_id' => $this->customer->id,
        'pickup_store_id' => $this->store->id,
        'return_store_id' => $this->store->id,
        'channel' => BookingChannel::ONLINE,
        'status' => BookingStatus::CONFIRMED,
        'start_date' => now()->toDateString(),
        'end_date' => now()->addDay()->toDateString(),
        'base_amount' => 1000,
        'deposit_amount' => 0,
        'total_amount' => 1000,
        'gst_rate' => 18.0,
        'sac_code' => '997311',
        'taxable_amount' => 847.46,
        'cgst_amount' => 76.27,
        'sgst_amount' => 76.27,
        'tax_amount' => 152.54,
        'price_breakdown_json' => ['days' => 1],
        'idempotency_key' => 'idem-utm-101',
        'utm_source' => 'google',
        'utm_medium' => 'cpc',
        'utm_campaign' => 'honnavar_scooter_ads',
        'gclid' => 'EAIaIQobChMI_test',
    ]);

    $this->actingAs($this->superAdmin, 'admin')
        ->get('/admin/reports')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('revenue_stats.gst_slabs', 3)
            ->where('revenue_stats.campaign_roi.0.campaign', 'honnavar_scooter_ads')
        );

    $csvRes = $this->actingAs($this->superAdmin, 'admin')
        ->get('/admin/reports/gst-csv')
        ->assertOk();

    expect($csvRes->streamedContent())->toContain('997311')->toContain('18.00');
});
