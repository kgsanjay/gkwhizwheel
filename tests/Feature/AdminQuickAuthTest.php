<?php

declare(strict_types=1);

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Http\Controllers\Web\Admin\AdminQuickAuthController;
use App\Models\StaffWebauthnCredential;
use App\Models\User;
use App\Services\StaffWebauthnService;
use Illuminate\Support\Facades\Hash;

test('staff member can set 4-digit mpin and unlock on returning visit while mpin_hash stays hidden', function (): void {
    $staff = User::factory()->create([
        'role' => UserRole::STAFF,
        'status' => UserStatus::ACTIVE,
    ]);

    $setRes = $this->actingAs($staff, 'admin')
        ->postJson('/admin/quick-auth/mpin', [
            'mpin' => '4829',
            'mpin_confirmation' => '4829',
        ]);

    $setRes->assertOk()->assertJson(['ok' => true]);
    $staff->refresh();
    expect($staff->mpin_hash)->not->toBeNull()
        ->and(Hash::check('4829', $staff->mpin_hash))->toBeTrue()
        ->and($staff->toArray())->not->toHaveKey('mpin_hash');

    $this->post('/admin/logout');

    $hintCookie = json_encode(['user_id' => $staff->id]);

    $loginPage = $this->withCredentials()
        ->withCookie(AdminQuickAuthController::STAFF_HINT_COOKIE, $hintCookie)
        ->get('/admin/login');
    $loginPage->assertOk();

    $unlockRes = $this->withCredentials()
        ->withCookie(AdminQuickAuthController::STAFF_HINT_COOKIE, $hintCookie)
        ->postJson('/admin/quick-auth/mpin-login', ['mpin' => '4829']);

    $unlockRes->assertOk()->assertJson(['redirect' => route('admin.dashboard')]);
    $this->assertAuthenticatedAs($staff, 'admin');
});

test('mpin quick unlock locks for 15 minutes after 5 failed attempts', function (): void {
    $manager = User::factory()->create([
        'role' => UserRole::STORE_MANAGER,
        'status' => UserStatus::ACTIVE,
        'mpin_hash' => Hash::make('1357'),
        'mpin_set_at' => now(),
    ]);

    $hintCookie = json_encode(['user_id' => $manager->id]);

    for ($i = 1; $i <= 4; $i++) {
        $this->withCredentials()
            ->withCookie(AdminQuickAuthController::STAFF_HINT_COOKIE, $hintCookie)
            ->postJson('/admin/quick-auth/mpin-login', ['mpin' => '0000'])
            ->assertStatus(422);
    }

    $fifth = $this->withCredentials()
        ->withCookie(AdminQuickAuthController::STAFF_HINT_COOKIE, $hintCookie)
        ->postJson('/admin/quick-auth/mpin-login', ['mpin' => '0000']);
    $fifth->assertStatus(423);

    $manager->refresh();
    expect($manager->mpin_locked_until)->not->toBeNull()
        ->and($manager->mpin_locked_until->isFuture())->toBeTrue();

    // Even after the 1-minute route throttle window passes, the 15-minute DB lockout still rejects valid MPIN
    $this->travel(61)->seconds();
    $this->withCredentials()
        ->withCookie(AdminQuickAuthController::STAFF_HINT_COOKIE, $hintCookie)
        ->postJson('/admin/quick-auth/mpin-login', ['mpin' => '1357'])
        ->assertStatus(423);
});

test('customer cannot enroll mpin or use staff quick unlock endpoints', function (): void {
    $customer = User::factory()->create([
        'role' => UserRole::CUSTOMER,
        'status' => UserStatus::ACTIVE,
        'mpin_hash' => Hash::make('2468'),
    ]);

    $this->actingAs($customer, 'web')
        ->postJson('/admin/quick-auth/mpin', [
            'mpin' => '2468',
            'mpin_confirmation' => '2468',
        ])
        ->assertStatus(403);

    $hintCookie = json_encode(['user_id' => $customer->id]);
    $this->withCredentials()
        ->withCookie(AdminQuickAuthController::STAFF_HINT_COOKIE, $hintCookie)
        ->postJson('/admin/quick-auth/mpin-login', ['mpin' => '2468'])
        ->assertStatus(422);

    $this->assertGuest('admin');
});

