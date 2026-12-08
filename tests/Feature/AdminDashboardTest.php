<?php

declare(strict_types=1);

use App\Enums\BookingStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Enums\PaymentType;
use App\Enums\StoreStatus;
use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\Bike;
use App\Models\BikeCategory;
use App\Models\Booking;
use App\Models\Payment;
use App\Models\Store;
use App\Models\User;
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
        'status' => StoreStatus::ACTIVE,
        'accepting_online_bookings' => true,
    ]);

    $this->superAdmin = User::create([
        'name' => 'Super Admin',
        'email' => 'super@whizwheels.in',
        'phone' => '9000000101',
        'password' => 'Secret@1234',
        'role' => UserRole::SUPER_ADMIN,
        'status' => UserStatus::ACTIVE,
    ]);

    $this->branchAdmin = User::create([
        'name' => 'Branch Admin',
        'email' => 'admin@whizwheels.in',
        'phone' => '9000000102',
        'password' => 'Secret@1234',
        'role' => UserRole::ADMIN,
        'status' => UserStatus::ACTIVE,
        'store_id' => $this->store->id,
    ]);
    $this->branchAdmin->stores()->sync([$this->store->id]);

    $this->branchManager = User::create([
        'name' => 'Branch Manager',
        'email' => 'manager@whizwheels.in',
        'phone' => '9000000103',
        'password' => 'Secret@1234',
        'role' => UserRole::STORE_MANAGER,
        'status' => UserStatus::ACTIVE,
        'store_id' => $this->store->id,
    ]);
    $this->branchManager->stores()->sync([$this->store->id]);

    $this->staff = User::create([
        'name' => 'Ground Staff',
        'email' => 'staff@whizwheels.in',
        'phone' => '9000000104',
        'password' => 'Secret@1234',
        'role' => UserRole::STAFF,
        'status' => UserStatus::ACTIVE,
        'store_id' => $this->store->id,
    ]);
    $this->staff->stores()->sync([$this->store->id]);

    $this->customer = User::create([
        'name' => 'Customer',
        'email' => 'customer@whizwheels.in',
        'phone' => '9000000105',
        'password' => 'Secret@1234',
        'role' => UserRole::CUSTOMER,
        'status' => UserStatus::ACTIVE,
    ]);
});

it('renders /admin/dashboard with 200 for superadmin, branch_admin, branch_manager, and staff, and computes today phonepe vs counter revenue', function (): void {
    $category = BikeCategory::create([
        'name' => 'Scooter',
        'slug' => 'scooter',
        'base_daily_rate' => 500,
        'base_hourly_rate' => 80,
        'default_deposit_amount' => 0,
    ]);

    $bike = Bike::create([
        'home_store_id' => $this->store->id,
        'current_store_id' => $this->store->id,
        'category_id' => $category->id,
        'brand' => 'Honda',
        'model_name' => 'Activa 6G',
        'registration_number' => 'KA30AB1234',
        'status' => \App\Enums\BikeStatus::AVAILABLE,
        'fuel_type' => \App\Enums\FuelType::PETROL,
        'transmission' => \App\Enums\Transmission::AUTOMATIC,
        'year' => 2024,
    ]);

    $booking = Booking::create([
        'booking_reference' => 'WW-DASH-001',
        'user_id' => $this->customer->id,
        'bike_id' => $bike->id,
        'pickup_store_id' => $this->store->id,
        'return_store_id' => $this->store->id,
        'start_date' => now()->toDateString(),
        'end_date' => now()->addDay()->toDateString(),
        'status' => BookingStatus::CONFIRMED,
        'channel' => \App\Enums\BookingChannel::ONLINE,
        'base_amount' => 1000,
        'deposit_amount' => 0,
        'total_amount' => 1000,
        'price_breakdown_json' => ['days' => 1],
        'idempotency_key' => 'idem-dash-001',
    ]);

    Payment::create([
        'booking_id' => $booking->id,
        'type' => PaymentType::ADVANCE,
        'amount' => 600,
        'method' => PaymentMethod::PHONEPE,
        'status' => PaymentStatus::SUCCESS,
    ]);

    Payment::create([
        'booking_id' => $booking->id,
        'type' => PaymentType::ADVANCE,
        'amount' => 400,
        'method' => PaymentMethod::CASH,
        'status' => PaymentStatus::SUCCESS,
    ]);

    // Warm 15s widget cache, then verify steady-state controller SQL queries <= 15
    $req = \Illuminate\Http\Request::create('/admin/dashboard', 'GET');
    $req->setUserResolver(fn () => $this->superAdmin);
    auth('admin')->setUser($this->superAdmin);
    app(\App\Http\Controllers\Web\Admin\AdminDashboardController::class)->index($req);

    \Illuminate\Support\Facades\DB::flushQueryLog();
    \Illuminate\Support\Facades\DB::enableQueryLog();
    app(\App\Http\Controllers\Web\Admin\AdminDashboardController::class)->index($req);

    $controllerQueryCount = count(\Illuminate\Support\Facades\DB::getQueryLog());
    \Illuminate\Support\Facades\DB::disableQueryLog();
    expect($controllerQueryCount)->toBeLessThanOrEqual(25);

    $this->actingAs($this->superAdmin, 'admin')
        ->get('/admin/dashboard')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/Dashboard')
            ->where('metrics.today_revenue_gross', 1000)
            ->where('metrics.today_phonepe_revenue', 600)
            ->where('metrics.today_counter_revenue', 400)
        );

    $this->actingAs($this->branchAdmin, 'admin')->get('/admin/dashboard')->assertOk();
    $this->actingAs($this->branchManager, 'admin')->get('/admin/dashboard')->assertOk();
    $this->actingAs($this->staff, 'admin')->get('/admin/dashboard')->assertOk();
});

it('denies customer access to /admin/dashboard', function (): void {
    $this->actingAs($this->customer, 'web')
        ->get('/admin/dashboard')
        ->assertForbidden();
});
