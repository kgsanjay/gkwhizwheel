<?php

declare(strict_types=1);

use App\Enums\BookingStatus;
use App\Enums\StoreStatus;
use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\BikeModel;
use App\Models\Booking;
use App\Models\StaffPushSubscription;
use App\Models\Store;
use App\Models\User;
use App\Services\StaffWebPushService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;

uses(RefreshDatabase::class);

function makePushTestStore(string $name, string $code): Store
{
    return Store::create([
        'name' => $name,
        'code' => $code,
        'address_line' => 'Main Road',
        'city' => $name,
        'state' => 'Karnataka',
        'pincode' => '581334',
        'latitude' => 14.2810,
        'longitude' => 74.4530,
        'phone' => '+918660989586',
        'status' => StoreStatus::ACTIVE,
    ]);
}

test('staff member can subscribe, test, and unsubscribe push endpoint while customers are forbidden', function (): void {
    $store = makePushTestStore('Honnavar Hub', 'HON-P1');
    $staff = User::factory()->create([
        'role' => UserRole::STAFF,
        'status' => UserStatus::ACTIVE,
    ]);
    $staff->stores()->attach($store->id);

    $customer = User::factory()->create([
        'role' => UserRole::CUSTOMER,
        'status' => UserStatus::ACTIVE,
    ]);

    $payload = [
        'endpoint' => 'https://fcm.googleapis.com/fcm/send/test-endpoint-123',
        'keys' => [
            'p256dh' => 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7Dk=',
            'auth' => 'tBHItJI5svbpez7KI4CCXg==',
        ],
    ];

    $this->actingAs($customer, 'web')
        ->postJson('/admin/push/subscribe', $payload)
        ->assertStatus(403);

    $this->actingAs($staff, 'admin')
        ->postJson('/admin/push/subscribe', $payload)
        ->assertOk()
        ->assertJson(['ok' => true]);

    $sub = StaffPushSubscription::where('user_id', $staff->id)->first();
    expect($sub)->not->toBeNull()
        ->and($sub->branch_id)->toBe($store->id)
        ->and($sub->endpoint_hash)->toBe(hash('sha256', $payload['endpoint']));

    $mockPush = Mockery::mock(StaffWebPushService::class);
    $mockPush->shouldReceive('sendToUser')
        ->once()
        ->withArgs(fn (User $u) => $u->id === $staff->id)
        ->andReturn(1);
    app()->instance(StaffWebPushService::class, $mockPush);

    $this->actingAs($staff, 'admin')
        ->postJson('/admin/push/test')
        ->assertOk()
        ->assertJson(['ok' => true, 'sent' => 1]);

    $this->actingAs($staff, 'admin')
        ->deleteJson('/admin/push/unsubscribe', ['endpoint' => $payload['endpoint']])
        ->assertOk()
        ->assertJson(['ok' => true]);

    expect(StaffPushSubscription::where('user_id', $staff->id)->count())->toBe(0);
});