test('staff can enroll webauthn credential and unlock via openssl verified assertion', function (): void {
    $staff = User::factory()->create([
        'role' => UserRole::STAFF,
        'status' => UserStatus::ACTIVE,
    ]);

    $otherStaff = User::factory()->create([
        'role' => UserRole::STAFF,
        'status' => UserStatus::ACTIVE,
    ]);

    // Generate ECDSA P-256 keypair simulating platform authenticator
    $keyPair = openssl_pkey_new([
        'curve_name' => 'prime256v1',
        'private_key_type' => OPENSSL_KEYTYPE_EC,
    ]);
    $details = openssl_pkey_get_details($keyPair);
    $publicPem = $details['key'];

    $service = app(StaffWebauthnService::class);
    $regOptions = $this->actingAs($staff, 'admin')
        ->postJson('/admin/quick-auth/webauthn/register-options')
        ->assertOk()
        ->json();

    $clientDataReg = $service->base64UrlEncode(json_encode([
        'type' => 'webauthn.create',
        'challenge' => $regOptions['challenge'],
        'origin' => config('app.url', 'http://localhost'),
    ], JSON_THROW_ON_ERROR));

    $credId = $service->base64UrlEncode(random_bytes(16));
    $regRes = $this->actingAs($staff, 'admin')
        ->postJson('/admin/quick-auth/webauthn/register', [
            'credential_id' => $credId,
            'clientDataJSON' => $clientDataReg,
            'public_key_pem' => $publicPem,
            'device_name' => 'Test Pixel Biometric',
        ])
        ->assertOk()
        ->json();

    $credModelId = $regRes['credential']['id'];

    // IDOR guard: another staff member cannot delete this credential
    $this->actingAs($otherStaff, 'admin')
        ->deleteJson("/admin/quick-auth/webauthn/{$credModelId}")
        ->assertStatus(403);

    $this->post('/admin/logout');
    $hintCookie = json_encode(['user_id' => $staff->id]);

    $authOptions = $this->withCredentials()
        ->withCookie(AdminQuickAuthController::STAFF_HINT_COOKIE, $hintCookie)
        ->postJson('/admin/quick-auth/webauthn/login-options')
        ->assertOk()
        ->json();

    $clientDataAuthRaw = json_encode([
        'type' => 'webauthn.get',
        'challenge' => $authOptions['challenge'],
        'origin' => config('app.url', 'http://localhost'),
    ], JSON_THROW_ON_ERROR);

    $rpId = parse_url((string) config('app.url', 'http://localhost'), PHP_URL_HOST) ?: 'localhost';
    $rpHash = hash('sha256', $rpId, true);
    $flags = chr(0x01 | 0x04); // UP + UV
    $signCount = pack('N', 1);
    $authDataRaw = $rpHash . $flags . $signCount;

    $signature = '';
    openssl_sign($authDataRaw . hash('sha256', $clientDataAuthRaw, true), $signature, $keyPair, OPENSSL_ALGO_SHA256);

    $loginRes = $this->withCredentials()
        ->withCookie(AdminQuickAuthController::STAFF_HINT_COOKIE, $hintCookie)
        ->postJson('/admin/quick-auth/webauthn/login', [
            'credential_id' => $credId,
            'clientDataJSON' => $service->base64UrlEncode($clientDataAuthRaw),
            'authenticatorData' => $service->base64UrlEncode($authDataRaw),
            'signature' => $service->base64UrlEncode($signature),
        ]);

    $loginRes->assertOk()->assertJson(['redirect' => route('admin.dashboard')]);
    $this->assertAuthenticatedAs($staff, 'admin');

    expect(StaffWebauthnCredential::find($credModelId)?->sign_count)->toBe(1);
});

