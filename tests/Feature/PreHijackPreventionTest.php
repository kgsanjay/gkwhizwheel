<?php

declare(strict_types=1);

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;

uses(RefreshDatabase::class);

test('register and checkoutResolve leave phone_verified_at null and whatsapp_opt_in false', function (): void {
    Notification::fake();

    $registerRes = $this->postJson('/api/v1/auth/register', [
        'name' => 'Attacker Guest',
        'email' => 'attacker.register@example.com',
        'phone' => '9811112222',
        'password' => 'Secret123!',
        'password_confirmation' => 'Secret123!',
    ]);

    $registerRes->assertStatus(201);
    $registeredUser = User::where('phone', '9811112222')->firstOrFail();
    expect($registeredUser->phone_verified_at)->toBeNull()
        ->and((bool) $registeredUser->whatsapp_opt_in)->toBeFalse();

    $resolveRes = $this->postJson('/api/v1/auth/checkout-resolve', [
        'name' => 'Guest Checkout User',
        'phone' => '9822223333',
        'email' => 'guest.checkout@example.com',
        'verify_phone' => false,
    ]);

    $resolveRes->assertStatus(201);
    $guestUser = User::where('phone', '9822223333')->firstOrFail();
    expect($guestUser->phone_verified_at)->toBeNull()
        ->and((bool) $guestUser->whatsapp_opt_in)->toBeFalse();
});

test('checkoutVerifyOtp revokes pre-existing tokens, DB sessions, and rotates password on first OTP verification', function (): void {
    Notification::fake();

    $user = User::create([
        'name' => 'PreHijack Victim',
        'phone' => '9833334444',
        'email' => 'victim.checkout@example.com',
        'password' => Hash::make('AttackerKnownPass123!'),
        'role' => UserRole::CUSTOMER,
        'status' => UserStatus::ACTIVE,
        'whatsapp_opt_in' => false,
    ]);

    $oldToken = $user->createToken('pre-hijack-token');
    $oldPasswordHash = $user->password;

    DB::table('sessions')->insert([
        'id' => 'attacker-session-checkout',
        'user_id' => $user->id,
        'ip_address' => '127.0.0.1',
        'user_agent' => 'AttackerBrowser/1.0',
        'payload' => base64_encode('test'),
        'last_activity' => time(),
    ]);

    Cache::put("checkout_otp:{$user->id}", '123456', now()->addMinutes(10));

    $res = $this->postJson('/api/v1/auth/checkout-verify-otp', [
        'user_id' => $user->id,
        'otp' => '123456',
    ]);

    $res->assertStatus(200)->assertJson(['success' => true, 'status' => 'authenticated']);

    $user->refresh();
    expect($user->phone_verified_at)->not->toBeNull()
        ->and((bool) $user->whatsapp_opt_in)->toBeTrue()
        ->and($user->password)->not->toBe($oldPasswordHash)
        ->and(Hash::check('AttackerKnownPass123!', $user->password))->toBeFalse();

    // Old token deleted, only the newly issued token exists
    expect($user->tokens()->where('id', $oldToken->accessToken->id)->exists())->toBeFalse()
        ->and($user->tokens()->count())->toBe(1);

    // Pre-verification DB session deleted
    expect(DB::table('sessions')->where('id', 'attacker-session-checkout')->exists())->toBeFalse();
});

test('verifyOtp revokes pre-existing tokens, DB sessions, and rotates password on first OTP verification', function (): void {
    $user = User::create([
        'name' => 'Otp Victim',
        'phone' => '9844445555',
        'email' => 'victim.otp@example.com',
        'password' => Hash::make('AttackerPass999!'),
        'role' => UserRole::CUSTOMER,
        'status' => UserStatus::ACTIVE,
        'whatsapp_opt_in' => false,
    ]);

    $oldToken = $user->createToken('pre-hijack-otp-token');
    $oldPasswordHash = $user->password;

    DB::table('sessions')->insert([
        'id' => 'attacker-session-otp',
        'user_id' => $user->id,
        'ip_address' => '127.0.0.1',
        'user_agent' => 'AttackerBrowser/1.0',
        'payload' => base64_encode('test'),
        'last_activity' => time(),
    ]);

    Cache::put('otp:victim.otp@example.com', '654321', now()->addMinutes(10));

    $res = $this->postJson('/api/v1/auth/otp/verify', [
        'email' => 'victim.otp@example.com',
        'otp' => '654321',
    ]);

    $res->assertOk()->assertJson(['success' => true]);

    $user->refresh();
    expect($user->phone_verified_at)->not->toBeNull()
        ->and($user->password)->not->toBe($oldPasswordHash)
        ->and($user->tokens()->where('id', $oldToken->accessToken->id)->exists())->toBeFalse()
        ->and($user->tokens()->count())->toBe(1)
        ->and(DB::table('sessions')->where('id', 'attacker-session-otp')->exists())->toBeFalse();
});

test('verifyCustomerOtp revokes pre-existing tokens, DB sessions, and rotates password on first OTP verification', function (): void {
    $user = User::create([
        'name' => 'Web Login Victim',
        'phone' => '9855556666',
        'email' => 'victim.web@example.com',
        'password' => Hash::make('AttackerWebPass1!'),
        'role' => UserRole::CUSTOMER,
        'status' => UserStatus::ACTIVE,
        'whatsapp_opt_in' => false,
    ]);

    $oldToken = $user->createToken('pre-hijack-web-token');
    $oldPasswordHash = $user->password;

    DB::table('sessions')->insert([
        'id' => 'attacker-session-web',
        'user_id' => $user->id,
        'ip_address' => '127.0.0.1',
        'user_agent' => 'AttackerBrowser/1.0',
        'payload' => base64_encode('test'),
        'last_activity' => time(),
    ]);

    Cache::put("login_otp:{$user->id}", '778899', 600);

    $res = $this->postJson('/login/otp/verify', [
        'user_id' => $user->id,
        'otp' => '778899',
    ]);

    $res->assertOk()->assertJson(['success' => true, 'status' => 'authenticated']);

    $user->refresh();
    expect($user->phone_verified_at)->not->toBeNull()
        ->and((bool) $user->whatsapp_opt_in)->toBeTrue()
        ->and($user->password)->not->toBe($oldPasswordHash)
        ->and($user->tokens()->where('id', $oldToken->accessToken->id)->exists())->toBeFalse()
        ->and(DB::table('sessions')->where('id', 'attacker-session-web')->exists())->toBeFalse();
});

test('otp notification toSms formats origin-bound WebOTP line matching app.url host', function (): void {
    config(['app.url' => 'https://staging.whizwheels.in']);
    $user = User::factory()->make();
    $sms = (new \App\Notifications\OtpNotification('482910'))->toSms($user);

    expect($sms)->toEndWith('@staging.whizwheels.in #482910');
});
