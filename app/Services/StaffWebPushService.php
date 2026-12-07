<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\Booking;
use App\Models\StaffPushSubscription;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Minishlink\WebPush\Subscription;
use Minishlink\WebPush\WebPush;

class StaffWebPushService
{
    /**
     * Send a Web Push notification to all active subscriptions owned by a specific user.
     */
    public function sendToUser(User $user, array $payload): int
    {
        $subscriptions = StaffPushSubscription::query()
            ->where('user_id', $user->id)
            ->get();

        return $this->dispatch($subscriptions, $payload);
    }

    /**
     * Send a Web Push notification to staff assigned to a branch plus Super Admins / Admins.
     */
    public function sendToBranchStaff(?int $branchId, array $payload): int
    {
        $subscriptions = StaffPushSubscription::query()
            ->whereHas('user', function ($query) use ($branchId): void {
                $query->where('status', UserStatus::ACTIVE->value)
                    ->whereIn('role', [
                        UserRole::SUPER_ADMIN->value,
                        UserRole::ADMIN->value,
                        UserRole::STORE_MANAGER->value,
                        UserRole::STAFF->value,
                    ]);

                if ($branchId !== null) {
                    $query->where(function ($sub) use ($branchId): void {
                        $sub->whereIn('role', [UserRole::SUPER_ADMIN->value, UserRole::ADMIN->value])
                            ->orWhereHas('stores', fn ($stores) => $stores->where('stores.id', $branchId));
                    });
                }
            })
            ->when($branchId !== null, function ($query) use ($branchId): void {
                $query->where(function ($sub) use ($branchId): void {
                    $sub->whereNull('branch_id')
                        ->orWhere('branch_id', $branchId)
                        ->orWhereHas('user', fn ($u) => $u->whereIn('role', [UserRole::SUPER_ADMIN->value, UserRole::ADMIN->value]));
                });
            })
            ->get();

        return $this->dispatch($subscriptions, $payload);
    }

    /**
     * Notify branch staff and admins when a booking is confirmed.
     */
    public function notifyConfirmedBooking(Booking $booking): int
    {
        $booking->loadMissing(['user', 'pickupStore', 'bikeModel', 'bike.bikeModel']);
        $vehicleName = $booking->bike?->bikeModel?->name
            ?? $booking->bikeModel?->name
            ?? 'Two-Wheeler';
        $branchName = $booking->pickupStore?->name ?? 'WhizWheel Hub';
        $customerName = $booking->user?->name ?? 'Customer';

        return $this->sendToBranchStaff($booking->pickup_store_id, [
            'title' => "New Booking Confirmed — #{$booking->booking_reference}",
            'body' => "{$customerName} booked {$vehicleName} at {$branchName}.",
            'url' => "/admin/bookings?search={$booking->booking_reference}",
            'tag' => "booking-confirmed-{$booking->id}",
        ]);
    }

    /**
     * Notify branch staff and admins when an active rental is 30+ minutes overdue.
     */
    public function notifyOverdueRental(Booking $booking, int $minutesOverdue): int
    {
        $booking->loadMissing(['user', 'returnStore', 'pickupStore', 'bike.bikeModel']);
        $branchId = $booking->return_store_id ?? $booking->pickup_store_id;
        $branchName = $booking->returnStore?->name ?? $booking->pickupStore?->name ?? 'WhizWheel Hub';
        $reg = $booking->bike?->registration_number ?? '';
        $customerName = $booking->user?->name ?? 'Rider';

        return $this->sendToBranchStaff($branchId, [
            'title' => "Overdue Rental ({$minutesOverdue}m) — #{$booking->booking_reference}",
            'body' => trim("{$customerName} {$reg} is {$minutesOverdue} mins overdue at {$branchName}."),
            'url' => "/admin/bookings?search={$booking->booking_reference}",
            'tag' => "booking-overdue-{$booking->id}",
        ]);
    }

    /**
     * Dispatch push notifications via minishlink/web-push and prune expired endpoints.
     *
     * @param  Collection<int, StaffPushSubscription>  $subscriptions
     */
    public function dispatch(Collection $subscriptions, array $payload): int
    {
        if ($subscriptions->isEmpty()) {
            return 0;
        }

        $publicKey = (string) config('services.webpush.public_key', '');
        $privateKey = (string) config('services.webpush.private_key', '');
        $subject = (string) config('services.webpush.subject', 'mailto:support@whizwheels.in');

        if ($publicKey === '' || $privateKey === '') {
            return 0;
        }

        try {
            $webPush = new WebPush([
                'VAPID' => [
                    'subject' => $subject,
                    'publicKey' => $publicKey,
                    'privateKey' => $privateKey,
                ],
            ]);

            $jsonPayload = json_encode([
                'title' => (string) ($payload['title'] ?? 'WhizWheel Ops Alert'),
                'body' => (string) ($payload['body'] ?? ''),
                'url' => (string) ($payload['url'] ?? '/admin/bookings'),
                'tag' => (string) ($payload['tag'] ?? 'whizwheel-ops'),
                'icon' => '/images/icons/icon-192x192.png',
                'badge' => '/images/icons/icon-192x192.png',
            ], JSON_THROW_ON_ERROR);

            $byEndpoint = [];
            foreach ($subscriptions as $sub) {
                $byEndpoint[$sub->endpoint] = $sub;
                $webPush->queueNotification(
                    Subscription::create([
                        'endpoint' => $sub->endpoint,
                        'publicKey' => $sub->public_key,
                        'authToken' => $sub->auth_token,
                    ]),
                    $jsonPayload
                );
            }

            $sentCount = 0;
            foreach ($webPush->flush() as $report) {
                if ($report->isSuccess()) {
                    $sentCount++;
                    continue;
                }

                if ($report->isSubscriptionExpired()) {
                    $endpoint = $report->getRequest()->getUri()->__toString();
                    if (isset($byEndpoint[$endpoint])) {
                        $byEndpoint[$endpoint]->delete();
                    }
                }
            }

            return $sentCount;
        } catch (\Throwable $e) {
            Log::warning('Staff Web Push dispatch failed', [
                'error' => $e->getMessage(),
            ]);
            return 0;
        }
    }
}
