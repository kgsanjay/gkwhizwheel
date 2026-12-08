<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('integration_logs')) {
            Schema::create('integration_logs', function (Blueprint $table): void {
                $table->id();
                $table->string('channel', 32)->index(); // phonepe | whatsapp | webpush
                $table->string('direction', 16)->index(); // inbound | outbound
                $table->string('reference_id', 120)->nullable()->index();
                $table->string('endpoint', 255)->nullable();
                $table->unsignedSmallInteger('http_status')->nullable();
                $table->string('status', 16)->index(); // success | failed
                $table->json('payload')->nullable();
                $table->text('error_message')->nullable();
                $table->unsignedInteger('duration_ms')->nullable();
                $table->timestamp('created_at')->useCurrent()->index();
            });
        }

        if (! Schema::hasTable('security_logs')) {
            Schema::create('security_logs', function (Blueprint $table): void {
                $table->id();
                $table->string('event_type', 48)->index(); // failed_login | mpin_failed | mpin_lockout | otp_rate_limit | session_revoked
                $table->unsignedBigInteger('user_id')->nullable()->index();
                $table->string('identifier', 191)->nullable()->index();
                $table->string('role', 32)->nullable();
                $table->string('ip_address', 45)->nullable();
                $table->text('user_agent')->nullable();
                $table->json('details')->nullable();
                $table->timestamp('resolved_at')->nullable();
                $table->timestamp('created_at')->useCurrent()->index();
            });
        }

        if (! Schema::hasTable('slow_query_logs')) {
            Schema::create('slow_query_logs', function (Blueprint $table): void {
                $table->id();
                $table->text('sql');
                $table->float('time_ms');
                $table->string('route', 255)->nullable();
                $table->timestamp('created_at')->useCurrent()->index();
            });
        }

        if (! Schema::hasTable('client_error_logs')) {
            Schema::create('client_error_logs', function (Blueprint $table): void {
                $table->id();
                $table->string('message', 500);
                $table->text('stack')->nullable();
                $table->string('url', 500)->nullable();
                $table->text('user_agent')->nullable();
                $table->unsignedBigInteger('user_id')->nullable()->index();
                $table->string('ip_address', 45)->nullable();
                $table->unsignedInteger('occurrences')->default(1);
                $table->timestamp('last_seen_at')->useCurrent()->index();
                $table->timestamp('created_at')->useCurrent();
            });
        }

        if (! Schema::hasTable('scheduled_task_runs')) {
            Schema::create('scheduled_task_runs', function (Blueprint $table): void {
                $table->id();
                $table->string('command', 191)->index();
                $table->string('status', 16)->index(); // success | failed
                $table->text('output')->nullable();
                $table->unsignedInteger('duration_ms')->nullable();
                $table->timestamp('ran_at')->useCurrent()->index();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('scheduled_task_runs');
        Schema::dropIfExists('client_error_logs');
        Schema::dropIfExists('slow_query_logs');
        Schema::dropIfExists('security_logs');
        Schema::dropIfExists('integration_logs');
    }
};
