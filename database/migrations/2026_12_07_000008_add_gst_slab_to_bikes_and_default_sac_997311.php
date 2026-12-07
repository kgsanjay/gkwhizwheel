<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::table('bikes', function (Blueprint $table): void {
            if (! Schema::hasColumn('bikes', 'sac_code')) {
                $table->string('sac_code', 10)->default('997311')->after('fuel_type');
            }
            if (! Schema::hasColumn('bikes', 'gst_rate')) {
                $table->decimal('gst_rate', 5, 2)->nullable()->default(null)->after('sac_code');
            } else {
                $table->decimal('gst_rate', 5, 2)->nullable()->default(null)->change();
            }
        });

        DB::table('bikes')->update(['sac_code' => '997311', 'gst_rate' => null]);

        if (Schema::hasColumn('bike_models', 'sac_code')) {
            DB::table('bike_models')->where('sac_code', '9973')->update(['sac_code' => '997311']);
        }
        if (Schema::hasColumn('bookings', 'sac_code')) {
            DB::table('bookings')->where('sac_code', '9973')->update(['sac_code' => '997311']);
        }
    }

    public function down(): void
    {
        Schema::table('bikes', function (Blueprint $table): void {
            $cols = array_values(array_filter([
                Schema::hasColumn('bikes', 'gst_rate') ? 'gst_rate' : null,
                Schema::hasColumn('bikes', 'sac_code') ? 'sac_code' : null,
            ]));
            if ($cols !== []) {
                $table->dropColumn($cols);
            }
        });
    }
};
