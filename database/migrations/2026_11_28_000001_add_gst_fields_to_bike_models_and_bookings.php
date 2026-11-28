<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class () extends Migration {
    public function up(): void
    {
        Schema::table('bike_models', function (Blueprint $table): void {
            if (! Schema::hasColumn('bike_models', 'engine_cc')) {
                $table->unsignedSmallInteger('engine_cc')->nullable()->after('transmission');
            }
            if (! Schema::hasColumn('bike_models', 'gst_rate')) {
                $table->decimal('gst_rate', 5, 2)->default(18.00)->after('engine_cc');
            }
            if (! Schema::hasColumn('bike_models', 'sac_code')) {
                $table->string('sac_code', 10)->default('9973')->after('gst_rate');
            }
        });

        // Backfill existing bike_models under Indian GST SAC 9973 slabs
        DB::table('bike_models')->update(['sac_code' => '9973']);
        DB::table('bike_models')
            ->where('fuel_type', 'electric')
            ->update(['gst_rate' => 5.00]);
        DB::table('bike_models')
            ->where('fuel_type', '!=', 'electric')
            ->whereNotNull('engine_cc')
            ->where('engine_cc', '>', 350)
            ->update(['gst_rate' => 40.00]);
        DB::table('bike_models')
            ->where('fuel_type', '!=', 'electric')
            ->where(function ($q): void {
                $q->whereNull('engine_cc')->orWhere('engine_cc', '<=', 350);
            })
            ->update(['gst_rate' => 18.00]);

        Schema::table('bookings', function (Blueprint $table): void {
            if (! Schema::hasColumn('bookings', 'gst_rate')) {
                $table->decimal('gst_rate', 5, 2)->default(18.00)->after('total_amount');
            }
            if (! Schema::hasColumn('bookings', 'sac_code')) {
                $table->string('sac_code', 10)->default('9973')->after('gst_rate');
            }
            if (! Schema::hasColumn('bookings', 'taxable_amount')) {
                $table->decimal('taxable_amount', 10, 2)->default(0.00)->after('sac_code');
            }
            if (! Schema::hasColumn('bookings', 'cgst_amount')) {
                $table->decimal('cgst_amount', 10, 2)->default(0.00)->after('taxable_amount');
            }
            if (! Schema::hasColumn('bookings', 'sgst_amount')) {
                $table->decimal('sgst_amount', 10, 2)->default(0.00)->after('cgst_amount');
            }
            if (! Schema::hasColumn('bookings', 'tax_amount')) {
                $table->decimal('tax_amount', 10, 2)->default(0.00)->after('sgst_amount');
            }
            if (! Schema::hasColumn('bookings', 'is_tax_inclusive')) {
                $table->boolean('is_tax_inclusive')->default(true)->after('tax_amount');
            }
        });
    }

    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table): void {
            $cols = array_values(array_filter([
                Schema::hasColumn('bookings', 'is_tax_inclusive') ? 'is_tax_inclusive' : null,
                Schema::hasColumn('bookings', 'tax_amount') ? 'tax_amount' : null,
                Schema::hasColumn('bookings', 'sgst_amount') ? 'sgst_amount' : null,
                Schema::hasColumn('bookings', 'cgst_amount') ? 'cgst_amount' : null,
                Schema::hasColumn('bookings', 'taxable_amount') ? 'taxable_amount' : null,
                Schema::hasColumn('bookings', 'sac_code') ? 'sac_code' : null,
                Schema::hasColumn('bookings', 'gst_rate') ? 'gst_rate' : null,
            ]));
            if ($cols !== []) {
                $table->dropColumn($cols);
            }
        });

        Schema::table('bike_models', function (Blueprint $table): void {
            $cols = array_values(array_filter([
                Schema::hasColumn('bike_models', 'sac_code') ? 'sac_code' : null,
                Schema::hasColumn('bike_models', 'gst_rate') ? 'gst_rate' : null,
                Schema::hasColumn('bike_models', 'engine_cc') ? 'engine_cc' : null,
            ]));
            if ($cols !== []) {
                $table->dropColumn($cols);
            }
        });
    }
};
