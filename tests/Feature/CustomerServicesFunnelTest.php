<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\StoreStatus;
use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\ServiceBooking;
use App\Models\ServiceItem;
use App\Models\ServicePaymentReceipt;
use App\Models\ServiceResource;
use App\Models\ServiceResourceAllocation;
use App\Models\Store;
use App\Models\User;
use App\Services\PhonePeService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\URL;
use Inertia\Testing\AssertableInertia as Assert;
use Mockery;
use Tests\TestCase;

class CustomerServicesFunnelTest extends TestCase
{
    use RefreshDatabase;

    private Store $honnavarStore;
    private Store $murudeshwarStore;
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
            'services' => ['two_wheelers', 'cabs', 'boating', 'scuba', 'homestays', 'tour_guides', 'packages'],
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
            'services' => ['two_wheelers', 'cabs', 'boating', 'scuba', 'homestays', 'tour_guides', 'packages'],
        ]);

        $this->customer = User::create([
            'name' => 'Suresh Bhat',
            'email' => 'suresh.bhat@example.com',
            'phone' => '9845011223',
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

    public function test_branch_service_landings_render_for_honnavar_and_murudeshwar(): void
    {
        foreach (['honnavar', 'murudeshwar'] as $branch) {
            foreach (['cabs', 'boating', 'scuba', 'homestays', 'guides', 'packages'] as $service) {
                $this->followingRedirects()->get("/{$branch}/services/{$service}")->assertOk();
            }
        }
    }

    public function test_service_quote_validation_qr_confirmation_and_staff_scan_settlement(): void
    {
        $cabItem = ServiceItem::create([
            'store_id' => $this->honnavarStore->id,
            'service_type' => 'taxi',
            'name' => 'Innova Crysta Coastal Drop',
            'price_base' => 2500,
            'price_unit' => 'per_trip',
            'status' => 'available',
        ]);
        $cabVehicle = ServiceResource::create([
            'service_item_id' => $cabItem->id,
            'store_id' => $this->honnavarStore->id,
            'resource_type' => 'cab_vehicle',
            'code' => 'CAB-HON-01',
            'name' => 'Innova Crysta 01',
            'capacity_units' => 3,
            'status' => 'available',
        ]);

        $homestayItem = ServiceItem::create([
            'store_id' => $this->murudeshwarStore->id,
            'service_type' => 'homestay',
            'name' => 'Sea Breeze Coastal Villa',
            'price_base' => 3200,
            'price_unit' => 'per_night',
            'status' => 'available',
        ]);
        $stayRoom = ServiceResource::create([
            'service_item_id' => $homestayItem->id,
            'store_id' => $this->murudeshwarStore->id,
            'resource_type' => 'stay_room',
            'code' => 'HS-MUR-01',
            'name' => 'Villa Suite 01',
            'capacity_units' => 2,
            'status' => 'available',
        ]);

        // 1. Live quote for Honnavar Cab
        $quoteRes = $this->actingAs($this->customer, 'web')
            ->postJson('/services/quote', [
                'service_type' => 'taxi',
                'service_item_id' => $cabItem->id,
                'start_datetime' => now()->addDay()->toDateString() . ' 09:00:00',
                'end_datetime' => now()->addDay()->toDateString() . ' 18:00:00',
                'quantity' => 1,
            ]);

        $quoteRes->assertOk()->assertJsonPath('success', true);
        $this->assertNotEmpty($quoteRes->json('quote_id'));

        // 2. 3-field checkout validation rejects invalid phone without requiring billing address
        $this->actingAs($this->customer, 'web')
            ->postJson('/services/book', [
                'service_type' => 'taxi',
                'service_item_id' => $cabItem->id,
                'quote_id' => $quoteRes->json('quote_id'),
                'customer_name' => 'Suresh Bhat',
                'customer_phone' => '12345',
                'start_datetime' => now()->addDay()->toDateString() . ' 09:00:00',
                'quantity' => 1,
                'pickup_location' => 'Honnavar Hub',
                'payment_method' => 'pay_on_arrival',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['customer_phone']);

        // 3. Confirmed Honnavar Cab booking renders Express QR Pass
        $cabBooking = ServiceBooking::create([
            'store_id' => $this->honnavarStore->id,
            'service_type' => 'taxi',
            'service_item_id' => $cabItem->id,
            'user_id' => $this->customer->id,
            'booking_number' => 'GKW-CB-TEST01',
            'customer_name' => 'Suresh Bhat',
            'customer_phone' => '9845011223',
            'customer_email' => 'suresh.bhat@example.com',
            'start_datetime' => now()->addDay()->setTime(9, 0),
            'end_datetime' => now()->addDay()->setTime(18, 0),
            'pickup_location' => 'Honnavar Railway Station',
            'drop_location' => 'Gokarna Main Beach',
            'quantity' => 1,
            'base_amount' => 2500,
            'total_amount' => 2500,
            'advance_paid' => 0,
            'balance_due' => 2500,
            'payment_status' => 'pending',
            'payment_method' => 'pay_on_arrival',
            'status' => 'confirmed',
        ]);
        ServiceResourceAllocation::create([
            'service_booking_id' => $cabBooking->id,
            'service_resource_id' => $cabVehicle->id,
            'starts_at' => $cabBooking->start_datetime,
            'ends_at' => $cabBooking->end_datetime,
            'quantity' => 1,
            'status' => 'reserved',
        ]);

        $this->actingAs($this->customer, 'web')
            ->get(route('services.booking.confirmation', $cabBooking->booking_number))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('ServiceBookingConfirmation')
                ->where('booking.booking_number', $cabBooking->booking_number)
                ->has('qrDataUri')
            );

        // 4. Signed staff scan URL enforces Honnavar branch scoping
        $signedScanUrl = URL::signedRoute('staff.scan', ['booking_reference' => $cabBooking->booking_number]);
        $this->actingAs($this->murudeshwarManager, 'admin')->get($signedScanUrl)->assertForbidden();

        $this->actingAs($this->honnavarManager, 'admin')
            ->get($signedScanUrl)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Staff/ScanBooking')
                ->where('booking.booking_reference', $cabBooking->booking_number)
                ->where('booking.is_service_booking', true)
            );

        // 5. Initiate PhonePe balance QR for service booking
        $mock = Mockery::mock(PhonePeService::class);
        $mock->shouldReceive('createServicePayment')
            ->once()
            ->andReturn([
                'success' => true,
                'transaction_id' => 'TXN_SRV_' . $cabBooking->id . '_TEST1234',
                'redirect_url' => 'https://mercury-uat.phonepe.com/transact/simulator?token=srv123',
            ]);
        $this->app->instance(PhonePeService::class, $mock);

        $this->actingAs($this->honnavarManager, 'admin')
            ->postJson(route('staff.bookings.initiate-phonepe-balance', $cabBooking->booking_number))
            ->assertOk()
            ->assertJson(['success' => true, 'amount' => 2500]);

        // 6. Murudeshwar Homestay cash settlement + check-in + completion
        $hsBooking = ServiceBooking::create([
            'store_id' => $this->murudeshwarStore->id,
            'service_type' => 'homestay',
            'service_item_id' => $homestayItem->id,
            'user_id' => $this->customer->id,
            'booking_number' => 'GKW-HS-TEST01',
            'customer_name' => 'Suresh Bhat',
            'customer_phone' => '9845011223',
            'start_datetime' => now()->addDays(2)->setTime(12, 0),
            'end_datetime' => now()->addDays(3)->setTime(11, 0),
            'pickup_location' => 'Murudeshwar Hub',
            'quantity' => 1,
            'base_amount' => 3200,
            'total_amount' => 3200,
            'advance_paid' => 0,
            'balance_due' => 3200,
            'payment_status' => 'pending',
            'payment_method' => 'pay_on_arrival',
            'status' => 'confirmed',
        ]);
        ServiceResourceAllocation::create([
            'service_booking_id' => $hsBooking->id,
            'service_resource_id' => $stayRoom->id,
            'starts_at' => $hsBooking->start_datetime,
            'ends_at' => $hsBooking->end_datetime,
            'quantity' => 1,
            'status' => 'reserved',
        ]);

        $this->actingAs($this->murudeshwarManager, 'admin')
            ->postJson(route('staff.bookings.confirm-cash-balance', $hsBooking->booking_number))
            ->assertOk()
            ->assertJson(['balance_due' => 0, 'payment_status' => 'paid']);

        $this->assertNotNull(ServicePaymentReceipt::where('service_booking_id', $hsBooking->id)->where('provider', 'cash')->first());

        $this->actingAs($this->murudeshwarManager, 'admin')
            ->post(route('staff.scan.handover', $hsBooking->booking_number), ['physical_dl_verified' => true])
            ->assertRedirect();
        $this->assertSame('in_progress', $hsBooking->fresh()->status);

        $this->actingAs($this->murudeshwarManager, 'admin')
            ->post(route('staff.scan.return', $hsBooking->booking_number))
            ->assertRedirect();
        $this->assertSame('completed', $hsBooking->fresh()->status);
    }
}
