<?php

declare(strict_types=1);

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('bookings:release-expired-holds')->everyMinute();
Schedule::command('services:release-expired-holds')->everyMinute();
Schedule::command('bookings:send-reminders')->hourly();
Schedule::command('bookings:notify-overdue-push')->everyTenMinutes();
Schedule::command('bikes:check-document-expiry')->dailyAt('06:00');
Schedule::command('backup:clean')->dailyAt('01:00');
Schedule::command('backup:run --only-db')->dailyAt('01:30');

Schedule::call(function (): void {
    $startedAt = microtime(true);
    $timestamp = now()->toIso8601String();
    \Illuminate\Support\Facades\Cache::put('system:scheduler_heartbeat', $timestamp, now()->addHours(24));
    if (\Illuminate\Support\Facades\Schema::hasTable('site_settings')) {
        \App\Models\SiteSetting::updateOrCreate(
            ['key' => 'scheduler_last_heartbeat_at'],
            ['value' => $timestamp, 'group' => 'system']
        );
        \Illuminate\Support\Facades\Cache::forget('site_settings_all');
    }
    if (\Illuminate\Support\Facades\Schema::hasTable('web_vitals_metrics')) {
        \App\Models\WebVitalMetric::where('recorded_at', '<', now()->subDays(14))->delete();
    }
    if (\Illuminate\Support\Facades\Schema::hasTable('slow_query_logs')) {
        \App\Models\SlowQueryLog::where('created_at', '<', now()->subDays(7))->delete();
    }
    \App\Models\ScheduledTaskRun::record(
        command: 'system:scheduler-heartbeat',
        status: 'success',
        output: 'Heartbeat refreshed & telemetry pruned',
        durationMs: (int) round((microtime(true) - $startedAt) * 1000)
    );
})->everyMinute()->name('system:scheduler-heartbeat');
