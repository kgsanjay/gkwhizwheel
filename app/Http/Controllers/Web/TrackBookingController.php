<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Services\QrCodeService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\URL;
use Inertia\Inertia;
use Inertia\Response;

class TrackBookingController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Bookings/TrackBooking', [
            'pass' => null,
            'lookupError' => null,
        ]);
    }

    public function lookup(Request $request, QrCodeService $qrCodeService): Response
    {
        $validated = $request->validate([
            'mode' => ['required', 'in:reference,mobile'],
            'booking_reference' => ['nullable', 'required_if:mode,reference', 'string', 'max:32'],
            'mobile' => ['nullable', 'required_if:mode,mobile', 'string', 'max:20'],
            'pickup_date' => ['nullable', 'required_if:mode,mobile', 'date'],
        ]);

        $query = Booking::query()->with(['bike.bikeModel', 'pickupStore', 'pickupPoint', 'user']);

        if ($validated['mode'] === 'reference') {
            $ref = strtoupper(trim((string) $validated['booking_reference']));
            $booking = $query->whereRaw('UPPER(booking_reference) = ?', [$ref])->first();
        } else {
            $digits = preg_replace('/\D/', '', (string) $validated['mobile']);
            $tenDigits = strlen($digits) > 10 ? substr($digits, -10) : $digits;

            if (strlen($tenDigits) !== 10) {
                return Inertia::render('Bookings/TrackBooking', [
                    'pass' => null,
                    'lookupError' => 'Please enter a valid 10-digit mobile number.',
                ]);
            }

            $booking = $query
                ->whereDate('start_date', $validated['pickup_date'])
                ->whereHas('user', fn ($q) => $q->where('phone', 'like', '%' . $tenDigits))
                ->latest('id')
                ->first();
        }

        if (! $booking) {
            return Inertia::render('Bookings/TrackBooking', [
                'pass' => null,
                'lookupError' => 'No matching booking was found. Please verify your Booking Reference or Mobile Number + Pickup Date.',
            ]);
        }

        $qrDataUri = $qrCodeService->generateDataUri(
            URL::signedRoute('staff.scan', ['booking_reference' => $booking->booking_reference])
        );

        $breakdown = is_array($booking->price_breakdown_json) ? $booking->price_breakdown_json : [];
        $bike = $booking->bike;
        $vehicleName = trim(($bike?->brand ?? '') . ' ' . ($bike?->model_name ?? $bike?->name ?? 'Rental Vehicle')) ?: 'Two-Wheeler Rental';
        $pickupHubName = $booking->pickupStore?->name ?? 'G.K. WhizWheel Hub';
        $pickupMapsUrl = $booking->custom_pickup_maps_url
            ?: $booking->pickupPoint?->google_maps_url
            ?: $booking->pickupStore?->google_maps_url;
        $pickupLocationLabel = $booking->custom_pickup_location
            ?: $booking->pickupPoint?->name
            ?: $pickupHubName;

        return Inertia::render('Bookings/TrackBooking', [
            'pass' => [
                'booking_reference' => $booking->booking_reference,
                'status' => $booking->status,
                'start_date' => optional($booking->start_date)->toDateString() ?? (string) $booking->start_date,
                'end_date' => optional($booking->end_date)->toDateString() ?? (string) $booking->end_date,
                'pickup_time' => $breakdown['pickup_time'] ?? '09:00',
                'return_time' => $breakdown['return_time'] ?? '08:00',
                'vehicle_name' => $vehicleName,
                'pickup_hub_name' => $pickupHubName,
                'pickup_location_label' => $pickupLocationLabel,
                'pickup_maps_url' => $pickupMapsUrl,
                'qr_data_uri' => $qrDataUri,
                'pass_url' => route('bookings.confirmation', $booking->id),
            ],
            'lookupError' => null,
        ]);
    }
}
