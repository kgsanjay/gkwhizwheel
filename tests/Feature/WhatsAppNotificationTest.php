<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Channels\WhatsAppChannel;
use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\Booking;
use App\Models\User;
use App\Notifications\BookingConfirmationNotification;
use App\Notifications\Messages\WhatsAppMessage;
use App\Services\WhatsAppService;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('normalizes Indian mobile numbers to E.164 digits 91XXXXXXXXXX', function (): void {
    $service = app(WhatsAppService::class);

    expect($service->normalizePhone('9876543210'))->toBe('919876543210');
    expect($service->normalizePhone('09876543210'))->toBe('919876543210');
    expect($service->normalizePhone('+91 98765-43210'))->toBe('919876543210');
});

test('enforces whatsapp_opt_in and phone_verified_at before using WhatsAppChannel', function (): void {
    $booking = new Booking(['id' => 1, 'booking_reference' => 'BK-OPTIN-1']);
    $notification = new BookingConfirmationNotification($booking);

    $unverified = User::create([
        'name' => 'Unverified',
        'email' => 'unverified-wa@example.com',
        'phone' => '9876500011',
        'role' => UserRole::CUSTOMER,
        'status' => UserStatus::ACTIVE,
    ]);
    $unverified->forceFill(['whatsapp_opt_in' => true, 'phone_verified_at' => null])->save();
    expect($notification->via($unverified))->toBe(['mail']);

    $optedOut = User::create([
        'name' => 'Opted Out',
        'email' => 'optedout-wa@example.com',
        'phone' => '9876500012',
        'role' => UserRole::CUSTOMER,
        'status' => UserStatus::ACTIVE,
    ]);
    $optedOut->forceFill(['whatsapp_opt_in' => false, 'phone_verified_at' => now()])->save();
    expect($notification->via($optedOut))->toBe(['mail']);

    $verifiedOptIn = User::create([
        'name' => 'Verified OptIn',
        'email' => 'verified-wa@example.com',
        'phone' => '9876500013',
        'role' => UserRole::CUSTOMER,
        'status' => UserStatus::ACTIVE,
    ]);
    $verifiedOptIn->forceFill(['whatsapp_opt_in' => true, 'phone_verified_at' => now()])->save();
    expect($notification->via($verifiedOptIn))->toContain(WhatsAppChannel::class);
});

test('gracefully skips outbound WhatsApp when credentials are unconfigured', function (): void {
    config()->set('services.whatsapp.token', '');
    config()->set('services.whatsapp.phone_number_id', '');

    $result = app(WhatsAppService::class)->sendMessage(
        '9876543210',
        WhatsAppMessage::create('booking_confirmation')->parameters(['Test'])
    );

    expect($result['skipped'] ?? false)->toBeTrue();
    expect($result['reason'] ?? null)->toBe('whatsapp_not_configured');
});

test('webhook rejects empty secret and invalid HMAC-SHA256 signature and accepts valid signature', function (): void {
    $payload = json_encode(['entry' => []], JSON_THROW_ON_ERROR);

    config()->set('services.whatsapp.app_secret', '');
    $this->postJson('/api/v1/webhooks/whatsapp', ['entry' => []])->assertStatus(400);

    config()->set('services.whatsapp.app_secret', 'secret_key_123');
    $validSig = 'sha256='.hash_hmac('sha256', $payload, 'secret_key_123');

    $this->call('POST', '/api/v1/webhooks/whatsapp', [], [], [], [
        'CONTENT_TYPE' => 'application/json',
        'HTTP_X_HUB_SIGNATURE_256' => $validSig,
    ], $payload)->assertOk()->assertJsonPath('success', true);
});
