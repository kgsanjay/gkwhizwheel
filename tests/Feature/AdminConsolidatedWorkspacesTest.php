<?php

declare(strict_types=1);

use App\Enums\StoreStatus;
use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\Store;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->store = Store::create([
        'name' => 'Honnavar Hub',
        'code' => 'HON-WS-01',
        'address_line' => 'Port Road, Honnavar',
        'city' => 'Honnavar',
        'state' => 'Karnataka',
        'pincode' => '581334',
        'latitude' => 14.2810,
        'longitude' => 74.4530,
        'phone' => '+918660989586',
        'status' => StoreStatus::ACTIVE,
        'services' => ['two_wheelers', 'taxi', 'homestay', 'boating'],
    ]);
    $this->superAdmin = User::factory()->create([
        'role' => UserRole::SUPER_ADMIN,
        'status' => UserStatus::ACTIVE,
        'two_factor_confirmed_at' => now(),
    ]);
    $this->staff = User::factory()->create([
        'role' => UserRole::STAFF,
        'status' => UserStatus::ACTIVE,
    ]);
    $this->staff->stores()->attach($this->store->id);
    \Illuminate\Support\Facades\DB::table('service_user')->insert(
        array_map(fn (string $svc) => ['user_id' => $this->staff->id, 'service_type' => $svc], ['two_wheelers', 'taxi', 'homestay', 'boating'])
    );
});

test('all 8 consolidated admin workspaces render successfully for super admin', function (): void {
    $this->actingAs($this->superAdmin)->withSession(['admin_2fa_verified' => true]);

    $this->get('/admin/dashboard')->assertOk()->assertInertia(fn (Assert $p) => $p->component('Admin/Dashboard'));
    $this->get('/staff/scan')->assertOk()->assertInertia(fn (Assert $p) => $p->component('Staff/ScanBooking'));
    $this->get('/admin/bookings')->assertOk()->assertInertia(fn (Assert $p) => $p->component('Admin/Bookings/Index'));
    $this->get('/admin/bikes')->assertOk()->assertInertia(fn (Assert $p) => $p->component('Admin/Bikes/Index'));
    $this->get('/admin/cabs')->assertOk()->assertInertia(fn (Assert $p) => $p->component('Admin/Cabs/Workspace'));
    $this->get('/admin/services-hub')->assertOk()->assertInertia(fn (Assert $p) => $p->component('Admin/ServicesHub/Workspace'));
    $this->get('/admin/growth')->assertOk()->assertInertia(fn (Assert $p) => $p->component('Admin/Growth/Workspace'));
    $this->get('/admin/settings')->assertOk()->assertInertia(fn (Assert $p) => $p->component('Admin/Settings/Index'));
});

test('legacy GET routes redirect cleanly to consolidated workspaces with tab or action params', function (): void {
    $this->actingAs($this->superAdmin)->withSession(['admin_2fa_verified' => true]);

    $this->get('/admin/dispatch')->assertRedirect('/admin/bookings?view=timeline');
    $this->get('/admin/relocations')->assertRedirect('/admin/bikes?tab=relocations');
    $this->get('/admin/bike-models')->assertRedirect('/admin/bikes?tab=models');
    $this->get('/admin/pricing')->assertRedirect('/admin/bikes?tab=tariffs');
    $this->get('/admin/bikes/create')->assertRedirect('/admin/bikes?action=create');
    $this->get('/admin/cab-operations')->assertRedirect('/admin/cabs?tab=bookings');
    $this->get('/admin/services/taxi/bookings')->assertRedirect('/admin/cabs?tab=bookings');
    $this->get('/admin/services/taxi/items')->assertRedirect('/admin/cabs?tab=fleet');
    $this->get('/admin/service-enquiries')->assertRedirect('/admin/services-hub?tab=bookings');
    $this->get('/admin/services/boating/bookings')->assertRedirect('/admin/services-hub?service=boating&tab=bookings');
    $this->get('/admin/services/homestay/items')->assertRedirect('/admin/services-hub?service=homestay&tab=packages');
    $this->get('/admin/customers')->assertRedirect('/admin/growth?tab=customers');
    $this->get('/admin/coupons')->assertRedirect('/admin/growth?tab=coupons');
    $this->get('/admin/stores')->assertRedirect('/admin/settings?tab=branches');
    $this->get('/admin/pickup-points')->assertRedirect('/admin/settings?tab=pickup-points');
    $this->get('/admin/staff')->assertRedirect('/admin/settings?tab=staff');
});

test('staff role is forbidden from growth and settings workspaces', function (): void {
    $this->actingAs($this->staff);

    $this->get('/admin/bookings')->assertOk();
    $this->get('/admin/bikes')->assertOk();
    $this->get('/admin/cabs')->assertOk();
    $this->get('/admin/services-hub')->assertOk();
    $this->get('/admin/growth')->assertForbidden();
    $this->get('/admin/settings')->assertForbidden();
});
