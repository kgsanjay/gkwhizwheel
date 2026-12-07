<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Enums\BookingStatus;
use App\Models\Booking;
use App\Services\StaffWebPushService;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;

class NotifyOverdueRentalsPush extends Command
{
    protected $signature = 'bookings:notify-overdue-push';

    protected $description = 'Send Web Push alerts to branch staff for handed-over rentals 30+ minutes past scheduled return';

    public function handle(StaffWebPushService $pushService): int
    {
        $now = now();
        $sent = 0;

        Booking::query()
            ->where('status', BookingStatus::HANDED_OVER)
            ->whereDate('end_date', '<=', $now->toDateString())
            ->with(['user', 'returnStore', 'pickupStore', 'bike.bikeModel'])
            ->chunkById(100, function ($bookings) use ($now, $pushService, &$sent): void {
                foreach ($bookings as $booking) {
                    $breakdown = is_array($booking->price_breakdown_json) ? $booking->price_breakdown_json : [];
                    $returnTime = (string) ($breakdown['return_time'] ?? '08:00');
                    $endDateStr = $booking->end_date instanceof Carbon
                        ? $booking->end_date->toDateString()
                        : substr((string) $booking->end_date, 0, 10);

                    $scheduledReturn = Carbon::parse("{$endDateStr} {$returnTime}");
                    $minutesOverdue = (int) $scheduledReturn->diffInMinutes($now, false);

                    if ($minutesOverdue < 30) {
                        continue;
                    }

                    $dedupeKey = "overdue_push_sent:{$booking->id}";
                    if (! Cache::add($dedupeKey, true, now()->addHours(6))) {
                        continue;
                    }

                    $sent += $pushService->notifyOverdueRental($booking, $minutesOverdue);
                }
            });

        $this->info("Dispatched {$sent} overdue rental push notification(s).");

        return self::SUCCESS;
    }
}
