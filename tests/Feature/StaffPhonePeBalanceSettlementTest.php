<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\BikeStatus;
use App\Enums\BookingChannel;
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
use App\Services\BikeBookingPayments;
use App\Services\PhonePeService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Mockery;
use Tests\TestCase;

class StaffPhonePeBalanceSettlementTest extends TestCase
{
    use RefreshDatabase;

    private Store $honnavarStore;
    private Store $murudeshwarStore;
    private Bike $bike;
    private User $customer;
    private User $honnavarManager;
    private User $murudeshwarManager;

    protected function setUp(): void
    {
        parent::setUp();

        $this->honnavarStore = Store::create([
            'name' => 'Honnavar Hub',
            'address_line' => 'Station Road',
            'city' => 'Honnavar',
            'state' => 'Karnataka',
            'pincode' => '581334',
            'latitude' => 14.2798,
            'longitude' => 74.4439,
            'phone' => '9876543210',
            'status' => StoreStatus::ACTIVE,
        ]);

        $this->murudeshwarStore = Store::create([
            'name' => 'Murudeshwar Hub',
            'address_line' => 'Temple Road',
            'city' => 'Murudeshwar',
            'state' => 'Karnataka',
            'pincode' => '581350',
            'latitude' => 14.0942,
            'longitude' => 74.4845,
            'phone' => '9876543211',
            'status' => StoreStatus::ACTIVE,
        ]);

        $category = BikeCategory::create([
            'name' => 'Scooter',
            'slug' => 'scooter',
            'base_daily_rate' => 500,
            'default_deposit_amount' => 0,
        ]);

        $this->bike = Bike::create([
            'home_store_id' => $this->honnavarStore->id,
            'current_store_id' => $this->honnavarStore->id,
            'category_id' => $category->id,
            'brand' => 'Suzuki',
            'model_name' => 'Access 125',
            'registration_number' => 'KA-47-E-0201',
            'odometer_reading' => 1200,
            'fuel_type' => 'petrol',
            'transmission' => 'automatic',
            'status' => BikeStatus::AVAILABLE,
        ]);
        \Tests\Support\VerifiedBikeDocuments::attach($this->bike);

        $this->customer = User::create([
            'name' => 'Vikram Kamath',
            'email' => 'vikram.kamath@example.com',
            'phone' => '9845099887',
            'password' => Hash::make('StrongPass#2026!'),
            'role' => UserRole::CUSTOMER,
            'status' => UserStatus::ACTIVE,
        ]);

        $this->honnavarManager = User::create([
            'name' => 'Honnavar Manager',
            'email' => 'honnavar.mgr@whizwheels.in',
            'phone' => '9000000002',
            'password' => Hash::make('AdminPass#2026!'),
            'role' => UserRole::STORE_MANAGER,
            'status' => UserStatus::ACTIVE,
        ]);
        $this->honnavarManager->stores()->attach($this->honnavarStore->id);

        $this->murudeshwarManager = User::create([
            'name' => 'Murudeshwar Manager',
            'email' => 'murudeshwar.mgr@whizwheels.in',
            'phone' => '9000000003',
            'password' => Hash::make('AdminPass#2026!'),
            'role' => UserRole::STORE_MANAGER,
            'status' => UserStatus::ACTIVE,
        ]);
        $this->murudeshwarManager->stores()->attach($this->murudeshwarStore->id);
    }

    private function makeAdvanceBooking(string $ref = 'BK-2026-BAL01'): Booking
    {
        $booking = Booking::create([
            'booking_reference' => $ref,
            'user_id' => $this->customer->id,
            'bike_id' => $this->bike->id,
            'pickup_store_id' => $this->honnavarStore->id,
            'return_store_id' => $this->honnavarStore->id,
            'start_date' => now()->toDateString(),
            'end_date' => now()->addDay()->toDateString(),
            'base_amount' => 600,
            'total_amount' => 600,
            'deposit_amount' => 0,
            'price_breakdown_json' => ['checkout_payment_option' => 'advance'],
            'idempotency_key' => (string) Str::uuid(),
            'status' => BookingStatus::CONFIRMED,
            'channel' => BookingChannel::ONLINE,
        ]);

        Payment::create([
            'booking_id' => $booking->id,
            'type' => PaymentType::ADVANCE,
            'amount' => 100,
            'method' => PaymentMethod::PHONEPE,
            'status' => PaymentStatus::SUCCESS,
            'gateway_reference' => 'OM-ADV-' . $ref,
        ]);

        return $booking;
    }

