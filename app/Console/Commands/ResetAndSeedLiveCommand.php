<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Enums\UserRole;
use Database\Seeders\LiveInventorySeeder;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Throwable;

class ResetAndSeedLiveCommand extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'whizwheel:reset-and-seed-live {--force : Skip confirmation and execute the transactional reset & live seed}';

    /**
     * The console command description.
     */
    protected $description = 'Transactionally purge test/fake operational data while preserving stores, pickup points, staff, roles, and settings, then seed live GK WhizWheel fleet & services';

    /**
     * Tables purged atomically via DELETE inside DB::transaction().
     * Preserved tables (NEVER touched): stores, pickup_points, roles, permissions,
     * role_has_permissions, model_has_roles, model_has_permissions, site_settings,
     * staff_store, service_user, bike_categories, and non-customer users.
     *
     * @var array<int, string>
     */
    private const PURGE_TABLES = [
        'bike_condition_photos',
        'bike_condition_logs',
        'booking_addons',
        'booking_items',
        'refunds',
        'payments',
        'reviews',
        'coupon_usages',
        'notification_logs',
        'activity_logs',
        'bike_relocation_tasks',
        'bookings',
        'cab_dispatch_events',
        'cab_dispute_events',
        'cab_disputes',
        'cab_notification_events',
        'cab_refund_reviews',
        'cab_reschedule_requests',
        'cab_dispatches',
        'cab_enquiry_details',
        'cab_drivers',
        'cab_vehicles',
        'cab_fare_rules',
        'service_payment_receipts',
        'service_quote_snapshots',
        'service_resource_allocations',
        'service_bookings',
        'service_enquiries',
        'service_resources',
        'service_item_documents',
        'service_item_images',
        'service_items',
        'service_item_categories',
        'bike_documents',
        'bike_images',
        'branch_bike_model_prices',
        'bikes',
        'bike_models',
        'pricing_rules',
        'coupons',
        'kyc_documents',
    ];

    public function handle(): int
    {
        if (! $this->option('force') && ! $this->confirm('This will purge all test bookings, customers, and dummy fleet/services while preserving stores, pickup points, staff, and settings. Continue?')) {
            $this->warn('Aborted. Pass --force to execute.');

            return self::FAILURE;
        }

        $preservedBefore = [
            'stores' => DB::table('stores')->count(),
            'pickup_points' => Schema::hasTable('pickup_points') ? DB::table('pickup_points')->count() : 0,
            'staff_users' => DB::table('users')->where('role', '!=', UserRole::CUSTOMER->value)->count(),
            'site_settings' => Schema::hasTable('site_settings') ? DB::table('site_settings')->count() : 0,
        ];

        $this->info('Starting transactional purge & live seed...');

        try {
            $summary = DB::transaction(function (): array {
                Schema::disableForeignKeyConstraints();

                try {
                    foreach (self::PURGE_TABLES as $table) {
                        if (Schema::hasTable($table)) {
                            DB::table($table)->delete();
                        }
                    }

                    // Purge customer-only accounts; strictly preserve all admin/manager/staff accounts.
                    DB::table('users')
                        ->where('role', UserRole::CUSTOMER->value)
                        ->delete();

                    return app(LiveInventorySeeder::class)->run();
                } finally {
                    Schema::enableForeignKeyConstraints();
                }
            });
        } catch (Throwable $e) {
            $this->error('Transaction rolled back: ' . $e->getMessage());

            return self::FAILURE;
        }

        $this->newLine();
        $this->info('Live reset & seed completed successfully!');
        $this->table(
            ['Metric', 'Count / ID'],
            [
                ['Preserved Stores', (string) DB::table('stores')->count() . " (before: {$preservedBefore['stores']})"],
                ['Preserved Pickup Points', (string) ($preservedBefore['pickup_points'])],
                ['Preserved Staff/Admin Users', (string) DB::table('users')->where('role', '!=', UserRole::CUSTOMER->value)->count() . " (before: {$preservedBefore['staff_users']})"],
                ['Preserved Site Settings', (string) $preservedBefore['site_settings']],
                ['Remaining Bookings', (string) DB::table('bookings')->count()],
                ['Honnavar Store ID', (string) $summary['honnavar_id']],
                ['Murudeshwar Store ID', (string) $summary['murudeshwar_id']],
                ['Seeded Bike Models', (string) $summary['bike_models']],
                ['Seeded Bikes (Honnavar)', (string) $summary['bikes_honnavar']],
                ['Seeded Bikes (Murudeshwar)', (string) $summary['bikes_murudeshwar']],
                ['Seeded Total Bikes', (string) ($summary['bikes_honnavar'] + $summary['bikes_murudeshwar'])],
                ['Seeded Cab Vehicles', (string) $summary['cabs']],
                ['Seeded Service Items', (string) $summary['service_items']],
            ]
        );

        return self::SUCCESS;
    }
}
