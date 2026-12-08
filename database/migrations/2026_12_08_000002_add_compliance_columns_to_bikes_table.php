<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('bikes', function (Blueprint $table): void {
            if (! Schema::hasColumn('bikes', 'insurance_expiry')) {
                $table->date('insurance_expiry')->nullable()->after('next_service_due_date');
            }
            if (! Schema::hasColumn('bikes', 'puc_expiry')) {
                $table->date('puc_expiry')->nullable()->after('insurance_expiry');
            }
            if (! Schema::hasColumn('bikes', 'last_service_km')) {
                $table->unsignedInteger('last_service_km')->nullable()->after('puc_expiry');
            }
            if (! Schema::hasColumn('bikes', 'next_service_km')) {
                $table->unsignedInteger('next_service_km')->nullable()->after('last_service_km');
            }
        });
    }

    public function down(): void
    {
        Schema::table('bikes', function (Blueprint $table): void {
            $cols = array_filter([
                'insurance_expiry',
                'puc_expiry',
                'last_service_km',
                'next_service_km',
            ], fn (string $col): bool => Schema::hasColumn('bikes', $col));

            if ($cols !== []) {
                $table->dropColumn($cols);
            }
        });
    }
};
