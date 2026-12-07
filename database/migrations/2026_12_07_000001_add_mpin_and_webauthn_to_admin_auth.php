<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            if (! Schema::hasColumn('users', 'mpin_hash')) {
                $table->string('mpin_hash')->nullable()->after('password');
            }
            if (! Schema::hasColumn('users', 'mpin_set_at')) {
                $table->timestamp('mpin_set_at')->nullable()->after('mpin_hash');
            }
            if (! Schema::hasColumn('users', 'mpin_attempts')) {
                $table->unsignedTinyInteger('mpin_attempts')->default(0)->after('mpin_set_at');
            }
            if (! Schema::hasColumn('users', 'mpin_locked_until')) {
                $table->timestamp('mpin_locked_until')->nullable()->after('mpin_attempts');
            }
        });

        if (! Schema::hasTable('staff_webauthn_credentials')) {
            Schema::create('staff_webauthn_credentials', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('credential_id', 255)->unique();
                $table->text('public_key');
                $table->string('device_name', 120)->default('Staff Device');
                $table->unsignedBigInteger('sign_count')->default(0);
                $table->timestamp('last_used_at')->nullable();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('staff_webauthn_credentials');

        Schema::table('users', function (Blueprint $table): void {
            foreach (['mpin_locked_until', 'mpin_attempts', 'mpin_set_at', 'mpin_hash'] as $col) {
                if (Schema::hasColumn('users', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