    public function test_initiating_phonepe_balance_qr_creates_pending_bal_payment_and_enforces_branch_scope(): void
    {
        $booking = $this->makeAdvanceBooking('BK-2026-BAL-INIT');

        // Cross-branch manager is forbidden
        $this->actingAs($this->murudeshwarManager, 'admin')
            ->postJson(route('staff.bookings.initiate-phonepe-balance', $booking->id))
            ->assertForbidden();

        $mock = Mockery::mock(PhonePeService::class);
        $mock->shouldReceive('createDeskBalancePayment')
            ->once()
            ->withArgs(function (Booking $b, float $amt, string $txnId) use ($booking): bool {
                return $b->id === $booking->id
                    && abs($amt - 500.0) < 0.01
                    && str_starts_with($txnId, "BAL-{$booking->id}-");
            })
            ->andReturn([
                'success' => true,
                'redirect_url' => 'https://mercury-uat.phonepe.com/transact/simulator?token=deskbal123',
            ]);
        $this->app->instance(PhonePeService::class, $mock);

        $res = $this->actingAs($this->honnavarManager, 'admin')
            ->postJson(route('staff.bookings.initiate-phonepe-balance', $booking->id));

        $res->assertOk()
            ->assertJson([
                'success' => true,
                'amount' => 500,
                'redirect_url' => 'https://mercury-uat.phonepe.com/transact/simulator?token=deskbal123',
            ]);

        $txnId = $res->json('transaction_id');
        $this->assertStringStartsWith("BAL-{$booking->id}-", (string) $txnId);
        $this->assertStringStartsWith('data:image/png;base64,', (string) $res->json('qr_data_uri'));

        $pendingPayment = Payment::where('booking_id', $booking->id)
            ->where('gateway_reference', $txnId)
            ->first();
        $this->assertNotNull($pendingPayment);
        $this->assertSame(PaymentStatus::PENDING, $pendingPayment->status);
        $this->assertSame(500.0, (float) $pendingPayment->amount);
    }

    public function test_phonepe_webhook_auto_settles_bal_transaction_without_manual_confirmation(): void
    {
        $booking = $this->makeAdvanceBooking('BK-2026-BAL-HOOK');
        $merchantTxnId = "BAL-{$booking->id}-1795880000";

        Payment::create([
            'booking_id' => $booking->id,
            'type' => PaymentType::ADVANCE,
            'amount' => 500,
            'method' => PaymentMethod::PHONEPE,
            'gateway_reference' => $merchantTxnId,
            'status' => PaymentStatus::PENDING,
            'collected_by' => $this->honnavarManager->id,
        ]);

        $booking->update([
            'price_breakdown_json' => [
                'checkout_payment_option' => 'advance',
                'balance_phonepe_transaction_id' => $merchantTxnId,
                'balance_phonepe_amount' => 500.00,
            ],
        ]);

        $payload = [
            'success' => true,
            'code' => 'PAYMENT_SUCCESS',
            'data' => [
                'merchantTransactionId' => $merchantTxnId,
                'transactionId' => 'OM-PP-UTR-998877',
                'amount' => 50000,
            ],
        ];
        $encoded = base64_encode((string) json_encode($payload));

        $mock = Mockery::mock(PhonePeService::class);
        $mock->shouldReceive('verifyWebhookSignature')->once()->andReturn(true);
        $mock->shouldReceive('decodeWebhookResponse')->once()->with($encoded)->andReturn($payload);
        $this->app->instance(PhonePeService::class, $mock);

        $this->postJson('/webhooks/phonepe', ['response' => $encoded])
            ->assertOk()
            ->assertJson(['success' => true]);

        $booking->refresh();
        $this->assertSame(0.0, BikeBookingPayments::remainder($booking));
        $this->assertSame('paid', $booking->price_breakdown_json['payment_status'] ?? null);

        $settled = Payment::where('booking_id', $booking->id)
            ->where('gateway_reference', 'OM-PP-UTR-998877')
            ->first();
        $this->assertNotNull($settled);
        $this->assertSame(PaymentStatus::SUCCESS, $settled->status);

        // Staff status poll reports auto_verified = true
        $this->actingAs($this->honnavarManager, 'admin')
            ->getJson(route('staff.bookings.payment-status', $booking->id))
            ->assertOk()
            ->assertJson([
                'success' => true,
                'paid_amount' => 600,
                'balance_due' => 0,
                'payment_status' => 'paid',
                'auto_verified' => true,
            ]);
    }

    public function test_cash_settlement_requires_explicit_staff_confirmation_and_logs_collected_by(): void
    {
        $booking = $this->makeAdvanceBooking('BK-2026-CASH-DESK');

        $this->actingAs($this->honnavarManager, 'admin')
            ->postJson(route('staff.bookings.confirm-cash-balance', $booking->id))
            ->assertOk()
            ->assertJson([
                'success' => true,
                'paid_amount' => 600,
                'balance_due' => 0,
                'payment_status' => 'paid',
            ]);

        $cashPayment = Payment::where('booking_id', $booking->id)
            ->where('method', PaymentMethod::CASH)
            ->first();
        $this->assertNotNull($cashPayment);
        $this->assertSame(500.0, (float) $cashPayment->amount);
        $this->assertSame($this->honnavarManager->id, $cashPayment->collected_by);

        // Handover completes after DL check
        $this->actingAs($this->honnavarManager, 'admin')
            ->post(route('staff.scan.handover', $booking->booking_reference), [
                'physical_dl_verified' => true,
            ])
            ->assertRedirect();

        $booking->refresh();
        $this->assertSame(BookingStatus::HANDED_OVER, $booking->status);
        $this->assertNotNull($booking->physical_dl_verified_at);
        $this->assertSame($this->honnavarManager->id, $booking->verified_by_user_id);
    }
}
