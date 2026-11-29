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
                ->has('branches', 2)
                ->has('branchServices', 3)
                ->where('branchServices.0.slug', 'bikes')
                ->where('branchServices.1.slug', 'cabs')
                ->where('branchServices.2.slug', 'boating')
                ->has('featuredBikes', 1)
                ->where('featuredBikes.0.weekday_rate', 500)
                ->where('featuredBikes.0.available_count', 2)
                ->has('featuredOtherServices', 1)
                ->where('featuredOtherServices.0.service_slug', 'boating')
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
                ->where('branchServices.1.slug', 'scuba')
                ->where('featuredBikes.0.weekday_rate', 550)
                ->where('featuredBikes.0.available_count', 0)
                ->has('featuredOtherServices', 1)
                ->where('featuredOtherServices.0.service_slug', 'scuba')
            );
    }
}
