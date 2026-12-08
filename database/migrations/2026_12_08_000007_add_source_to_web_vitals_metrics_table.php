<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('web_vitals_metrics') && ! Schema::hasColumn('web_vitals_metrics', 'source')) {
            Schema::table('web_vitals_metrics', function (Blueprint $table): void {
                $table->string('source', 20)->default('rum')->after('viewport')->index();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('web_vitals_metrics') && Schema::hasColumn('web_vitals_metrics', 'source')) {
            Schema::table('web_vitals_metrics', function (Blueprint $table): void {
                $table->dropColumn('source');
            });
        }
    }
};
