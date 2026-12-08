<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('web_vitals_metrics', function (Blueprint $table): void {
            $table->id();
            $table->string('path', 255)->index();
            $table->string('device_type', 20)->default('desktop')->index(); // mobile | desktop
            $table->string('connection_type', 30)->nullable(); // 4g | 3g | 2g | slow-2g
            $table->float('lcp_ms')->nullable();
            $table->float('inp_ms')->nullable();
            $table->float('cls_score')->nullable();
            $table->float('ttfb_ms')->nullable();
            $table->timestamp('recorded_at')->useCurrent()->index();
        });

        Schema::create('admin_audit_logs', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('actor_name', 120);
            $table->string('actor_role', 40);
            $table->foreignId('store_id')->nullable()->constrained('stores')->nullOnDelete();
            $table->string('branch_name', 120)->nullable();
            $table->string('action', 120)->index();
            $table->string('subject_type', 160)->nullable();
            $table->unsignedBigInteger('subject_id')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->json('before_values')->nullable();
            $table->json('after_values')->nullable();
            $table->timestamp('created_at')->useCurrent()->index();
        });

        Schema::table('stores', function (Blueprint $table): void {
            if (! Schema::hasColumn('stores', 'accepting_online_bookings')) {
                $table->boolean('accepting_online_bookings')->default(true)->after('status');
            }
            if (! Schema::hasColumn('stores', 'booking_pause_notice')) {
                $table->string('booking_pause_notice', 500)->nullable()->after('accepting_online_bookings');
            }
        });
    }

    public function down(): void
    {
        Schema::table('stores', function (Blueprint $table): void {
            $cols = [];
            if (Schema::hasColumn('stores', 'booking_pause_notice')) {
                $cols[] = 'booking_pause_notice';
            }
            if (Schema::hasColumn('stores', 'accepting_online_bookings')) {
                $cols[] = 'accepting_online_bookings';
            }
            if ($cols !== []) {
                $table->dropColumn($cols);
            }
        });

        Schema::dropIfExists('admin_audit_logs');
        Schema::dropIfExists('web_vitals_metrics');
    }
};
