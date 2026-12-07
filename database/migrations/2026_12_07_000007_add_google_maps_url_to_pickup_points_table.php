<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('pickup_points', function (Blueprint $table): void {
            if (! Schema::hasColumn('pickup_points', 'google_maps_url')) {
                $table->string('google_maps_url', 500)->nullable()->after('landmark');
            }
        });
    }

    public function down(): void
    {
        Schema::table('pickup_points', function (Blueprint $table): void {
            if (Schema::hasColumn('pickup_points', 'google_maps_url')) {
                $table->dropColumn('google_maps_url');
            }
        });
    }
};
