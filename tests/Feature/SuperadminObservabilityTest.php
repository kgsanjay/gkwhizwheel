<?php

declare(strict_types=1);

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\ClientErrorLog;
use App\Models\IntegrationLog;
use App\Models\ScheduledTaskRun;
use App\Models\SecurityLog;
use App\Models\SlowQueryLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    $this->superAdmin = User::create([
        'name' => 'Super Admin',
        'email' => 'super@whizwheels.in',
        'phone' => '9000000011',
        'password' => 'Secret@1234',
        'role' => UserRole::SUPER_ADMIN,
        'status' => UserStatus::ACTIVE,
    ]);

    $this->branchAdmin = User::create([
        'name' => 'Branch Admin',
        'email' => 'admin@whizwheels.in',
        'phone' => '9000000012',
        'password' => 'Secret@1234',
        'role' => UserRole::ADMIN,
        'status' => UserStatus::ACTIVE,
    ]);
});

it('blocks non-superadmin users from observability action endpoints with 403', function (): void {
    $intLog = IntegrationLog::record('phonepe', 'outbound', 'failed', 'TXN_TEST_1');
    $secLog = SecurityLog::record('mpin_lockout', $this->branchAdmin->id, $this->branchAdmin->email);

    $this->actingAs($this->branchAdmin, 'admin')
        ->post("/admin/system/integrations/{$intLog->id}/reverify-phonepe")
        ->assertForbidden();

    $this->actingAs($this->branchAdmin, 'admin')
        ->post("/admin/system/integrations/{$intLog->id}/retry-whatsapp")
        ->assertForbidden();

    $this->actingAs($this->branchAdmin, 'admin')
        ->post('/admin/system/sessions/fake-session-id/revoke')
        ->assertForbidden();

    $this->actingAs($this->branchAdmin, 'admin')
        ->post("/admin/system/security/{$secLog->id}/clear-lockout")
        ->assertForbidden();

    $this->actingAs($this->branchAdmin, 'admin')
        ->post('/admin/system/logs/resolve', ['signature' => 'abc123'])
        ->assertForbidden();
});

it('sanitizes secret keys in integration logs and allows phonepe reverify', function (): void {
    Http::fake([
        '*' => Http::response(['success' => true, 'code' => 'PAYMENT_SUCCESS', 'data' => ['state' => 'COMPLETED', 'amount' => 50000]], 200),
    ]);

    $log = IntegrationLog::record(
        channel: 'phonepe',
        direction: 'outbound',
        status: 'failed',
        referenceId: 'TXN_DEMO_99',
        endpoint: '/pg/v1/pay',
        httpStatus: 500,
        payload: [
            'merchantOrderId' => 'TXN_DEMO_99',
            'access_token' => 'secret-token-value',
            'nested' => ['salt_key' => 'do-not-leak'],
        ],
        errorMessage: 'Gateway timeout'
    );

    expect($log->payload['access_token'])->toBe('[REDACTED]')
        ->and($log->payload['nested']['salt_key'])->toBe('[REDACTED]')
        ->and($log->payload['merchantOrderId'])->toBe('TXN_DEMO_99');

    $this->actingAs($this->superAdmin, 'admin')
        ->post("/admin/system/integrations/{$log->id}/reverify-phonepe")
        ->assertRedirect();
});

it('revokes an active database session and clears user mpin lockout', function (): void {
    DB::table('sessions')->insert([
        'id' => 'target-session-123',
        'user_id' => $this->branchAdmin->id,
        'ip_address' => '127.0.0.1',
        'user_agent' => 'TestAgent/1.0',
        'payload' => base64_encode('test'),
        'last_activity' => time(),
    ]);

    $this->branchAdmin->forceFill([
        'mpin_attempts' => 5,
        'mpin_locked_until' => now()->addMinutes(15),
    ])->save();

    $secLog = SecurityLog::record('mpin_lockout', $this->branchAdmin->id, $this->branchAdmin->email);

    $this->actingAs($this->superAdmin, 'admin')
        ->post('/admin/system/sessions/target-session-123/revoke')
        ->assertRedirect();

    expect(DB::table('sessions')->where('id', 'target-session-123')->exists())->toBeFalse();
    expect(SecurityLog::where('event_type', 'session_revoked')->exists())->toBeTrue();

    $this->actingAs($this->superAdmin, 'admin')
        ->post("/admin/system/security/{$secLog->id}/clear-lockout")
        ->assertRedirect();

    $this->branchAdmin->refresh();
    expect($this->branchAdmin->mpin_attempts)->toBe(0)
        ->and($this->branchAdmin->mpin_locked_until)->toBeNull();
    expect($secLog->fresh()->resolved_at)->not->toBeNull();
});

it('collects and deduplicates frontend client errors and renders all observability props', function (): void {
    $this->postJson('/api/v1/system/client-errors', [
        'message' => 'TypeError: Cannot read properties of undefined',
        'stack' => 'at Welcome.jsx:42',
        'url' => 'https://staging.whizwheels.in/',
    ])->assertCreated();

    $this->postJson('/api/v1/system/client-errors', [
        'message' => 'TypeError: Cannot read properties of undefined',
        'stack' => 'at Welcome.jsx:42',
        'url' => 'https://staging.whizwheels.in/',
    ])->assertCreated();

    expect(ClientErrorLog::count())->toBe(1)
        ->and(ClientErrorLog::first()->occurrences)->toBe(2);

    SlowQueryLog::create([
        'sql' => 'SELECT * FROM bookings WHERE status = ?',
        'time_ms' => 245.5,
        'route' => 'admin.bookings.index',
        'created_at' => now(),
    ]);

    ScheduledTaskRun::record('system:scheduler-heartbeat', 'success', 'OK', 12);

    $this->actingAs($this->superAdmin, 'admin')
        ->get('/admin/system')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/System/Index')
            ->has('integration_logs')
            ->has('security_logs')
            ->has('active_sessions')
            ->has('slow_queries', 1)
            ->has('table_stats')
            ->has('client_errors', 1)
            ->has('scheduled_task_runs', 1)
        );
});
