<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\StoreStatus;
use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\Store;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DynamicBranchServiceBarTest extends TestCase
{
    use RefreshDatabase;

    protected Store $honnavarStore;
    protected Store $murudeshwarStore;

    protected function setUp(): void
    {
        parent::setUp();

        $this->honnavarStore = Store::create([
            'name' => 'Honnavar Hub',
            'code' => 'HON-01',
            'slug' => 'honnavar',
            'address_line' => 'Palya Main Road, Honnavar',
            'city' => 'Honnavar',
            'state' => 'Karnataka',
            'pincode' => '581334',
            'latitude' => 14.2810,
            'longitude' => 74.4530,
            'phone' => '8660989586',
            'whatsapp' => '918660989586',
            'email' => 'honnavar@whizwheel.in',
            'operating_hours_label' => '7:30 AM - 9:30 PM',
            'status' => StoreStatus::ACTIVE,
            'services' => ['two_wheelers', 'taxi', 'boating'],
        ]);

        $this->murudeshwarStore = Store::create([
            'name' => 'Murudeshwar Hub',
            'code' => 'MUR-01',
            'slug' => 'murudeshwar',
            'address_line' => 'Temple Road, Murudeshwar',
            'city' => 'Murudeshwar',
            'state' => 'Karnataka',
            'pincode' => '581350',
            'latitude' => 14.0940,
            'longitude' => 74.4899,
            'phone' => '8660989587',
            'whatsapp' => '918660989587',
            'email' => 'murudeshwar@whizwheel.in',
            'operating_hours_label' => '8:00 AM - 9:00 PM',
            'status' => StoreStatus::ACTIVE,
            'services' => ['two_wheelers', 'taxi', 'scuba'],
        ]);
    }

    public function test_honnavar_shares_only_enabled_services_and_excludes_disabled_ones(): void
    {
        $this->get('/honnavar/services/cabs')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('activeBranch.slug', 'honnavar')
                ->where('activeBranch.name', 'Honnavar Hub')
                ->where('activeBranch.phone', '8660989586')
                ->where('activeBranch.whatsapp_number', '918660989586')
                ->has('activeBranch.enabled_services', 3)
                ->where('activeBranch.enabled_services.0.slug', 'bikes')
                ->where('activeBranch.enabled_services.0.url', '/honnavar/services/bikes')
                ->where('activeBranch.enabled_services.1.slug', 'cabs')
                ->where('activeBranch.enabled_services.1.url', '/honnavar/services/cabs')
                ->where('activeBranch.enabled_services.2.slug', 'boating')
                ->where('activeBranch.enabled_services.2.url', '/honnavar/services/boating')
            );
    }

    public function test_switching_to_murudeshwar_shares_only_murudeshwar_enabled_services(): void
    {
        $this->get('/murudeshwar/services/scuba')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('activeBranch.slug', 'murudeshwar')
                ->where('activeBranch.name', 'Murudeshwar Hub')
                ->where('activeBranch.phone', '8660989587')
                ->where('activeBranch.whatsapp_number', '918660989587')
                ->has('activeBranch.enabled_services', 3)
                ->where('activeBranch.enabled_services.0.slug', 'bikes')
                ->where('activeBranch.enabled_services.1.slug', 'cabs')
                ->where('activeBranch.enabled_services.2.slug', 'scuba')
                ->where('activeBranch.enabled_services.2.url', '/murudeshwar/services/scuba')
            );

        // Query parameter ?branch=murudeshwar also switches activeBranch on non-branch routes
        $this->get('/?branch=murudeshwar')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('activeBranch.slug', 'murudeshwar')
                ->has('activeBranch.enabled_services', 3)
                ->where('activeBranch.enabled_services.2.slug', 'scuba')
            );
    }

    public function test_superadmin_toggle_updates_active_branch_enabled_services_immediately(): void
    {
        $superAdmin = User::factory()->create([
            'role' => UserRole::SUPER_ADMIN,
            'status' => UserStatus::ACTIVE,
        ]);

        // Toggle boating OFF and guide ON for Honnavar
        $this->actingAs($superAdmin, 'admin')
            ->post("/admin/stores/{$this->honnavarStore->id}/services", [
                'services' => ['two_wheelers', 'taxi', 'guide'],
            ])
            ->assertRedirect();

        $this->get('/honnavar/services/bikes')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('activeBranch.slug', 'honnavar')
                ->has('activeBranch.enabled_services', 3)
                ->where('activeBranch.enabled_services.0.slug', 'bikes')
                ->where('activeBranch.enabled_services.1.slug', 'cabs')
                ->where('activeBranch.enabled_services.2.slug', 'guide')
            );
    }
}
