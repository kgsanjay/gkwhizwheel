<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('web_vitals_metrics')) {
            Schema::table('web_vitals_metrics', function (Blueprint $table): void {
                if (! Schema::hasColumn('web_vitals_metrics', 'viewport')) {
                    $table->string('viewport', 24)->nullable()->after('device_type');
                }
                $table->index(['path', 'device_type', 'recorded_at'], 'web_vitals_path_device_recorded_idx');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('web_vitals_metrics')) {
            Schema::table('web_vitals_metrics', function (Blueprint $table): void {
                $table->dropIndex('web_vitals_path_device_recorded_idx');
                if (Schema::hasColumn('web_vitals_metrics', 'viewport')) {
                    $table->dropColumn('viewport');
                }
            });
        }
    }
};
