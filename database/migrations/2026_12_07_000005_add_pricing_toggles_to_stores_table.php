<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('stores', function (Blueprint $table): void {
            $table->decimal('multi_day_discount_percent', 5, 2)->default(0)->after('google_review_url');
            $table->decimal('weekend_surge_percent', 5, 2)->default(0)->after('multi_day_discount_percent');
        });
    }

    public function down(): void
    {
        Schema::table('stores', function (Blueprint $table): void {
            $table->dropColumn(['multi_day_discount_percent', 'weekend_surge_percent']);
        });
    }
};
