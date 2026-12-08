<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\BikeStatus;
use App\Enums\StoreStatus;
use App\Models\Bike;
use App\Models\BikeCategory;
use App\Models\BikeModel;
use App\Models\BranchBikeModelPrice;
use App\Models\ServiceItem;
use App\Models\Store;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CustomerFrontendDynamicDataTest extends TestCase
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
            'status' => StoreStatus::ACTIVE,
            'services' => ['two_wheelers', 'scuba'],
        ]);

        $category = BikeCategory::create([
            'name' => 'Scooter',
            'slug' => 'scooter',
            'base_hourly_rate' => 60,
            'base_daily_rate' => 500,
            'default_deposit_amount' => 0,
        ]);

        $model = BikeModel::create([
            'brand' => 'Honda',
            'name' => 'Activa 6G',
            'category_id' => $category->id,
            'fuel_type' => 'petrol',
            'transmission' => 'automatic',
            'is_active' => true,
        ]);

        BranchBikeModelPrice::create([
            'store_id' => $this->honnavarStore->id,
            'bike_model_id' => $model->id,
            'weekday_rate' => 500,
            'weekend_rate' => 600,
            'peak_rate' => 700,
            'hourly_rate' => 60,
            'excess_hourly_rate' => 70,
            'deposit_amount' => 0,
        ]);

        BranchBikeModelPrice::create([
            'store_id' => $this->murudeshwarStore->id,
            'bike_model_id' => $model->id,
            'weekday_rate' => 550,
            'weekend_rate' => 650,
            'peak_rate' => 750,
            'hourly_rate' => 65,
            'excess_hourly_rate' => 75,
            'deposit_amount' => 0,
        ]);

        Bike::create([
            'home_store_id' => $this->honnavarStore->id,
            'current_store_id' => $this->honnavarStore->id,
            'category_id' => $category->id,
            'bike_model_id' => $model->id,
            'registration_number' => 'KA-47-AA-1111',
            'brand' => 'Honda',
            'model_name' => 'Activa 6G',
            'fuel_type' => 'petrol',
            'transmission' => 'automatic',
            'status' => BikeStatus::AVAILABLE,
            'hourly_rate' => 60,
            'daily_rate' => 500,
        ]);

        Bike::create([
            'home_store_id' => $this->honnavarStore->id,
            'current_store_id' => $this->honnavarStore->id,
            'category_id' => $category->id,
            'bike_model_id' => $model->id,
            'registration_number' => 'KA-47-AA-2222',
            'brand' => 'Honda',
            'model_name' => 'Activa 6G',
            'fuel_type' => 'petrol',
            'transmission' => 'automatic',
            'status' => BikeStatus::AVAILABLE,
            'hourly_rate' => 60,
            'daily_rate' => 500,
        ]);

        ServiceItem::create([
            'store_id' => $this->honnavarStore->id,
            'service_type' => 'boating',
            'name' => 'Sharavathi Mangrove Boat Cruise',
            'category' => 'Boating',
            'price_base' => 1200,
            'price_unit' => 'per trip',
            'status' => 'active',
            'sort_order' => 1,
        ]);

        ServiceItem::create([
            'store_id' => $this->murudeshwarStore->id,
            'service_type' => 'scuba',
            'name' => 'Netrani Island PADI Scuba',
            'category' => 'Scuba',
            'price_base' => 3800,
            'price_unit' => 'per person',
            'status' => 'active',
            'sort_order' => 1,
        ]);
    }

    public function test_home_page_scopes_branch_services_fleet_and_tariffs_to_honnavar_by_default(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Welcome')
                ->where('activeBranch.slug', 'honnavar')
                ->has('public_branches', 2)
                ->where('public_branches.0.slug', 'honnavar')
                ->has('public_branches.0.enabled_services', 3)
                ->where('public_branches.1.slug', 'murudeshwar')
                ->has('public_branches.1.enabled_services', 2)
                ->has('branches', 2)
                ->has('branchServices', 3)
                ->where('branchServices.0.slug', 'bikes')
                ->where('branchServices.0.min_price', 500)
                ->where('branchServices.1.slug', 'cabs')
                ->where('branchServices.2.slug', 'boating')
                ->where('branchServices.2.min_price', 1200)
                ->has('featuredBikes', 0)
                ->has('featuredOtherServices', 0)
            );
    }

    public function test_home_page_switches_branch_services_fleet_and_tariffs_for_murudeshwar(): void
    {
        $this->get('/?branch=murudeshwar')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Welcome')
                ->where('activeBranch.slug', 'murudeshwar')
                ->has('branchServices', 2)
                ->where('branchServices.0.slug', 'bikes')
                ->where('branchServices.0.min_price', 550)
                ->where('branchServices.1.slug', 'scuba')
                ->where('branchServices.1.min_price', 3800)
                ->has('featuredBikes', 0)
                ->has('featuredOtherServices', 0)
            )
            ->assertSessionHas('selected_branch_slug', 'murudeshwar');

        // Subsequent visit without ?branch= preserves selected_branch_slug from session
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('activeBranch.slug', 'murudeshwar')
                ->where('activeBranch.name', 'Murudeshwar Hub')
            );

        // Switching back to honnavar updates session and props
        $this->get('/?branch=honnavar')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('activeBranch.slug', 'honnavar')
                ->where('activeBranch.name', 'Honnavar Hub')
            )
            ->assertSessionHas('selected_branch_slug', 'honnavar');
    }

    public function test_home_page_dynamically_supports_third_branch_gokarna_with_zero_bleed(): void
    {
        $gokarnaStore = Store::create([
            'name' => 'Gokarna Hub',
            'code' => 'GOK-01',
            'slug' => 'gokarna',
            'address_line' => 'Kudle Beach Rd, Gokarna',
            'city' => 'Gokarna',
            'state' => 'Karnataka',
            'pincode' => '581326',
            'latitude' => 14.5479,
            'longitude' => 74.3188,
            'phone' => '8660989599',
            'whatsapp' => '918660989599',
            'status' => StoreStatus::ACTIVE,
            'services' => ['two_wheelers', 'homestay'],
        ]);

        $cruiserCategory = BikeCategory::create([
            'name' => 'Cruiser',
            'slug' => 'cruiser',
            'base_hourly_rate' => 120,
            'base_daily_rate' => 1100,
            'default_deposit_amount' => 0,
        ]);

        $classic = BikeModel::create([
            'brand' => 'Royal Enfield',
            'name' => 'Classic 350',
            'category_id' => $cruiserCategory->id,
            'fuel_type' => 'petrol',
            'transmission' => 'manual',
            'is_active' => true,
        ]);

        BranchBikeModelPrice::create([
            'store_id' => $gokarnaStore->id,
            'bike_model_id' => $classic->id,
            'weekday_rate' => 1100,
            'weekend_rate' => 1300,
            'peak_rate' => 1500,
            'hourly_rate' => 120,
            'excess_hourly_rate' => 140,
            'deposit_amount' => 0,
        ]);

        Bike::create([
            'home_store_id' => $gokarnaStore->id,
            'current_store_id' => $gokarnaStore->id,
            'category_id' => $cruiserCategory->id,
            'bike_model_id' => $classic->id,
            'registration_number' => 'KA-47-GK-3333',
            'brand' => 'Royal Enfield',
            'model_name' => 'Classic 350',
            'fuel_type' => 'petrol',
            'transmission' => 'manual',
            'status' => BikeStatus::AVAILABLE,
            'hourly_rate' => 120,
            'daily_rate' => 1100,
        ]);

        ServiceItem::create([
            'store_id' => $gokarnaStore->id,
            'service_type' => 'homestay',
            'name' => 'Kudle Beach Villa',
            'category' => 'Homestay',
            'price_base' => 2800,
            'price_unit' => 'per night',
            'status' => 'active',
            'sort_order' => 1,
        ]);

        $this->get('/?branch=gokarna')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Welcome')
                ->where('activeBranch.slug', 'gokarna')
                ->where('activeBranch.name', 'Gokarna Hub')
                ->has('branches', 3)
                ->has('branchServices', 2)
                ->where('branchServices.0.slug', 'bikes')
                ->where('branchServices.0.min_price', 1100)
                ->where('branchServices.1.slug', 'homestays')
                ->where('branchServices.1.min_price', 2800)
                ->has('featuredBikes', 0)
                ->has('featuredOtherServices', 0)
            );

        // Navigating to dedicated service landing page renders live fleet & preserves search filters
        $this->get('/gokarna/services/bikes?start_date=2026-12-05&end_date=2026-12-07&pickup_time=10:00&return_time=09:00')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Services/BranchServiceLanding')
                ->where('branch.slug', 'gokarna')
                ->where('service.slug', 'bikes')
                ->where('filters.start_date', '2026-12-05')
                ->where('filters.end_date', '2026-12-07')
                ->where('filters.pickup_time', '10:00')
                ->where('filters.return_time', '09:00')
                ->has('inventory', 1)
                ->where('inventory.0.name', 'Classic 350')
                ->where('inventory.0.weekday_rate', 1100)
                ->where('inventory.0.available_now', 1)
            );

        // Brand-new 4th branch with no bikes or service items returns empty arrays cleanly
        Store::create([
            'name' => 'Karwar Hub',
            'code' => 'KAR-01',
            'slug' => 'karwar',
            'address_line' => 'Beach Rd, Karwar',
            'city' => 'Karwar',
            'state' => 'Karnataka',
            'pincode' => '581301',
            'latitude' => 14.8136,
            'longitude' => 74.1297,
            'phone' => '8660989500',
            'whatsapp' => '918660989500',
            'status' => StoreStatus::ACTIVE,
            'services' => ['two_wheelers'],
        ]);

        $this->get('/?branch=karwar')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Welcome')
                ->where('activeBranch.slug', 'karwar')
                ->has('branches', 4)
                ->has('featuredBikes', 0)
                ->has('featuredOtherServices', 0)
            );
    }

    public function test_services_directory_returns_live_db_branches_and_branch_scoped_services(): void
    {
        $this->get('/services')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Services')
                ->where('initialBranchSlug', 'all')
                ->has('branches', 2)
                ->where('branches.0.slug', 'honnavar')
                ->where('branches.1.slug', 'murudeshwar')
                ->has('services', 4)
                ->where('services.0.slug', 'bikes')
                ->where('services.0.min_price', 500)
                ->has('services.0.enabled_branches', 2)
            );

        $this->get('/services?branch=murudeshwar')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Services')
                ->where('initialBranchSlug', 'murudeshwar')
                ->has('branches', 2)
            );
    }

    public function test_inertia_shared_props_reflect_live_database_whatsapp_numbers_for_floating_widget(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('public_branches.0.slug', 'honnavar')
                ->where('public_branches.0.whatsapp_number', '918660989586')
                ->where('public_branches.1.slug', 'murudeshwar')
                ->where('public_branches.1.whatsapp_number', '918660989587')
            );

        // Updating Honnavar store in DB must invalidate cache and update shared props immediately
        $this->honnavarStore->update([
            'phone' => '8660989599',
            'whatsapp' => '8660989599',
        ]);

        $this->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('public_branches.0.whatsapp_number', '918660989599')
            );
    }
}
