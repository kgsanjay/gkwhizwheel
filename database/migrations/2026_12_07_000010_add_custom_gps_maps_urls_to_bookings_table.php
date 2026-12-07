<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table): void {
            if (! Schema::hasColumn('bookings', 'custom_pickup_maps_url')) {
                $table->string('custom_pickup_maps_url', 500)->nullable()->after('pickup_location_details');
            }
            if (! Schema::hasColumn('bookings', 'custom_drop_maps_url')) {
                $table->string('custom_drop_maps_url', 500)->nullable()->after('return_location_details');
            }
        });
    }

    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table): void {
            $cols = array_values(array_filter([
                Schema::hasColumn('bookings', 'custom_drop_maps_url') ? 'custom_drop_maps_url' : null,
                Schema::hasColumn('bookings', 'custom_pickup_maps_url') ? 'custom_pickup_maps_url' : null,
            ]));
            if ($cols !== []) {
                $table->dropColumn($cols);
            }
        });
    }
};
