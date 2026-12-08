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
    \Illuminate\Support\Facades\Cache::put('system:scheduler_heartbeat', now()->toIso8601String(), now()->addHours(24));
    \App\Models\WebVitalMetric::where('recorded_at', '<', now()->subDays(14))->delete();
})->everyMinute()->name('system:scheduler-heartbeat');
