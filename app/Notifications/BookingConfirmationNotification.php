<?php

declare(strict_types=1);

namespace App\Notifications;

use App\Models\Booking;
use App\Notifications\Concerns\LogsNotification;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class BookingConfirmationNotification extends Notification implements ShouldQueue
{
    use LogsNotification;
    use Queueable;

    public function __construct(
        public readonly Booking $booking
    ) {
        $this->afterCommit();
    }

    public function template(): string
    {
        return 'booking_confirmation';
    }

    public function bookingId(): ?int
    {
        return (int) $this->booking->id;
    }

    /**
     * Get the WhatsApp representation of the notification.
     */
    public function toWhatsApp(object $notifiable): \App\Notifications\Messages\WhatsAppMessage
    {
        $bikeName = trim(($this->booking->bike?->brand ?? '').' '.($this->booking->bike?->model_name ?? 'Bike'));
        $pickupStore = $this->booking->pickupStore?->name ?? 'Pickup Store';
        $pickupPoint = $this->booking->pickupPoint?->name;
        $customSpot = $this->booking->pickup_location_details;
        $pickupSpot = $customSpot
            ? ($pickupPoint ? "{$pickupPoint}: {$customSpot}" : $customSpot)
            : ($pickupPoint ?: $pickupStore);
        $mapsUrl = $this->booking->custom_pickup_maps_url
            ?: $this->booking->pickupPoint?->google_maps_url
            ?: $this->booking->pickupStore?->google_maps_url
            ?: '';
        $breakdown = is_array($this->booking->price_breakdown_json) ? $this->booking->price_breakdown_json : [];
        $pickupTime = (string) ($breakdown['pickup_time'] ?? '09:00');
        $startDate = $this->booking->start_date ? \Carbon\Carbon::parse($this->booking->start_date)->toFormattedDateString() : '';

        return \App\Notifications\Messages\WhatsAppMessage::create('booking_confirmation')
            ->parameters([
                $notifiable->name ?? 'Customer',
                $this->booking->booking_reference,
                $bikeName,
                trim("{$pickupSpot} ({$startDate} {$pickupTime})".($mapsUrl ? " • {$mapsUrl}" : '')),
                '₹'.number_format((float) $this->booking->total_amount, 2),
            ])
            ->buttonUrl(route('bookings.confirmation', $this->booking->id))
            ->documentUrl(route('bookings.qr', $this->booking->id));
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(object $notifiable): MailMessage
    {
        $bikeName = trim(($this->booking->bike?->brand ?? '').' '.($this->booking->bike?->model_name ?? 'Bike'));
        $regNumber = $this->booking->bike?->registration_number ? " ({$this->booking->bike->registration_number})" : '';
        $pickupStore = $this->booking->pickupStore?->name ?? 'Pickup Store';
        $returnStore = $this->booking->returnStore?->name ?? 'Return Store';
        $startDate = $this->booking->start_date ? \Carbon\Carbon::parse($this->booking->start_date)->toFormattedDateString() : '';
        $endDate = $this->booking->end_date ? \Carbon\Carbon::parse($this->booking->end_date)->toFormattedDateString() : '';

        $qrPng = app(\App\Services\QrCodeService::class)->generatePng(\Illuminate\Support\Facades\URL::signedRoute('staff.scan', ['booking_reference' => $this->booking->booking_reference]));

        return (new MailMessage())
            ->subject("Booking Confirmed & Express Check-In Pass - {$this->booking->booking_reference}")
            ->greeting("Hello {$notifiable->name},")
            ->line('Your bike rental booking has been confirmed successfully!')
            ->line("Booking Reference: {$this->booking->booking_reference}")
            ->line("Vehicle: {$bikeName}{$regNumber}")
            ->line("Pickup Location: {$pickupStore} ({$startDate})")
            ->line("Return Location: {$returnStore} ({$endDate})")
            ->line('Total Charged (Advance + Deposit): ₹'.number_format((float) $this->booking->total_amount, 2))
            ->line('Your Express Check-In QR Pass is attached to this email. Show it on your mobile screen at the hub desk for instant vehicle key handover — no printing required!')
            ->action('View Booking & Live QR Code', route('bookings.confirmation', $this->booking->id))
            ->attachData($qrPng, "checkin-qr-{$this->booking->booking_reference}.png", [
                'mime' => 'image/png',
            ])
            ->line('Thank you for choosing GK WhizWheel! Please carry your valid Driving License at pickup time.');
    }

    /**
     * Get the Expo Push representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toExpoPush(object $notifiable): array
    {
        $bikeName = trim(($this->booking->bike?->brand ?? '').' '.($this->booking->bike?->model_name ?? 'Bike'));
        $pickupStore = $this->booking->pickupStore?->name ?? 'Honnavar Station Hub';

        return [
            'title' => 'Booking Confirmed! 🛵',
            'body' => "Reservation #{$this->booking->booking_reference} for {$bikeName} at {$pickupStore} is confirmed.",
            'data' => [
                'type' => 'booking_confirmation',
                'booking_id' => (int) $this->booking->id,
                'booking_reference' => $this->booking->booking_reference,
            ],
            'options' => [
                'sound' => 'default',
                'badge' => 1,
            ],
        ];
    }
}
