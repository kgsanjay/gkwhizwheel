<?php

declare(strict_types=1);

use App\Enums\BikeStatus;
use App\Enums\FuelType;
use App\Enums\StoreStatus;
use App\Enums\Transmission;
use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\AdminAuditLog;
use App\Models\Bike;
use App\Models\BikeCategory;
use App\Models\Store;
use App\Models\User;
use App\Models\WebVitalMetric;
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
        'phone' => '9000000001',
        'password' => 'Secret@1234',
        'role' => UserRole::SUPER_ADMIN,
        'status' => UserStatus::ACTIVE,
    ]);

    $this->branchAdmin = User::create([
        'name' => 'Branch Admin',
        'email' => 'admin@whizwheels.in',
        'phone' => '9000000002',
        'password' => 'Secret@1234',
        'role' => UserRole::ADMIN,
        'status' => UserStatus::ACTIVE,
    ]);

    $this->storeManager = User::create([
        'name' => 'Branch Manager',
        'email' => 'manager@whizwheels.in',
        'phone' => '9000000003',
        'password' => 'Secret@1234',
        'role' => UserRole::STORE_MANAGER,
        'status' => UserStatus::ACTIVE,
    ]);

    $this->staff = User::create([
        'name' => 'Counter Staff',
        'email' => 'staff@whizwheels.in',
        'phone' => '9000000004',
        'password' => 'Secret@1234',
        'role' => UserRole::STAFF,
        'status' => UserStatus::ACTIVE,
    ]);

    $this->customer = User::create([
        'name' => 'Customer',
        'email' => 'customer@example.com',
        'phone' => '9000000005',
        'password' => 'Secret@1234',
        'role' => UserRole::CUSTOMER,
        'status' => UserStatus::ACTIVE,
    ]);
});

test('non-superadmin roles receive 403 forbidden on all admin system routes', function (): void {
    foreach ([$this->branchAdmin, $this->storeManager, $this->staff, $this->customer] as $user) {
        $this->actingAs($user)->get('/admin/system')->assertForbidden();
        $this->actingAs($user)->postJson('/admin/system/probes')->assertForbidden();
        $this->actingAs($user)->postJson('/admin/system/benchmark')->assertForbidden();
        $this->actingAs($user)->post('/admin/system/maintenance', ['action' => 'clear_cache'])->assertForbidden();
        $this->actingAs($user)->post("/admin/system/branches/{$this->store->id}/toggle-booking", [
            'accepting_online_bookings' => false,
        ])->assertForbidden();
        $this->actingAs($user)->post('/admin/system/backups')->assertForbidden();
    }
});

test('superadmin can view system suite, run module probes, and hit api health endpoint', function (): void {
    $this->getJson('/api/v1/system/health')->assertUnauthorized();

    $category = BikeCategory::create([
        'name' => 'Scooter',
        'base_daily_rate' => 500,
        'default_deposit_amount' => 1000,
    ]);
    Bike::create([
        'category_id' => $category->id,
        'home_store_id' => $this->store->id,
        'current_store_id' => $this->store->id,
        'brand' => 'Honda',
        'model_name' => 'Activa',
        'registration_number' => 'KA47A0001',
        'fuel_type' => FuelType::PETROL,
        'transmission' => Transmission::AUTOMATIC,
        'odometer_reading' => 100,
        'status' => BikeStatus::AVAILABLE,
    ]);

    $this->actingAs($this->superAdmin)
        ->get('/admin/system')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/System/Index')
            ->has('health.modules')
            ->has('health.infrastructure')
            ->has('health.integrations')
        );

    $this->actingAs($this->superAdmin)
        ->postJson('/admin/system/probes')
        ->assertOk()
        ->assertJsonStructure(['overall_status', 'checked_at', 'modules', 'infrastructure', 'integrations']);

    $this->actingAs($this->superAdmin)
        ->getJson('/api/v1/system/health')
        ->assertSuccessful()
        ->assertJsonStructure(['overall_status', 'modules', 'infrastructure', 'integrations']);
});

test('log viewer strictly blocks path traversal attempts', function (): void {
    $this->actingAs($this->superAdmin)
        ->get('/admin/system/logs/download?file=../../.env')
        ->assertNotFound();

    $this->actingAs($this->superAdmin)
        ->post('/admin/system/logs/clear', ['file' => '../.env'])
        ->assertNotFound();
});

