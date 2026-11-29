<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web\Admin;

use App\Enums\BookingStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Enums\PaymentType;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Resources\BookingResource;
use App\Models\ActivityLog;
use App\Models\Booking;
use App\Models\Payment;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\BikeBookingPayments;
use App\Services\BookingService;
use App\Services\QrCodeService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class StaffQrScanController extends Controller
{
    /**
     * Quick lookup / QR camera scanner entry screen for staff.
     */
    public function index(Request $request): Response|RedirectResponse
    {
        $query = trim((string) $request->query('ref', ''));
        if ($query !== '') {
            $cleanRef = $this->extractReference($query);
            if ($cleanRef !== '') {
                return redirect()->route('staff.scan', ['booking_reference' => $cleanRef]);
            }
        }

        return Inertia::render('Staff/ScanBooking', [
            'booking' => null,
            'upiPayload' => null,
            'upiQrDataUri' => null,
            'upiId' => null,
            'lookupError' => null,
        ]);
    }

    /**
     * Display mobile-first QR scan & handover/return screen for a booking.
     */
    public function show(string $booking_reference, Request $request, QrCodeService $qrCodeService): Response
    {
        if ($request->has('signature') && ! $request->hasValidSignature()) {
            abort(403, 'Invalid or tampered booking QR signature.');
        }

        $booking = $this->resolveAuthorizedBooking($booking_reference, $request->user());
        $bookingData = (new BookingResource($booking))->resolve();

        $balanceDue = (float) ($bookingData['balance_due'] ?? 0);
        $settings = SiteSetting::getAllSettings();
        $storeSpecificKey = $booking->pickup_store_id ? "store_{$booking->pickup_store_id}_upi_id" : null;
        $upiId = trim((string) (($storeSpecificKey && ! empty($settings[$storeSpecificKey])) ? $settings[$storeSpecificKey] : ($settings['upi_id'] ?? 'gkwhizwheel@upi')));
        $merchantName = trim((string) ($settings['upi_merchant_name'] ?? 'G.K. WhizWheel'));

        $upiPayload = null;
        $upiQrDataUri = null;
        if ($balanceDue > 0 && $booking->status === BookingStatus::CONFIRMED) {
            $amountFormatted = number_format($balanceDue, 2, '.', '');
            $upiPayload = sprintf(
                'upi://pay?pa=%s&pn=%s&am=%s&tn=%s&cu=INR',
                rawurlencode($upiId),
                rawurlencode($merchantName),
                $amountFormatted,
                rawurlencode((string) $booking->booking_reference)
            );
            $upiQrDataUri = $qrCodeService->generateDataUri($upiPayload);
        }

        return Inertia::render('Staff/ScanBooking', [
            'booking' => $bookingData,
            'upiPayload' => $upiPayload,
            'upiQrDataUri' => $upiQrDataUri,
            'upiId' => $upiId,
            'lookupError' => null,
        ]);
    }

    /**
     * Atomically settle remaining balance (Cash / UPI / Other), record physical DL check, and hand over bike.
     */
    public function handover(string $booking_reference, Request $request, BookingService $bookingService): RedirectResponse
    {
        $booking = $this->resolveAuthorizedBooking($booking_reference, $request->user());

        if ($booking->status !== BookingStatus::CONFIRMED) {
            throw ValidationException::withMessages([
                'booking' => ["Booking must be in 'confirmed' status for handover. Current status: '{$booking->status->value}'."],
            ]);
        }

        $validated = $request->validate([
            'physical_dl_verified' => ['required', 'accepted'],
            'payment_method' => ['nullable', 'string', 'in:cash,upi,other,card'],
            'payment_reference' => ['nullable', 'string', 'max:120'],
            'notes' => ['nullable', 'string', 'max:500'],
            'odometer_reading' => ['nullable', 'integer', 'min:0'],
        ], [
            'physical_dl_verified.accepted' => 'Please confirm the original Driving Licence was physically verified at the desk.',
        ]);

        $remainder = BikeBookingPayments::remainder($booking);
        if ($remainder > 0 && empty($validated['payment_method'])) {
            throw ValidationException::withMessages([
                'payment_method' => ['Please select Cash, UPI, or Other to settle the remaining balance.'],
            ]);
        }

        $staff = $request->user();
        $odometer = isset($validated['odometer_reading'])
            ? (int) $validated['odometer_reading']
            : (int) ($booking->bike?->odometer_reading ?? 0);

        DB::transaction(function () use ($booking, $remainder, $validated, $staff, $bookingService, $odometer): void {
            if ($remainder > 0) {
                $rawMethod = (string) $validated['payment_method'];
                $method = match ($rawMethod) {
                    'upi' => PaymentMethod::PHONEPE,
                    'other', 'card' => PaymentMethod::CARD_POS,
                    default => PaymentMethod::CASH,
                };

                $ref = trim((string) ($validated['payment_reference'] ?? ''));
                $notePrefix = match ($rawMethod) {
                    'upi' => 'UPI settlement at hub QR handover',
                    'other', 'card' => 'Other/POS settlement at hub QR handover',
                    default => 'Cash collected at hub QR handover',
                };

                Payment::create([
                    'booking_id' => $booking->id,
                    'type' => PaymentType::ADVANCE,
                    'amount' => $remainder,
                    'method' => $method,
                    'gateway_reference' => $ref !== '' ? $ref : null,
                    'status' => PaymentStatus::SUCCESS,
                    'collected_by' => $staff->id,
                    'notes' => trim($notePrefix . (! empty($validated['notes']) ? " | {$validated['notes']}" : '')),
                ]);
            }

            $bookingService->markHandedOver(
                booking: $booking,
                odometerReading: $odometer,
                signaturePath: 'COUNTER_STAFF_QR_HANDOVER',
                notes: $validated['notes'] ?? null,
                photoPaths: [],
                staffId: $staff->id
            );

            $breakdown = is_array($booking->price_breakdown_json) ? $booking->price_breakdown_json : [];
            $breakdown['payment_status'] = 'paid';
            $booking->update([
                'physical_dl_verified_at' => $booking->physical_dl_verified_at ?? now(),
                'verified_by_user_id' => $booking->verified_by_user_id ?? $staff->id,
                'price_breakdown_json' => $breakdown,
            ]);

            ActivityLog::create([
                'user_id' => $staff->id,
                'store_id' => $booking->pickup_store_id,
                'action' => 'booking.qr_handover',
                'subject_type' => Booking::class,
                'subject_id' => $booking->id,
                'new_values' => [
                    'booking_reference' => $booking->booking_reference,
                    'balance_settled' => $remainder,
                    'payment_method' => $remainder > 0 ? ($validated['payment_method'] ?? 'cash') : 'already_paid',
                    'physical_dl_verified_at' => now()->toIso8601String(),
                ],
            ]);
        });

        return back()->with('success', "DL verified, payment settled, and {$booking->booking_reference} handed over!");
    }

    /**
     * 1-tap Complete Return action when the bike comes back to the hub.
     */
    public function completeReturn(string $booking_reference, Request $request, BookingService $bookingService): RedirectResponse
    {
        $booking = $this->resolveAuthorizedBooking($booking_reference, $request->user());

        if ($booking->status !== BookingStatus::HANDED_OVER) {
            throw ValidationException::withMessages([
                'booking' => ["Booking must be active ('handed_over') to complete return. Current status: '{$booking->status->value}'."],
            ]);
        }

        $validated = $request->validate([
            'odometer_reading' => ['nullable', 'integer', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $odometer = isset($validated['odometer_reading'])
            ? (int) $validated['odometer_reading']
            : (int) ($booking->bike?->odometer_reading ?? 0);

        $bookingService->markReturned(
            booking: $booking,
            odometerReading: $odometer,
            lateFee: 0.0,
            damageFee: 0.0,
            notes: $validated['notes'] ?? null,
            photoPaths: [],
            staffId: $request->user()->id,
            returnStoreId: $booking->return_store_id
        );

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'store_id' => $booking->return_store_id ?? $booking->pickup_store_id,
            'action' => 'booking.qr_return',
            'subject_type' => Booking::class,
            'subject_id' => $booking->id,
            'new_values' => [
                'booking_reference' => $booking->booking_reference,
                'status' => BookingStatus::RETURNED->value,
            ],
        ]);

        return back()->with('success', "Return completed for {$booking->booking_reference}. Bike is now available.");
    }

    private function resolveAuthorizedBooking(string $bookingReference, ?User $staff): Booking
    {
        abort_unless($staff !== null && $staff->isStaffOrAdmin(), 403, 'Staff or admin access required.');

        $booking = Booking::with(['bike.category', 'pickupStore', 'returnStore', 'payments', 'user'])
            ->where('booking_reference', trim($bookingReference))
            ->firstOrFail();

        if ($staff->role !== UserRole::SUPER_ADMIN) {
            $storeIds = $staff->accessibleStoreIds();
            $inBranch = in_array((int) $booking->pickup_store_id, $storeIds, true)
                || in_array((int) $booking->return_store_id, $storeIds, true);
            abort_unless($inBranch, 403, 'This booking belongs to another branch.');
        }

        return $booking;
    }

    private function extractReference(string $raw): string
    {
        $trimmed = trim(ltrim($raw, '#'));
        if (preg_match('/staff\/scan\/([A-Za-z0-9\-_]+)/', $trimmed, $m)) {
            return $m[1];
        }
        if (preg_match('/(?:bookings\/|booking=)([A-Za-z0-9\-_]+)/', $trimmed, $m)) {
            return $m[1];
        }

        return $trimmed;
    }
}
