<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\BikeStatus;
use App\Enums\FuelType;
use App\Enums\PricingRateType;
use App\Enums\PricingRuleType;
use App\Enums\StoreStatus;
use App\Enums\Transmission;
use App\Models\ActivityLog;
use App\Models\Bike;
use App\Models\BikeCategory;
use App\Models\BikeModel;
use App\Models\BranchBikeModelPrice;
use App\Models\CabVehicle;
use App\Models\PickupPoint;
use App\Models\PricingRule;
use App\Models\ServiceItem;
use App\Models\SiteSetting;
use App\Models\Store;
use Illuminate\Database\Seeder;

class LiveInventorySeeder extends Seeder
{
    /**
     * Seed the 100% real GK WhizWheel fleet and service packages onto existing Honnavar & Murudeshwar stores.
     *
     * @return array{honnavar_id: int, murudeshwar_id: int, bike_models: int, bikes_honnavar: int, bikes_murudeshwar: int, cabs: int, service_items: int}
     */
    public function run(): array
    {
        $honnavar = Store::whereRaw('LOWER(name) LIKE ? OR LOWER(city) LIKE ?', ['%honnavar%', '%honnavar%'])
            ->orderBy('id')
            ->first();

        if (! $honnavar) {
            $honnavar = Store::create([
                'name' => 'Honnavar Hub',
                'address_line' => 'Palya Main Rd, Honnavar',
                'city' => 'Honnavar',
                'state' => 'Karnataka',
                'pincode' => '581334',
                'latitude' => 14.2800000,
                'longitude' => 74.4500000,
                'phone' => '+918660989586',
                'whatsapp' => '918660989586',
                'services' => ['two_wheelers', 'taxi', 'homestay', 'boating', 'guide'],
                'status' => StoreStatus::ACTIVE,
            ]);
        }

        $murudeshwar = Store::whereRaw('LOWER(name) LIKE ? OR LOWER(city) LIKE ?', ['%murudeshwar%', '%murudeshwar%'])
            ->orderBy('id')
            ->first();

        if (! $murudeshwar) {
            $murudeshwar = Store::create([
                'name' => 'Murudeshwar Hub',
                'address_line' => 'Temple Main Road, Murudeshwar',
                'city' => 'Murudeshwar',
                'state' => 'Karnataka',
                'pincode' => '581350',
                'latitude' => 14.0940000,
                'longitude' => 74.4899000,
                'google_maps_url' => 'https://maps.app.goo.gl/z3MDWSW7Q7uGYY7b9',
                'phone' => '+917892094155',
                'whatsapp' => '917892094155',
                'services' => ['two_wheelers', 'taxi', 'scuba', 'guide'],
                'status' => StoreStatus::ACTIVE,
            ]);
        } else {
            $murudeshwar->update([
                'google_maps_url' => 'https://maps.app.goo.gl/z3MDWSW7Q7uGYY7b9',
            ]);
        }

        // 0. Global Business & Pricing Rules (SiteSettings)
        $defaultSettings = [
            'gst_inclusive' => '1',
            'tax_rate' => '0',
            'advance_booking_amount' => '100',
            'late_return_fee_per_hour' => '100',
            'security_deposit_amount' => '0',
            'free_helmets_included' => '1',
        ];
        foreach ($defaultSettings as $settingKey => $settingVal) {
            SiteSetting::set($settingKey, $settingVal);
        }
        SiteSetting::clearCache();

        // 0b. Verified Branch Pickup / Drop Points & Google Maps Links
        $verifiedPickupPoints = [
            $honnavar->id => [
                [
                    'slug' => 'sharavati-circle',
                    'name' => 'Sharavathi Circle (Main Hub)',
                    'address_line' => 'Sharavathi Circle, Palya Main Rd, Honnavar, Karnataka 581334',
                    'landmark' => 'Near Sharavathi Circle',
                    'google_maps_url' => 'https://maps.app.goo.gl/CuZYjikYw7h2EWeA6',
                    'pickup_fee' => 0.00,
                    'return_fee' => 0.00,
                    'sort_order' => 1,
                ],
                [
                    'slug' => 'ksrtc-bus-stand-honnavar',
                    'name' => 'KSRTC Bus Stand, Honnavar',
                    'address_line' => 'KSRTC Bus Stand, Honnavar, Karnataka 581334',
                    'landmark' => 'KSRTC Bus Stand Gate',
                    'google_maps_url' => 'https://maps.app.goo.gl/4meZqALKwRtNBL3Z8',
                    'pickup_fee' => 50.00,
                    'return_fee' => 50.00,
                    'sort_order' => 2,
                ],
                [
                    'slug' => 'railway-station-honnavar',
                    'name' => 'Railway Station, Honnavar',
                    'address_line' => 'Railway Station Rd, Honnavar, Karnataka 581341',
                    'landmark' => 'Honnavar Railway Station Main Exit',
                    'google_maps_url' => 'https://maps.app.goo.gl/9MDijVRDmo4t8L1B9',
                    'pickup_fee' => 50.00,
                    'return_fee' => 50.00,
                    'sort_order' => 3,
                ],
                [
                    'slug' => 'hotel-delivery',
                    'name' => 'Other Location / Homestay / Hotel in Area',
                    'address_line' => 'Custom Homestay, Hotel or Landmark Delivery (Honnavar)',
                    'landmark' => 'Custom Address / Pin',
                    'google_maps_url' => null,
                    'pickup_fee' => 0.00,
                    'return_fee' => 0.00,
                    'sort_order' => 99,
                ],
            ],
            $murudeshwar->id => [
                [
                    'slug' => 'gk-whizwheel-store-murudeshwar',
                    'name' => 'G.K. WhizWheel Store, Murudeshwar (Main Hub)',
                    'address_line' => 'G.K. WhizWheel Store, Murudeshwar, Karnataka 581350',
                    'landmark' => 'G.K. WhizWheel Store, Murudeshwar',
                    'google_maps_url' => 'https://maps.app.goo.gl/z3MDWSW7Q7uGYY7b9',
                    'pickup_fee' => 0.00,
                    'return_fee' => 0.00,
                    'sort_order' => 1,
                ],
                [
                    'slug' => 'nwkrtc-bus-stand-murudeshwar',
                    'name' => 'NWKRTC Bus Stand, Murudeshwar',
                    'address_line' => 'NWKRTC Bus Stand, Murudeshwar, Karnataka 581350',
                    'landmark' => 'NWKRTC Bus Stand',
                    'google_maps_url' => 'https://maps.app.goo.gl/g2Tad9JzeiL17Skt9',
                    'pickup_fee' => 0.00,
                    'return_fee' => 0.00,
                    'sort_order' => 2,
                ],
                [
                    'slug' => 'railway-station-murudeshwar',
                    'name' => 'Railway Station, Murudeshwar',
                    'address_line' => 'Railway Station Rd, Murudeshwar, Karnataka 581350',
                    'landmark' => 'Murudeshwar Railway Station',
                    'google_maps_url' => 'https://maps.app.goo.gl/f5st7ar5aUcanCDM9',
                    'pickup_fee' => 50.00,
                    'return_fee' => 50.00,
                    'sort_order' => 3,
                ],
                [
                    'slug' => 'shri-murudeshwar-temple-gate',
                    'name' => 'Shri Murudeshwar Temple Gate',
                    'address_line' => 'Temple Main Rd, Murudeshwar, Karnataka 581350',
                    'landmark' => 'Shri Murudeshwar Temple Main Gate',
                    'google_maps_url' => 'https://maps.app.goo.gl/rxgnFeNhUTKo1Tbi9',
                    'pickup_fee' => 0.00,
                    'return_fee' => 0.00,
                    'sort_order' => 4,
                ],
                [
                    'slug' => 'hotel-delivery',
                    'name' => 'Other Location / Homestay / Hotel in Area',
                    'address_line' => 'Custom Homestay, Hotel or Landmark Delivery (Murudeshwar)',
                    'landmark' => 'Custom Address / Pin',
                    'google_maps_url' => null,
                    'pickup_fee' => 0.00,
                    'return_fee' => 0.00,
                    'sort_order' => 99,
                ],
            ],
        ];
        foreach ($verifiedPickupPoints as $branchId => $points) {
            foreach ($points as $pt) {
                PickupPoint::updateOrCreate(
                    ['store_id' => $branchId, 'slug' => $pt['slug']],
                    [
                        'name' => $pt['name'],
                        'address_line' => $pt['address_line'],
                        'landmark' => $pt['landmark'],
                        'google_maps_url' => $pt['google_maps_url'],
                        'pickup_fee' => $pt['pickup_fee'],
                        'return_fee' => $pt['return_fee'],
                        'delivery_fee' => $pt['pickup_fee'],
                        'supports_pickup' => true,
                        'supports_return' => true,
                        'is_active' => true,
                        'sort_order' => $pt['sort_order'],
                    ]
                );
            }
        }

        $scooterCategory = BikeCategory::firstOrCreate(
            ['name' => 'Scooter'],
            ['base_daily_rate' => 400.00, 'default_deposit_amount' => 0.00]
        );
        $cruiserCategory = BikeCategory::firstOrCreate(
            ['name' => 'Cruiser'],
            ['base_daily_rate' => 1200.00, 'default_deposit_amount' => 0.00]
        );

        // 1. Normalized Bike Models (security_deposit = 0, free_helmets = 1 reflected via bike deposit = 0 & description)
        $modelSpecs = [
            'Honda Dio' => [
                'category_id' => $scooterCategory->id,
                'brand' => 'Honda',
                'name' => 'Dio',
                'fuel_type' => FuelType::PETROL,
                'transmission' => Transmission::AUTOMATIC,
                'engine_cc' => 110,
                'primary_image_path' => '/images/bikes/honda-dio-dlx.webp',
                'description' => 'Lightweight, fuel-efficient 110cc scooter. Zero security deposit & 1 free helmet included.',
                'honnavar_weekday' => 350.00,
                'honnavar_weekend' => 450.00,
                'murudeshwar_weekday' => 350.00,
                'murudeshwar_weekend' => 450.00,
            ],
            'Honda Activa' => [
                'category_id' => $scooterCategory->id,
                'brand' => 'Honda',
                'name' => 'Activa',
                'fuel_type' => FuelType::PETROL,
                'transmission' => Transmission::AUTOMATIC,
                'engine_cc' => 110,
                'primary_image_path' => '/images/bikes/honda-activa.webp',
                'description' => 'Reliable Honda Activa scooter for coastal rides. Zero security deposit & 1 free helmet included.',
                'honnavar_weekday' => 400.00,
                'honnavar_weekend' => 500.00,
                'murudeshwar_weekday' => 400.00,
                'murudeshwar_weekend' => 500.00,
            ],
            'Suzuki Access 125' => [
                'category_id' => $scooterCategory->id,
                'brand' => 'Suzuki',
                'name' => 'Access 125',
                'fuel_type' => FuelType::PETROL,
                'transmission' => Transmission::AUTOMATIC,
                'engine_cc' => 125,
                'primary_image_path' => '/images/bikes/suzuki-access-125.webp',
                'description' => 'Smooth 125cc scooter with generous under-seat storage. Zero security deposit & 1 free helmet included.',
                'honnavar_weekday' => 400.00,
                'honnavar_weekend' => 500.00,
                'murudeshwar_weekday' => 400.00,
                'murudeshwar_weekend' => 500.00,
            ],
            'Yamaha Fascino 125' => [
                'category_id' => $scooterCategory->id,
                'brand' => 'Yamaha',
                'name' => 'Fascino 125',
                'fuel_type' => FuelType::PETROL,
                'transmission' => Transmission::AUTOMATIC,
                'engine_cc' => 125,
                'primary_image_path' => '/images/bikes/yamaha-fascino-125.webp',
                'description' => 'Stylish, easy-handling 125cc hybrid scooter. Zero security deposit & 1 free helmet included.',
                'honnavar_weekday' => 450.00,
                'honnavar_weekend' => 550.00,
                'murudeshwar_weekday' => 450.00,
                'murudeshwar_weekend' => 550.00,
            ],
            'TVS Ntorq 125' => [
                'category_id' => $scooterCategory->id,
                'brand' => 'TVS',
                'name' => 'Ntorq 125',
                'fuel_type' => FuelType::PETROL,
                'transmission' => Transmission::AUTOMATIC,
                'engine_cc' => 125,
                'primary_image_path' => '/images/bikes/tvs-ntorq-125.webp',
                'description' => 'Sporty 125cc performance scooter. Zero security deposit & 1 free helmet included.',
                'honnavar_weekday' => 500.00,
                'honnavar_weekend' => 600.00,
                'murudeshwar_weekday' => 500.00,
                'murudeshwar_weekend' => 600.00,
            ],
            'Royal Enfield Hunter 350' => [
                'category_id' => $cruiserCategory->id,
                'brand' => 'Royal Enfield',
                'name' => 'Hunter 350',
                'fuel_type' => FuelType::PETROL,
                'transmission' => Transmission::MANUAL,
                'engine_cc' => 349,
                'primary_image_path' => '/images/bikes/royal-enfield-classic.webp',
                'description' => 'Agile 350cc coastal cruiser. Zero security deposit & 1 free helmet included.',
                'honnavar_weekday' => 1200.00,
                'honnavar_weekend' => 1500.00,
                'murudeshwar_weekday' => 1200.00,
                'murudeshwar_weekend' => 1500.00,
            ],
        ];

        $models = [];
        foreach ($modelSpecs as $key => $spec) {
            $model = BikeModel::create([
                'category_id' => $spec['category_id'],
                'brand' => $spec['brand'],
                'name' => $spec['name'],
                'fuel_type' => $spec['fuel_type'],
                'transmission' => $spec['transmission'],
                'engine_cc' => $spec['engine_cc'],
                'gst_rate' => 18.00,
                'sac_code' => '9973',
                'description' => $spec['description'],
                'primary_image_path' => $spec['primary_image_path'],
                'is_active' => true,
                'free_helmets' => 1,
            ]);
            $models[$key] = $model;

            BranchBikeModelPrice::create([
                'store_id' => $honnavar->id,
                'bike_model_id' => $model->id,
                'weekday_rate' => $spec['honnavar_weekday'],
                'weekend_rate' => $spec['honnavar_weekend'],
            ]);
            BranchBikeModelPrice::create([
                'store_id' => $murudeshwar->id,
                'bike_model_id' => $model->id,
                'weekday_rate' => $spec['murudeshwar_weekday'],
                'weekend_rate' => $spec['murudeshwar_weekend'],
            ]);
        }

        // Peak ₹700 rule for Honda Activa (ready-to-activate seasonal/holiday override)
        PricingRule::create([
            'name' => 'Honda Activa Peak Season Rate (₹700/day)',
            'category_id' => $scooterCategory->id,
            'store_id' => $honnavar->id,
            'service_type' => 'two_wheelers',
            'rule_type' => PricingRuleType::SEASONAL,
            'rate_type' => PricingRateType::FIXED_OVERRIDE,
            'value' => 700.00,
            'priority' => 20,
            'is_active' => false,
        ]);

        // 2. All 25 Real Two-Wheeler Units (16 Honnavar + 9 Murudeshwar)
        $honnavarFleet = [
            ['model' => 'Honda Activa', 'reg' => 'KA47A8004', 'color' => 'White', 'weekday' => 400, 'weekend' => 500],
            ['model' => 'Honda Activa', 'reg' => 'KA47A8005', 'color' => 'Blue', 'weekday' => 400, 'weekend' => 500],
            ['model' => 'Honda Activa', 'reg' => 'KA47A8006', 'color' => 'Grey', 'weekday' => 400, 'weekend' => 500],
            ['model' => 'Honda Activa', 'reg' => 'KA47A8172', 'color' => 'Maroon', 'weekday' => 400, 'weekend' => 500],
            ['model' => 'TVS Ntorq 125', 'reg' => 'KA47A8163', 'color' => 'Red', 'weekday' => 500, 'weekend' => 600],
            ['model' => 'Royal Enfield Hunter 350', 'reg' => 'KA47A8211', 'color' => 'Cruiser', 'weekday' => 1200, 'weekend' => 1500],
            ['model' => 'Yamaha Fascino 125', 'reg' => 'KA478999', 'color' => 'Red', 'weekday' => 450, 'weekend' => 550],
            ['model' => 'Suzuki Access 125', 'reg' => 'KA47A8011', 'color' => 'White', 'weekday' => 400, 'weekend' => 600],
            ['model' => 'Suzuki Access 125', 'reg' => 'KA47A8012', 'color' => 'Blue', 'weekday' => 400, 'weekend' => 500],
            ['model' => 'Suzuki Access 125', 'reg' => 'KA47A8134', 'color' => 'Blue', 'weekday' => 400, 'weekend' => 500],
            ['model' => 'Suzuki Access 125', 'reg' => 'KA47A8135', 'color' => 'Blue', 'weekday' => 400, 'weekend' => 500],
            ['model' => 'Honda Dio', 'reg' => 'KA474052', 'color' => 'Blue', 'weekday' => 350, 'weekend' => 450],
            ['model' => 'Honda Dio', 'reg' => 'KA474056', 'color' => 'Blue', 'weekday' => 350, 'weekend' => 450],
            ['model' => 'Honda Dio', 'reg' => 'KA474047', 'color' => 'Blue', 'weekday' => 350, 'weekend' => 450],
            ['model' => 'Honda Dio', 'reg' => 'KA474057', 'color' => 'Grey', 'weekday' => 350, 'weekend' => 450],
            ['model' => 'Honda Dio', 'reg' => 'KA474054', 'color' => 'Grey', 'weekday' => 350, 'weekend' => 450],
        ];

        $murudeshwarFleet = [
            ['model' => 'Suzuki Access 125', 'reg' => 'KA47A9088', 'color' => 'Blue', 'weekday' => 400, 'weekend' => 500],
            ['model' => 'Suzuki Access 125', 'reg' => 'KA47A9089', 'color' => 'Blue', 'weekday' => 400, 'weekend' => 500],
            ['model' => 'Suzuki Access 125', 'reg' => 'KA47A9090', 'color' => 'Blue', 'weekday' => 400, 'weekend' => 500],
            ['model' => 'Suzuki Access 125', 'reg' => 'KA47A9091', 'color' => 'Blue', 'weekday' => 400, 'weekend' => 500],
            ['model' => 'Suzuki Access 125', 'reg' => 'KA47A9092', 'color' => 'Blue', 'weekday' => 400, 'weekend' => 500],
            ['model' => 'Yamaha Fascino 125', 'reg' => 'KA47A8991', 'color' => 'Purple Blue', 'weekday' => 450, 'weekend' => 550],
            ['model' => 'TVS Ntorq 125', 'reg' => 'KA47A9053', 'color' => 'Red/Blue', 'weekday' => 500, 'weekend' => 600],
            ['model' => 'Honda Activa', 'reg' => 'KA47A8988', 'color' => 'Blue', 'weekday' => 400, 'weekend' => 500],
            ['model' => 'Honda Activa', 'reg' => 'KA47A8989', 'color' => 'Blue', 'weekday' => 400, 'weekend' => 500],
        ];

        $insertBikes = function (array $rows, int $storeId) use ($models): int {
            $count = 0;
            foreach ($rows as $row) {
                $model = $models[$row['model']];
                $bike = Bike::create([
                    'bike_model_id' => $model->id,
                    'category_id' => $model->category_id,
                    'current_store_id' => $storeId,
                    'home_store_id' => $storeId,
                    'brand' => $model->brand,
                    'model_name' => $model->name,
                    'registration_number' => $row['reg'],
                    'fuel_type' => $model->fuel_type,
                    'transmission' => $model->transmission,
                    'base_daily_rate_override' => $row['weekday'],
                    'weekend_daily_rate_override' => $row['weekend'],
                    'deposit_amount_override' => 0.00,
                    'odometer_reading' => 0,
                    'status' => BikeStatus::AVAILABLE,
                    'primary_image_path' => $model->primary_image_path,
                ]);
                if (! empty($row['note'])) {
                    ActivityLog::create([
                        'store_id' => $storeId,
                        'action' => 'fleet.admin_note',
                        'subject_type' => Bike::class,
                        'subject_id' => $bike->id,
                        'new_values' => [
                            'registration_number' => $bike->registration_number,
                            'color' => $row['color'],
                            'note' => $row['note'],
                        ],
                    ]);
                }
                $count++;
            }
            return $count;
        };

        $honnavarCount = $insertBikes($honnavarFleet, $honnavar->id);
        $murudeshwarCount = $insertBikes($murudeshwarFleet, $murudeshwar->id);

        // 3. Cabs & Taxis (linked to Honnavar & Murudeshwar)
        $cabsCount = 0;
        $serviceItemsCount = 0;

        foreach ([$honnavar, $murudeshwar] as $branch) {
            $dzireItem = ServiceItem::create([
                'store_id' => $branch->id,
                'service_type' => 'taxi',
                'name' => 'Maruti Suzuki Swift Dzire (2024)',
                'category' => 'Sedan (AC)',
                'description' => '2024 Maruti Suzuki Swift Dzire AC sedan for local drops, railway station transfers, and coastal outstation trips. Request Quote / Admin Managed Rate.',
                'price_base' => 14.00,
                'price_unit' => 'per_km',
                'capacity' => 4,
                'image_url' => '/images/services/taxi.webp',
                'badge' => 'Request Quote / Admin Managed Rate',
                'features' => ['AC', '4+1 Seating', 'Per-KM & Min KM Editable in Admin'],
                'status' => 'available',
                'sort_order' => 1,
            ]);
            $serviceItemsCount++;

            $ertigaItem = ServiceItem::create([
                'store_id' => $branch->id,
                'service_type' => 'taxi',
                'name' => 'Maruti Suzuki Ertiga',
                'category' => '7-Seater MUV (AC)',
                'description' => 'Spacious 7-seater AC MUV ideal for family groups and multi-stop coastal sightseeing. Request Quote / Admin Managed Rate.',
                'price_base' => 18.00,
                'price_unit' => 'per_km',
                'capacity' => 7,
                'image_url' => '/images/services/taxi.webp',
                'badge' => 'Request Quote / Admin Managed Rate',
                'features' => ['AC', '7-Seater MUV', 'Per-KM & Min KM Editable in Admin'],
                'status' => 'available',
                'sort_order' => 2,
            ]);
            $serviceItemsCount++;

            $suffix = $branch->id === $honnavar->id ? 'HNR' : 'MRD';
            CabVehicle::create([
                'store_id' => $branch->id,
                'service_item_id' => $dzireItem->id,
                'registration_number' => "KA47CAB{$suffix}1",
                'vehicle_class' => 'sedan',
                'make' => 'Maruti Suzuki',
                'model_name' => 'Swift Dzire (2024)',
                'ownership_type' => 'owned',
                'seats' => 4,
                'luggage_capacity' => 3,
                'is_ac' => true,
                'documents_verified' => true,
                'status' => 'available',
            ]);
            $cabsCount++;

            CabVehicle::create([
                'store_id' => $branch->id,
                'service_item_id' => $ertigaItem->id,
                'registration_number' => "KA47CAB{$suffix}2",
                'vehicle_class' => 'muv',
                'make' => 'Maruti Suzuki',
                'model_name' => 'Ertiga',
                'ownership_type' => 'owned',
                'seats' => 7,
                'luggage_capacity' => 5,
                'is_ac' => true,
                'documents_verified' => true,
                'status' => 'available',
            ]);
            $cabsCount++;
        }

        // 4. Homestays & Rooms — HONNAVAR BRANCH ONLY
        $honnavarRooms = [
            ['name' => '2BHK Non-AC (Honnavar Homestay)', 'price' => 3500.00, 'cap' => 6, 'cat' => '2BHK Family Stay', 'sort' => 1],
            ['name' => '1BHK AC (Honnavar Homestay)', 'price' => 2500.00, 'cap' => 4, 'cat' => '1BHK AC', 'sort' => 2],
            ['name' => '1BHK Non-AC (Honnavar Homestay)', 'price' => 2000.00, 'cap' => 4, 'cat' => '1BHK Non-AC', 'sort' => 3],
            ['name' => '1 Room Non-AC (Honnavar Homestay)', 'price' => 1000.00, 'cap' => 2, 'cat' => 'Private Room', 'sort' => 4],
        ];
        foreach ($honnavarRooms as $room) {
            ServiceItem::create([
                'store_id' => $honnavar->id,
                'service_type' => 'homestay',
                'name' => $room['name'],
                'category' => $room['cat'],
                'description' => "{$room['name']} at Honnavar Hub with clean coastal hospitality and easy bike pickup access.",
                'price_base' => $room['price'],
                'price_unit' => 'per_night',
                'capacity' => $room['cap'],
                'image_url' => '/images/services/homestay.webp',
                'badge' => 'Honnavar Only',
                'features' => ['Clean Linen', '24x7 Assistance', 'Two-Wheeler Parking'],
                'status' => 'available',
                'sort_order' => $room['sort'],
            ]);
            $serviceItemsCount++;
        }

        // 5. Backwater Boating — HONNAVAR BRANCH ONLY (₹1,500 / person)
        ServiceItem::create([
            'store_id' => $honnavar->id,
            'service_type' => 'boating',
            'name' => 'Sharavathi Backwater Boating (1 hr 20 min)',
            'category' => 'Backwater Cruise',
            'description' => 'Scenic 1 hr 20 min Sharavathi backwater & mangrove island boat ride departing from Honnavar.',
            'price_base' => 1500.00,
            'price_unit' => 'per_person',
            'capacity' => 8,
            'image_url' => '/images/services/honnavar-backwater-boating.webp',
            'badge' => '1 hr 20 min',
            'features' => ['Life Jackets Included', 'Mangrove Boardwalk View', 'Licensed Boatman'],
            'status' => 'available',
            'sort_order' => 1,
        ]);
        $serviceItemsCount++;

        // 6. Scuba Diving — MURUDESHWAR BRANCH ONLY
        ServiceItem::create([
            'store_id' => $murudeshwar->id,
            'service_type' => 'scuba',
            'name' => 'Netrani Island Scuba Diving',
            'category' => 'PADI Guided Dive',
            'description' => 'Guided Netrani Island scuba diving experience from Murudeshwar with boat transfer, equipment, and underwater photos/videos.',
            'price_base' => 3500.00,
            'price_unit' => 'per_person',
            'capacity' => 12,
            'image_url' => '/images/services/netrani_scuba_dive.webp',
            'badge' => 'Netrani Island',
            'features' => ['Boat Transfer', 'Certified Instructor', 'Full Scuba Gear'],
            'status' => 'available',
            'sort_order' => 1,
        ]);
        $serviceItemsCount++;

        // 7. Local Tour Guides — HONNAVAR & MURUDESHWAR
        foreach ([$honnavar, $murudeshwar] as $branch) {
            ServiceItem::create([
                'store_id' => $branch->id,
                'service_type' => 'guide',
                'name' => 'Local Tour Guide',
                'category' => 'Certified Local Guide',
                'description' => "Experienced local coastal guide from {$branch->name} for waterfalls, temples, beaches, and hidden viewpoints.",
                'price_base' => 1000.00,
                'price_unit' => 'per_day',
                'capacity' => 10,
                'image_url' => '/images/services/guide.webp',
                'badge' => 'Local Expert',
                'features' => ['Local Sightseeing', 'Kannada / Hindi / English', 'Custom Itinerary'],
                'status' => 'available',
                'sort_order' => 1,
            ]);
            $serviceItemsCount++;
        }

        return [
            'honnavar_id' => $honnavar->id,
            'murudeshwar_id' => $murudeshwar->id,
            'bike_models' => count($models),
            'bikes_honnavar' => $honnavarCount,
            'bikes_murudeshwar' => $murudeshwarCount,
            'cabs' => $cabsCount,
            'service_items' => $serviceItemsCount,
        ];
    }
}
