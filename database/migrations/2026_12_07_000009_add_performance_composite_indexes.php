<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table): void {
            if (! Schema::hasIndex('bookings', 'idx_bookings_store_status_start')) {
                $table->index(['pickup_store_id', 'status', 'start_date'], 'idx_bookings_store_status_start');
            }
            if (! Schema::hasIndex('bookings', 'idx_bookings_user_status')) {
                $table->index(['user_id', 'status'], 'idx_bookings_user_status');
            }
            if (! Schema::hasIndex('bookings', 'idx_bookings_bike_status_dates')) {
                $table->index(['bike_id', 'status', 'start_date', 'end_date'], 'idx_bookings_bike_status_dates');
            }
        });

        Schema::table('bikes', function (Blueprint $table): void {
            if (! Schema::hasIndex('bikes', 'idx_bikes_store_status_deleted')) {
                $table->index(['current_store_id', 'status', 'deleted_at'], 'idx_bikes_store_status_deleted');
            }
        });

        Schema::table('service_items', function (Blueprint $table): void {
            if (! Schema::hasIndex('service_items', 'idx_service_items_store_status_type')) {
                $table->index(['store_id', 'status', 'service_type'], 'idx_service_items_store_status_type');
            }
        });

        if (Schema::hasTable('sessions')) {
            Schema::table('sessions', function (Blueprint $table): void {
                if (! Schema::hasIndex('sessions', 'idx_sessions_user_activity')) {
                    $table->index(['user_id', 'last_activity'], 'idx_sessions_user_activity');
                }
            });
        }
    }

    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table): void {
            foreach (['idx_bookings_store_status_start', 'idx_bookings_user_status', 'idx_bookings_bike_status_dates'] as $idx) {
                if (Schema::hasIndex('bookings', $idx)) {
                    $table->dropIndex($idx);
                }
            }
        });

        Schema::table('bikes', function (Blueprint $table): void {
            if (Schema::hasIndex('bikes', 'idx_bikes_store_status_deleted')) {
                $table->dropIndex('idx_bikes_store_status_deleted');
            }
        });

        Schema::table('service_items', function (Blueprint $table): void {
            if (Schema::hasIndex('service_items', 'idx_service_items_store_status_type')) {
                $table->dropIndex('idx_service_items_store_status_type');
            }
        });

        if (Schema::hasTable('sessions')) {
            Schema::table('sessions', function (Blueprint $table): void {
                if (Schema::hasIndex('sessions', 'idx_sessions_user_activity')) {
                    $table->dropIndex('idx_sessions_user_activity');
                }
            });
        }
    }
};
