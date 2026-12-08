<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table): void {
            if (! Schema::hasColumn('bookings', 'handover_photos')) {
                $table->json('handover_photos')->nullable()->after('agreement_signature_path');
            }
            if (! Schema::hasColumn('bookings', 'return_photos')) {
                $table->json('return_photos')->nullable()->after('handover_photos');
            }
            if (! Schema::hasColumn('bookings', 'pickup_odometer')) {
                $table->unsignedInteger('pickup_odometer')->nullable()->after('return_photos');
            }
            if (! Schema::hasColumn('bookings', 'return_odometer')) {
                $table->unsignedInteger('return_odometer')->nullable()->after('pickup_odometer');
            }
            if (! Schema::hasColumn('bookings', 'pickup_fuel_level')) {
                $table->string('pickup_fuel_level', 20)->nullable()->after('return_odometer');
            }
            if (! Schema::hasColumn('bookings', 'return_fuel_level')) {
                $table->string('return_fuel_level', 20)->nullable()->after('pickup_fuel_level');
            }
            if (! Schema::hasColumn('bookings', 'helmets_issued')) {
                $table->unsignedTinyInteger('helmets_issued')->default(1)->after('return_fuel_level');
            }
        });
    }

    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table): void {
            $cols = array_filter([
                'handover_photos',
                'return_photos',
                'pickup_odometer',
                'return_odometer',
                'pickup_fuel_level',
                'return_fuel_level',
                'helmets_issued',
            ], fn (string $col): bool => Schema::hasColumn('bookings', $col));

            if ($cols !== []) {
                $table->dropColumn($cols);
            }
        });
    }
};
