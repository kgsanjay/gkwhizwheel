<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('bike_models', 'free_helmets')) {
            Schema::table('bike_models', function (Blueprint $table): void {
                $table->unsignedTinyInteger('free_helmets')->default(1)->after('is_active');
            });
        }

        DB::table('bike_models')->update(['free_helmets' => 1]);
    }

    public function down(): void
    {
        if (Schema::hasColumn('bike_models', 'free_helmets')) {
            Schema::table('bike_models', function (Blueprint $table): void {
                $table->dropColumn('free_helmets');
            });
        }
    }
};
