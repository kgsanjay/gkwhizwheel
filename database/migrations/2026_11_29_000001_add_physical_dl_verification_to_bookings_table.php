<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('bookings', function (Blueprint $table): void {
            if (! Schema::hasColumn('bookings', 'physical_dl_verified_at')) {
                $table->timestamp('physical_dl_verified_at')->nullable()->after('agreement_signed_at');
            }
            if (! Schema::hasColumn('bookings', 'verified_by_user_id')) {
                $table->foreignId('verified_by_user_id')
                    ->nullable()
                    ->after('physical_dl_verified_at')
                    ->constrained('users')
                    ->nullOnDelete();
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table): void {
            if (Schema::hasColumn('bookings', 'verified_by_user_id')) {
                $table->dropConstrainedForeignId('verified_by_user_id');
            }
            if (Schema::hasColumn('bookings', 'physical_dl_verified_at')) {
                $table->dropColumn('physical_dl_verified_at');
            }
        });
    }
};