test('superadmin with 2fa enabled bypasses authenticator otp when unlocking via mpin and lands on dashboard', function (): void {
    $superAdmin = User::factory()->create([
        'role' => UserRole::SUPER_ADMIN,
        'status' => UserStatus::ACTIVE,
        'mpin_hash' => Hash::make('9182'),
        'mpin_set_at' => now(),
        'two_factor_secret' => encrypt('JBSWY3DPEHPK3PXP'),
        'two_factor_confirmed_at' => now(),
    ]);

    $hintCookie = json_encode(['user_id' => $superAdmin->id]);

    $unlockRes = $this->withCredentials()
        ->withCookie(AdminQuickAuthController::STAFF_HINT_COOKIE, $hintCookie)
        ->postJson('/admin/quick-auth/mpin-login', ['mpin' => '9182']);

    $unlockRes->assertOk()
        ->assertJson(['redirect' => route('admin.dashboard')]);

    $this->assertAuthenticatedAs($superAdmin, 'admin');
    expect(session('admin_2fa_verified'))->toBeTrue()
        ->and(session('admin_unlock_method'))->toBe('mpin')
        ->and(session('2fa_verified_at'))->toBeInt();

    $this->get('/admin/dashboard')->assertOk();
});

test('superadmin with 2fa enabled bypasses authenticator otp when unlocking via biometric webauthn and lands on dashboard', function (): void {
    $superAdmin = User::factory()->create([
        'role' => UserRole::SUPER_ADMIN,
        'status' => UserStatus::ACTIVE,
        'two_factor_secret' => encrypt('JBSWY3DPEHPK3PXP'),
        'two_factor_confirmed_at' => now(),
    ]);

    $keyPair = openssl_pkey_new([
        'curve_name' => 'prime256v1',
        'private_key_type' => OPENSSL_KEYTYPE_EC,
    ]);
    $details = openssl_pkey_get_details($keyPair);
    $publicPem = $details['key'];

    $service = app(StaffWebauthnService::class);
    $regOptions = $this->actingAs($superAdmin, 'admin')
        ->postJson('/admin/quick-auth/webauthn/register-options')
        ->assertOk()
        ->json();

    $clientDataReg = $service->base64UrlEncode(json_encode([
        'type' => 'webauthn.create',
        'challenge' => $regOptions['challenge'],
        'origin' => config('app.url', 'http://localhost'),
    ], JSON_THROW_ON_ERROR));

    $credId = $service->base64UrlEncode(random_bytes(16));
    $this->actingAs($superAdmin, 'admin')
        ->postJson('/admin/quick-auth/webauthn/register', [
            'credential_id' => $credId,
            'clientDataJSON' => $clientDataReg,
            'public_key_pem' => $publicPem,
            'device_name' => 'MacBook TouchID',
        ])
        ->assertOk();

    $this->post('/admin/logout');
    $hintCookie = json_encode(['user_id' => $superAdmin->id]);

    $authOptions = $this->withCredentials()
        ->withCookie(AdminQuickAuthController::STAFF_HINT_COOKIE, $hintCookie)
        ->postJson('/admin/quick-auth/webauthn/login-options')
        ->assertOk()
        ->json();

    $clientDataAuthRaw = json_encode([
        'type' => 'webauthn.get',
        'challenge' => $authOptions['challenge'],
        'origin' => config('app.url', 'http://localhost'),
    ], JSON_THROW_ON_ERROR);

    $rpId = parse_url((string) config('app.url', 'http://localhost'), PHP_URL_HOST) ?: 'localhost';
    $rpHash = hash('sha256', $rpId, true);
    $flags = chr(0x01 | 0x04);
    $signCount = pack('N', 1);
    $authDataRaw = $rpHash . $flags . $signCount;

    $signature = '';
    openssl_sign($authDataRaw . hash('sha256', $clientDataAuthRaw, true), $signature, $keyPair, OPENSSL_ALGO_SHA256);

    $loginRes = $this->withCredentials()
        ->withCookie(AdminQuickAuthController::STAFF_HINT_COOKIE, $hintCookie)
        ->postJson('/admin/quick-auth/webauthn/login', [
            'credential_id' => $credId,
            'clientDataJSON' => $service->base64UrlEncode($clientDataAuthRaw),
            'authenticatorData' => $service->base64UrlEncode($authDataRaw),
            'signature' => $service->base64UrlEncode($signature),
        ]);

    $loginRes->assertOk()
        ->assertJson(['redirect' => route('admin.dashboard')]);

    $this->assertAuthenticatedAs($superAdmin, 'admin');
    expect(session('admin_2fa_verified'))->toBeTrue()
        ->and(session('admin_unlock_method'))->toBe('biometric')
        ->and(session('2fa_verified_at'))->toBeInt();

    $this->get('/admin/dashboard')->assertOk();
});

