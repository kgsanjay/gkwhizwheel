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
use App\Models\SiteSetting;
use App\Models\Store;
use App\Models\User;
use App\Services\BikeBookingPayments;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class StaffQrHandoverTest extends TestCase
{
    use RefreshDatabase;

    private Store $honnavarStore;
    private Store $murudeshwarStore;
    private Bike $honnavarBike;
    private User $customer;
    private User $superAdmin;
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

        $this->honnavarBike = Bike::create([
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
        \Tests\Support\VerifiedBikeDocuments::attach($this->honnavarBike);

        $this->customer = User::create([
            'name' => 'Rohan Pai',
            'email' => 'rohan.pai@example.com',
            'phone' => '9845012345',
            'password' => Hash::make('StrongPass#2026!'),
            'role' => UserRole::CUSTOMER,
            'status' => UserStatus::ACTIVE,
        ]);

        $this->superAdmin = User::create([
            'name' => 'Super Admin',
            'email' => 'super@whizwheels.in',
            'phone' => '9000000001',
            'password' => Hash::make('AdminPass#2026!'),
            'role' => UserRole::SUPER_ADMIN,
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

        SiteSetting::updateOrCreate(['key' => 'upi_id'], ['value' => 'gkwhizwheel@icici', 'group' => 'payments']);
    }

    private function makeAdvanceBooking(string $reference = 'BK-2026-QR001'): Booking
    {
        $booking = Booking::create([
            'booking_reference' => $reference,
            'user_id' => $this->customer->id,
            'bike_id' => $this->honnavarBike->id,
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
            'gateway_reference' => 'OM-ADV-' . $reference,
        ]);

        return $booking;
    }

    public function test_signed_qr_scan_enforces_auth_signature_and_branch_scoping(): void
    {
        $booking = $this->makeAdvanceBooking('BK-2026-SCOPE1');
        $signedUrl = URL::signedRoute('staff.scan', ['booking_reference' => $booking->booking_reference]);

        // Unauthenticated redirects to admin login; customer is forbidden
        $this->get($signedUrl)->assertRedirect(route('admin.login'));
        $this->actingAs($this->customer, 'web')->get($signedUrl)->assertForbidden();

        // Tampered signature is rejected even for super admin
        $tamperedUrl = $signedUrl . 'tamper';
        $this->actingAs($this->superAdmin, 'admin')->get($tamperedUrl)->assertForbidden();

        // Cross-branch manager (Murudeshwar) is forbidden from Honnavar booking
        $this->actingAs($this->murudeshwarManager, 'admin')->get($signedUrl)->assertForbidden();

        // Honnavar manager can access and sees dynamic UPI QR for ₹500 balance
        $this->actingAs($this->honnavarManager, 'admin')
            ->get($signedUrl)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Staff/ScanBooking')
                ->where('booking.booking_reference', 'BK-2026-SCOPE1')
                ->where('booking.balance_due', 500)
                ->where('upiId', 'gkwhizwheel@icici')
                ->where('upiPayload', 'upi://pay?pa=gkwhizwheel%40icici&pn=G.K.%20WhizWheel&am=500.00&tn=BK-2026-SCOPE1&cu=INR')
            );
    }

    public function test_handover_requires_physical_dl_verification_and_supports_cash_settlement_and_return(): void
    {
        $booking = $this->makeAdvanceBooking('BK-2026-CASH1');

        // Without physical_dl_verified, rejected with 422
        $this->actingAs($this->honnavarManager, 'admin')
            ->post(route('staff.scan.handover', $booking->booking_reference), [
                'physical_dl_verified' => false,
                'payment_method' => 'cash',
            ])
            ->assertSessionHasErrors('physical_dl_verified');

        // With DL checked + Cash settlement
        $this->actingAs($this->honnavarManager, 'admin')
            ->post(route('staff.scan.handover', $booking->booking_reference), [
                'physical_dl_verified' => true,
                'payment_method' => 'cash',
                'notes' => '2 helmets issued',
            ])
            ->assertRedirect();

        $booking->refresh();
        expect($booking->status)->toBe(BookingStatus::HANDED_OVER);
        expect($booking->physical_dl_verified_at)->not->toBeNull();
        expect($booking->verified_by_user_id)->toBe($this->honnavarManager->id);
        expect(BikeBookingPayments::remainder($booking))->toBe(0.0);

        $cashPayment = Payment::where('booking_id', $booking->id)->where('method', PaymentMethod::CASH)->first();
        expect($cashPayment)->not->toBeNull();
        expect((float) $cashPayment->amount)->toBe(500.0);
        expect($cashPayment->collected_by)->toBe($this->honnavarManager->id);

        // 1-tap Complete Return frees the bike
        $this->actingAs($this->honnavarManager, 'admin')
            ->post(route('staff.scan.return', $booking->booking_reference), [
                'odometer_reading' => 1265,
                'notes' => 'Clean return',
            ])
            ->assertRedirect();

        expect($booking->fresh()->status)->toBe(BookingStatus::RETURNED);
        expect($this->honnavarBike->fresh()->status)->toBe(BikeStatus::AVAILABLE);
    }

    public function test_handover_supports_upi_and_other_settlement_methods(): void
    {
        $upiBooking = $this->makeAdvanceBooking('BK-2026-UPI1');

        $this->actingAs($this->superAdmin, 'admin')
            ->post(route('staff.scan.handover', $upiBooking->booking_reference), [
                'physical_dl_verified' => true,
                'payment_method' => 'upi',
                'payment_reference' => 'UTR4321987654',
            ])
            ->assertRedirect();

        $upiPayment = Payment::where('booking_id', $upiBooking->id)
            ->where('gateway_reference', 'UTR4321987654')
            ->first();
        expect($upiPayment)->not->toBeNull();
        expect($upiPayment->method)->toBe(PaymentMethod::PHONEPE);
        expect((float) $upiPayment->amount)->toBe(500.0);
        expect($upiBooking->fresh()->status)->toBe(BookingStatus::HANDED_OVER);

        // Complete return on first trip so bike is available for the next trip
        $this->actingAs($this->superAdmin, 'admin')
            ->post(route('staff.scan.return', $upiBooking->booking_reference), ['odometer_reading' => 1220])
            ->assertRedirect();

        $otherBooking = $this->makeAdvanceBooking('BK-2026-OTH1');

        $this->actingAs($this->superAdmin, 'admin')
            ->post(route('staff.scan.handover', $otherBooking->booking_reference), [
                'physical_dl_verified' => true,
                'payment_method' => 'other',
                'payment_reference' => 'POS-CARD-9911',
            ])
            ->assertRedirect();

        $otherPayment = Payment::where('booking_id', $otherBooking->id)
            ->where('gateway_reference', 'POS-CARD-9911')
            ->first();
        expect($otherPayment)->not->toBeNull();
        expect($otherPayment->method)->toBe(PaymentMethod::CARD_POS);
        expect((float) $otherPayment->amount)->toBe(500.0);
        expect($otherBooking->fresh()->status)->toBe(BookingStatus::HANDED_OVER);
    }
}