test('web vitals beacon ingests mobile and desktop metrics', function (): void {
    $this->postJson('/api/v1/vitals', [
        'path' => '/honnavar/services/bikes',
        'device_type' => 'mobile',
        'connection_type' => '4g',
        'lcp_ms' => 1450,
        'inp_ms' => 45,
        'cls_score' => 0.02,
        'ttfb_ms' => 180,
    ])->assertCreated();

    expect(WebVitalMetric::count())->toBe(1)
        ->and(WebVitalMetric::first()->device_type)->toBe('mobile')
        ->and(WebVitalMetric::first()->lcp_ms)->toBe(1450.0);
});

test('branch booking pause toggle and critical mutations record admin audit logs', function (): void {
    $this->actingAs($this->superAdmin)
        ->post("/admin/system/branches/{$this->store->id}/toggle-booking", [
            'accepting_online_bookings' => false,
            'booking_pause_notice' => 'Heavy coastal rain — desk walk-ins only',
        ])
        ->assertRedirect();

    $this->store->refresh();
    expect($this->store->accepting_online_bookings)->toBeFalse()
        ->and($this->store->booking_pause_notice)->toBe('Heavy coastal rain — desk walk-ins only');

    $category = BikeCategory::create([
        'name' => 'Scooter',
        'base_daily_rate' => 500,
        'default_deposit_amount' => 1000,
    ]);
    $bike = Bike::create([
        'category_id' => $category->id,
        'home_store_id' => $this->store->id,
        'current_store_id' => $this->store->id,
        'brand' => 'Honda',
        'model_name' => 'Activa',
        'registration_number' => 'KA47Z9999',
        'fuel_type' => FuelType::PETROL,
        'transmission' => Transmission::AUTOMATIC,
        'odometer_reading' => 500,
        'status' => BikeStatus::AVAILABLE,
    ]);

    $this->actingAs($this->superAdmin);
    $bike->update(['base_daily_rate_override' => 650]);

    expect(AdminAuditLog::where('action', 'branch.online_booking_toggled')->exists())->toBeTrue()
        ->and(AdminAuditLog::where('action', 'bike.pricing_or_status.updated')->exists())->toBeTrue();
});

test('admin system returns 200 even with multi-megabyte log tail or missing diagnostic tables', function (): void {
    $largeLog = storage_path('logs/test-large-system-suite.log');
    file_put_contents($largeLog, str_repeat("[2026-12-08 10:00:00] testing.INFO: Probe entry\n", 15000));

    \Illuminate\Support\Facades\Schema::dropIfExists('web_vitals_metrics');
    \Illuminate\Support\Facades\Schema::dropIfExists('admin_audit_logs');

    try {
        $this->actingAs($this->superAdmin)
            ->get('/admin/system?log_file=test-large-system-suite.log')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Admin/System/Index')
                ->has('health.modules')
                ->where('vitals_summary.overall.samples', 0)
            );
    } finally {
        @unlink($largeLog);
    }
});

test('disk threshold >= 10GB is ok, 1-click heal endpoints work for superadmin only, and dashboard returns executive metrics', function (): void {
    $this->actingAs($this->branchAdmin)->post('/admin/system/heal/heartbeat')->assertForbidden();
    $this->actingAs($this->branchAdmin)->post('/admin/system/heal/catalog')->assertForbidden();

    $this->actingAs($this->superAdmin)
        ->post('/admin/system/heal/heartbeat')
        ->assertRedirect();

    $probeRes = $this->actingAs($this->superAdmin)
        ->postJson('/admin/system/probes')
        ->assertOk()
        ->assertJsonStructure(['passing_checks', 'total_checks', 'avg_probe_latency_ms', 'disk_free_gb']);

    $diskProbe = collect($probeRes->json('infrastructure'))->firstWhere('key', 'disk_space');
    if (($diskProbe['meta']['free_gb'] ?? 0) >= 10.0) {
        expect($diskProbe['status'])->toBe('ok');
    }

    $schedulerProbe = collect($probeRes->json('infrastructure'))->firstWhere('key', 'scheduler');
    expect($schedulerProbe['status'])->toBe('ok');

    $this->actingAs($this->superAdmin)
        ->post('/admin/system/heal/catalog')
        ->assertRedirect();

    $this->actingAs($this->superAdmin)
        ->get('/admin/dashboard')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('metrics.today_revenue_gross')
            ->has('metrics.today_revenue_gst')
            ->has('metrics.overdue_returns_count')
            ->has('upcoming_dispatch')
        );
});