test('branch scoping sends push only to target branch staff and super admins', function (): void {
    $honnavar = makePushTestStore('Honnavar Hub', 'HON-P2');
    $murudeshwar = makePushTestStore('Murudeshwar Hub', 'MUR-P2');

    $honnavarStaff = User::factory()->create(['role' => UserRole::STAFF, 'status' => UserStatus::ACTIVE]);
    $honnavarStaff->stores()->attach($honnavar->id);

    $murudeshwarStaff = User::factory()->create(['role' => UserRole::STAFF, 'status' => UserStatus::ACTIVE]);
    $murudeshwarStaff->stores()->attach($murudeshwar->id);

    $superAdmin = User::factory()->create(['role' => UserRole::SUPER_ADMIN, 'status' => UserStatus::ACTIVE]);

    foreach ([[$honnavarStaff, $honnavar->id, 'h1'], [$murudeshwarStaff, $murudeshwar->id, 'm1'], [$superAdmin, null, 'sa1']] as [$u, $bId, $tag]) {
        StaffPushSubscription::create([
            'user_id' => $u->id,
            'branch_id' => $bId,
            'endpoint' => "https://push.example.com/{$tag}",
            'endpoint_hash' => hash('sha256', "https://push.example.com/{$tag}"),
            'public_key' => 'key',
            'auth_token' => 'auth',
        ]);
    }

    $capturedUserIds = [];
    $service = new class($capturedUserIds) extends StaffWebPushService {
        public function __construct(private array &$captured) {}

        public function dispatch(\Illuminate\Support\Collection $subscriptions, array $payload): int
        {
            $this->captured = $subscriptions->pluck('user_id')->all();
            return count($this->captured);
        }
    };

    $count = $service->sendToBranchStaff($honnavar->id, ['title' => 'Test', 'body' => 'Body']);

    expect($count)->toBe(2)
        ->and($capturedUserIds)->toContain($honnavarStaff->id, $superAdmin->id)
        ->and($capturedUserIds)->not->toContain($murudeshwarStaff->id);
});

test('overdue rental command dispatches push once for rentals 30+ mins past return time', function (): void {
    $store = makePushTestStore('Honnavar Hub', 'HON-P3');
    $customer = User::factory()->create(['role' => UserRole::CUSTOMER, 'status' => UserStatus::ACTIVE]);
    $category = \App\Models\BikeCategory::create([
        'name' => 'Scooter',
        'base_daily_rate' => 500,
        'default_deposit_amount' => 0,
    ]);
    $model = BikeModel::create([
        'category_id' => $category->id,
        'name' => 'Honda Activa 6G',
        'brand' => 'Honda',
        'fuel_type' => \App\Enums\FuelType::PETROL,
        'transmission' => \App\Enums\Transmission::AUTOMATIC,
        'daily_rate' => 500,
    ]);

    $bike = \App\Models\Bike::create([
        'category_id' => $category->id,
        'bike_model_id' => $model->id,
        'brand' => 'Honda',
        'model_name' => 'Activa 6G',
        'registration_number' => 'KA-47-PUSH-01',
        'home_store_id' => $store->id,
        'current_store_id' => $store->id,
        'fuel_type' => \App\Enums\FuelType::PETROL,
        'transmission' => \App\Enums\Transmission::AUTOMATIC,
        'status' => \App\Enums\BikeStatus::AVAILABLE,
        'odometer_reading' => 500,
    ]);

    $overdueStart = now()->subDays(2);
    $overdueEnd = now()->subMinutes(45);

    $booking = Booking::create([
        'booking_reference' => 'WW-OVR-1001',
        'idempotency_key' => 'push-test-idem-1',
        'bike_id' => $bike->id,
        'bike_model_id' => $model->id,
        'user_id' => $customer->id,
        'pickup_store_id' => $store->id,
        'return_store_id' => $store->id,
        'channel' => \App\Enums\BookingChannel::ONLINE,
        'status' => BookingStatus::HANDED_OVER,
        'start_date' => $overdueStart->toDateString(),
        'end_date' => $overdueEnd->toDateString(),
        'base_amount' => 1000,
        'deposit_amount' => 0,
        'total_amount' => 1000,
        'price_breakdown_json' => [
            'pickup_time' => '09:00',
            'return_time' => $overdueEnd->format('H:i'),
        ],
    ]);

    $mockPush = Mockery::mock(StaffWebPushService::class);
    $mockPush->shouldReceive('notifyOverdueRental')
        ->once()
        ->withArgs(fn (Booking $b, int $mins) => $b->id === $booking->id && $mins >= 30)
        ->andReturn(1);
    app()->instance(StaffWebPushService::class, $mockPush);

    Artisan::call('bookings:notify-overdue-push');
    // Second run within 6 hours is deduplicated
    Artisan::call('bookings:notify-overdue-push');
});
