<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\User;
use App\Notifications\OtpNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class CustomerAuthFlowsTest extends TestCase
{
    use RefreshDatabase;

    protected User $customer;

    protected function setUp(): void
    {
        parent::setUp();

        $this->customer = User::create([
            'name' => 'Asha Rao',
            'email' => 'asha.rao@example.com',
            'phone' => '9876543210',
            'password' => Hash::make('StrongPass#2026!'),
            'role' => UserRole::CUSTOMER,
            'status' => UserStatus::ACTIVE,
            'whatsapp_opt_in' => true,
        ]);
    }

    public function test_instant_otp_send_and_verify_with_10_digit_mobile(): void
    {
        Notification::fake();

        $send = $this->postJson('/login/otp/request', [
            'identifier' => '9876543210',
            'channel' => 'whatsapp',
            'allow_guest' => true,
        ]);

        $send->assertOk()
            ->assertJson([
                'success' => true,
                'user_id' => $this->customer->id,
                'is_new_customer' => false,
            ]);

        $otp = $send->json('debug_otp');
        $challengeId = $send->json('challenge_id');
        $this->assertNotEmpty($otp);
        $this->assertNotEmpty($challengeId);

        $verify = $this->postJson('/login/otp/verify', [
            'user_id' => $this->customer->id,
            'challenge_id' => $challengeId,
            'identifier' => '9876543210',
            'otp' => $otp,
            'remember' => true,
        ]);

        $verify->assertOk()
            ->assertJson([
                'success' => true,
                'status' => 'authenticated',
            ]);

        $this->assertTrue(Auth::guard('web')->check());
        $this->assertFalse(Auth::guard('admin')->check());
        $this->assertSame($this->customer->id, Auth::guard('web')->id());
    }

    public function test_instant_otp_send_and_verify_with_plus91_mobile_and_email(): void
    {
        Notification::fake();

        // +91 mobile
        $sendPhone = $this->postJson('/login/otp/request', [
            'login' => '+919876543210',
            'channel' => 'whatsapp',
            'allow_guest' => true,
        ]);
        $sendPhone->assertOk()->assertJson(['user_id' => $this->customer->id]);

        $verifyPhone = $this->postJson('/login/otp/verify', [
            'challenge_id' => $sendPhone->json('challenge_id'),
            'identifier' => '+919876543210',
            'otp' => $sendPhone->json('debug_otp'),
        ]);
        $verifyPhone->assertOk()->assertJson(['success' => true]);
        $this->assertSame($this->customer->id, Auth::guard('web')->id());

        Auth::guard('web')->logout();

        // Email
        $sendEmail = $this->postJson('/login/otp/request', [
            'identifier' => 'asha.rao@example.com',
            'channel' => 'email',
            'allow_guest' => true,
        ]);
        $sendEmail->assertOk()->assertJson(['user_id' => $this->customer->id]);

        $verifyEmail = $this->postJson('/login/otp/verify', [
            'challenge_id' => $sendEmail->json('challenge_id'),
            'otp' => $sendEmail->json('debug_otp'),
        ]);
        $verifyEmail->assertOk()->assertJson(['success' => true]);
        $this->assertSame($this->customer->id, Auth::guard('web')->id());
    }

    public function test_guest_instant_otp_auto_creates_customer_on_verify(): void
    {
        Notification::fake();

        $send = $this->postJson('/login/otp/request', [
            'login' => '+919123456789',
            'identifier' => '+919123456789',
            'channel' => 'whatsapp',
            'allow_guest' => true,
        ]);

        $send->assertOk()
            ->assertJson([
                'success' => true,
                'user_id' => null,
                'is_new_customer' => true,
            ]);

        Notification::assertSentOnDemand(OtpNotification::class);

        $verify = $this->postJson('/login/otp/verify', [
            'challenge_id' => $send->json('challenge_id'),
            'identifier' => '+919123456789',
            'otp' => $send->json('debug_otp'),
            'name' => 'Karthik Hegde',
            'remember' => true,
        ]);

        $verify->assertOk()
            ->assertJson([
                'success' => true,
                'status' => 'authenticated',
                'is_new_customer' => true,
            ]);

        $created = User::where('phone', '9123456789')->first();
        $this->assertNotNull($created);
        $this->assertSame('Karthik Hegde', $created->name);
        $this->assertSame(UserRole::CUSTOMER, $created->role);
        $this->assertTrue(Auth::guard('web')->check());
        $this->assertSame($created->id, Auth::guard('web')->id());
    }

    public function test_password_login_works_with_mobile_variants_and_email(): void
    {
        foreach (['9876543210', '+919876543210', '919876543210', '09876543210', 'asha.rao@example.com'] as $identifier) {
            Auth::guard('web')->logout();

            $response = $this->post('/login', [
                'login' => $identifier,
                'password' => 'StrongPass#2026!',
            ]);

            $response->assertRedirect(route('account.index'));
            $this->assertTrue(Auth::guard('web')->check(), "Failed password login for {$identifier}");
            $this->assertFalse(Auth::guard('admin')->check());
            $this->assertSame($this->customer->id, Auth::guard('web')->id());
        }
    }

    public function test_new_customer_registration_normalizes_phone_and_logs_into_web_guard(): void
    {
        $response = $this->post('/register', [
            'name' => 'Meera Nayak',
            'email' => 'MEERA.NAYAK@example.com',
            'phone' => '+91 9988776655',
            'password' => 'VeryStrongPass#2026!',
            'whatsapp_opt_in' => true,
        ]);

        $response->assertRedirect(route('account.index'));
        $this->assertTrue(Auth::guard('web')->check());
        $this->assertFalse(Auth::guard('admin')->check());

        $user = User::where('email', 'meera.nayak@example.com')->first();
        $this->assertNotNull($user);
        $this->assertSame('9988776655', $user->phone);
        $this->assertSame(UserRole::CUSTOMER, $user->role);
    }

    public function test_guard_isolation_between_customer_and_admin_sessions(): void
    {
        $staff = User::create([
            'name' => 'Hub Staff',
            'email' => 'hub.staff@whizwheels.in',
            'phone' => '9000011111',
            'password' => Hash::make('StaffStrongPass#2026!'),
            'role' => UserRole::STAFF,
            'status' => UserStatus::ACTIVE,
        ]);

        // Staff cannot request customer OTP
        $this->postJson('/login/otp/request', [
            'login' => '9000011111',
            'allow_guest' => true,
        ])->assertStatus(422);

        // Customer logs in on web guard
        $this->post('/login', [
            'login' => '9876543210',
            'password' => 'StrongPass#2026!',
        ])->assertRedirect(route('account.index'));

        $this->assertTrue(Auth::guard('web')->check());
        $this->assertFalse(Auth::guard('admin')->check());

        // Staff logs in on admin guard without overwriting customer web guard
        $this->post('/admin/login', [
            'login' => 'hub.staff@whizwheels.in',
            'password' => 'StaffStrongPass#2026!',
        ])->assertRedirect(route('admin.dashboard'));

        $this->assertTrue(Auth::guard('admin')->check());
        $this->assertSame($staff->id, Auth::guard('admin')->id());
        $this->assertTrue(Auth::guard('web')->check());
        $this->assertSame($this->customer->id, Auth::guard('web')->id());
    }
}