it('aggregates per-route and per-viewport vitals (mobile, tablet, desktop) and persists multi-route benchmarks', function (): void {
    $this->postJson('/api/v1/vitals', [
        'path' => '/honnavar/services/bikes',
        'device_type' => 'mobile',
        'viewport' => '390x844',
        'effective_type' => '4g',
        'lcp_ms' => 2900,
        'inp_ms' => 110,
        'cls' => 0.04,
        'ttfb_ms' => 420,
    ])->assertCreated();

    $this->postJson('/api/v1/vitals', [
        'path' => '/honnavar/services/bikes',
        'device_type' => 'tablet',
        'viewport' => '820x1180',
        'effective_type' => '4g',
        'lcp_ms' => 1650,
        'inp_ms' => 80,
        'cls' => 0.02,
        'ttfb_ms' => 280,
    ])->assertCreated();

    $this->postJson('/api/v1/vitals', [
        'path' => '/admin/dashboard',
        'device_type' => 'desktop',
        'viewport' => '1440x900',
        'effective_type' => '4g',
        'lcp_ms' => 1200,
        'inp_ms' => 45,
        'cls' => 0.01,
        'ttfb_ms' => 190,
    ])->assertCreated();

    $benchRes = $this->actingAs($this->superAdmin, 'admin')
        ->postJson('/admin/system/benchmark')
        ->assertOk()
        ->assertJsonStructure([
            'benchmarks',
            'vitals_summary' => ['overall', 'mobile', 'tablet', 'desktop', 'page_matrix', 'slowest_alerts', 'benchmarked_at'],
        ]);

    $matrix = collect($benchRes->json('vitals_summary.page_matrix'));
    $bikesRow = $matrix->firstWhere('path', '/honnavar/services/bikes');
    expect($bikesRow['mobile']['samples'])->toBeGreaterThanOrEqual(1)
        ->and($bikesRow['tablet']['samples'])->toBeGreaterThanOrEqual(1)
        ->and($bikesRow['mobile']['p75_lcp_ms'])->toBeGreaterThanOrEqual(2500)
        ->and($benchRes->json('vitals_summary.slowest_alerts'))->not->toBeEmpty();

    // Cached benchmarks persist on reload without clicking benchmark again
    $this->actingAs($this->superAdmin, 'admin')
        ->get('/admin/system')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->has('benchmarks', 16)
            ->has('vitals_summary.tablet')
            ->has('vitals_summary.page_matrix', 16)
        );
});

it('gates /api/v1/system/cron-tick behind CRON_TICK_TOKEN and runs schedule:run on valid token', function (): void {
    config(['app.cron_token' => 'test-cron-secret-123']);

    $this->getJson('/api/v1/system/cron-tick')->assertUnauthorized();
    $this->getJson('/api/v1/system/cron-tick?token=wrong')->assertUnauthorized();

    $this->getJson('/api/v1/system/cron-tick?token=test-cron-secret-123')
        ->assertOk()
        ->assertJsonStructure(['status', 'ran_at'])
        ->assertJsonPath('status', 'ok');
});

it('probes nominatim with compliant User-Agent and caches OK result for passive loads', function (): void {
    \Illuminate\Support\Facades\Http::fake([
        'nominatim.openstreetmap.org/*' => \Illuminate\Support\Facades\Http::response(['status' => 0, 'message' => 'OK'], 200),
    ]);

    $probeRes = $this->actingAs($this->superAdmin, 'admin')
        ->postJson('/admin/system/probes', ['full' => 1, 'online' => true])
        ->assertOk();

    \Illuminate\Support\Facades\Http::assertSent(function ($req) {
        return str_contains($req->url(), 'nominatim.openstreetmap.org/status.php')
            && $req->header('User-Agent')[0] === 'GKWhizwheelsRentalBike/1.0 (contact@whizwheels.in)';
    });

    $osmLive = collect($probeRes->json('integrations'))->firstWhere('key', 'osm_geocoding');
    expect($osmLive['status'])->toBe('ok')
        ->and($osmLive['detail'])->toContain('HTTP 200');

    // Passive page reload returns cached OK without hitting external HTTP
    $this->actingAs($this->superAdmin, 'admin')
        ->get('/admin/system')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('health.integrations.3.key', 'osm_geocoding')
            ->where('health.integrations.3.status', 'ok')
        );

    // Prune stale vitals endpoint
    $this->actingAs($this->branchAdmin, 'admin')
        ->delete('/admin/system/vitals/prune')
        ->assertForbidden();

    \App\Models\WebVitalMetric::create([
        'path' => '/',
        'device_type' => 'mobile',
        'lcp_ms' => 5508,
        'recorded_at' => now(),
    ]);
    $this->actingAs($this->superAdmin, 'admin')
        ->delete('/admin/system/vitals/prune')
        ->assertRedirect();
    expect(\App\Models\WebVitalMetric::count())->toBe(0);
});
