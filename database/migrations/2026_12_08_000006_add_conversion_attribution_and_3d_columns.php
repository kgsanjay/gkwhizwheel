<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('stores')) {
            Schema::table('stores', function (Blueprint $table): void {
                if (! Schema::hasColumn('stores', 'multi_day_7plus_discount_percent')) {
                    $table->decimal('multi_day_7plus_discount_percent', 5, 2)->default(0)->after('multi_day_discount_percent');
                }
            });
        }

        if (Schema::hasTable('bikes')) {
            Schema::table('bikes', function (Blueprint $table): void {
                if (! Schema::hasColumn('bikes', 'compliance_hold')) {
                    $table->boolean('compliance_hold')->default(false)->after('status')->index();
                }
                if (! Schema::hasColumn('bikes', 'model_3d_url')) {
                    $table->string('model_3d_url', 500)->nullable()->after('primary_image_path');
                }
            });
        }

        if (Schema::hasTable('bike_models')) {
            Schema::table('bike_models', function (Blueprint $table): void {
                if (! Schema::hasColumn('bike_models', 'model_3d_url')) {
                    $table->string('model_3d_url', 500)->nullable()->after('primary_image_path');
                }
            });
        }

        if (Schema::hasTable('bookings')) {
            Schema::table('bookings', function (Blueprint $table): void {
                if (! Schema::hasColumn('bookings', 'utm_source')) {
                    $table->string('utm_source', 100)->nullable()->after('idempotency_key');
                }
                if (! Schema::hasColumn('bookings', 'utm_medium')) {
                    $table->string('utm_medium', 100)->nullable()->after('utm_source');
                }
                if (! Schema::hasColumn('bookings', 'utm_campaign')) {
                    $table->string('utm_campaign', 150)->nullable()->after('utm_medium')->index();
                }
                if (! Schema::hasColumn('bookings', 'gclid')) {
                    $table->string('gclid', 150)->nullable()->after('utm_campaign');
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('bookings')) {
            Schema::table('bookings', function (Blueprint $table): void {
                foreach (['gclid', 'utm_campaign', 'utm_medium', 'utm_source'] as $col) {
                    if (Schema::hasColumn('bookings', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }

        if (Schema::hasTable('bike_models') && Schema::hasColumn('bike_models', 'model_3d_url')) {
            Schema::table('bike_models', fn (Blueprint $t) => $t->dropColumn('model_3d_url'));
        }

        if (Schema::hasTable('bikes')) {
            Schema::table('bikes', function (Blueprint $table): void {
                foreach (['model_3d_url', 'compliance_hold'] as $col) {
                    if (Schema::hasColumn('bikes', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }

        if (Schema::hasTable('stores') && Schema::hasColumn('stores', 'multi_day_7plus_discount_percent')) {
            Schema::table('stores', fn (Blueprint $t) => $t->dropColumn('multi_day_7plus_discount_percent'));
        }
    }
};