test('customer otp login and customer logout preserve staff hint cookie and allow mpin unlock on admin login', function (): void {
    $staff = User::factory()->create([
        'role' => UserRole::STORE_MANAGER,
        'status' => UserStatus::ACTIVE,
        'mpin_hash' => Hash::make('2580'),
        'mpin_set_at' => now(),
    ]);

    $customer = User::factory()->create([
        'role' => UserRole::CUSTOMER,
        'status' => UserStatus::ACTIVE,
        'phone' => '9876001122',
    ]);

    $hintCookie = json_encode(['user_id' => $staff->id]);

    // 1. Customer logs in via OTP while staff hint cookie is present on the phone
    \Illuminate\Support\Facades\Cache::put("login_otp:{$customer->id}", '112233', 600);
    $otpRes = $this->withCredentials()
        ->withCookie(AdminQuickAuthController::STAFF_HINT_COOKIE, $hintCookie)
        ->postJson('/login/otp/verify', [
            'user_id' => $customer->id,
            'otp' => '112233',
        ]);
    $otpRes->assertOk();
    $this->assertAuthenticatedAs($customer, 'web');

    // Ensure ww_staff_hint was NOT queued for deletion
    $queuedForget = collect($otpRes->headers->getCookies())
        ->first(fn ($c) => $c->getName() === AdminQuickAuthController::STAFF_HINT_COOKIE && $c->getExpiresTime() < time());
    expect($queuedForget)->toBeNull();

    // 2. Customer logs out from /
    $logoutRes = $this->withCredentials()
        ->withCookie(AdminQuickAuthController::STAFF_HINT_COOKIE, $hintCookie)
        ->post('/logout');
    $logoutRes->assertRedirect('/');

    $queuedForgetAfterLogout = collect($logoutRes->headers->getCookies())
        ->first(fn ($c) => $c->getName() === AdminQuickAuthController::STAFF_HINT_COOKIE && $c->getExpiresTime() < time());
    expect($queuedForgetAfterLogout)->toBeNull();

    // 3. Visiting /admin/login with the preserved ww_staff_hint still offers quickUnlock & MPIN unlock works
    $this->withCredentials()
        ->withCookie(AdminQuickAuthController::STAFF_HINT_COOKIE, $hintCookie)
        ->get('/admin/login')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/Login')
            ->where('quickUnlock.name', $staff->name)
            ->where('quickUnlock.has_mpin', true)
        );

    $this->withCredentials()
        ->withCookie(AdminQuickAuthController::STAFF_HINT_COOKIE, $hintCookie)
        ->postJson('/admin/quick-auth/mpin-login', ['mpin' => '2580'])
        ->assertOk()
        ->assertJson(['redirect' => route('admin.dashboard')]);

    $this->assertAuthenticatedAs($staff, 'admin');
});
