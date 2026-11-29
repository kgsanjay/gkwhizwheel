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
use App\Services\PhonePeService;
use App\Services\QrCodeService;
use Illuminate\Http\JsonResponse;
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
            'pendingPhonepe' => ! empty($booking->price_breakdown_json['balance_phonepe_transaction_id']) ? [
                'transaction_id' => $booking->price_breakdown_json['balance_phonepe_transaction_id'],
                'redirect_url' => $booking->price_breakdown_json['balance_phonepe_redirect_url'] ?? null,
                'qr_data_uri' => ! empty($booking->price_breakdown_json['balance_phonepe_redirect_url'])
                    ? $qrCodeService->generateDataUri((string) $booking->price_breakdown_json['balance_phonepe_redirect_url'])
                    : null,
            ] : null,
            'lookupError' => null,
        ]);
    }

    /**
     * Initiate a dynamic PhonePe balance payment QR / session for the remaining balance.
     */
    public function initiatePhonepeBalance(
        int|string $booking,
        Request $request,
        PhonePeService $phonePeService,
        QrCodeService $qrCodeService
    ): JsonResponse {
        $bookingModel = $this->resolveAuthorizedBookingByIdOrRef($booking, $request->user());

        $remainingBalance = BikeBookingPayments::remainder($bookingModel);
        if ($remainingBalance <= 0) {
            return response()->json([
                'success' => true,
                'already_paid' => true,
                'balance_due' => 0.0,
                'message' => 'Remaining balance is already settled.',
            ]);
        }

        $merchantTransactionId = 'BAL-' . $bookingModel->id . '-' . time();
        $redirectUrl = route('staff.scan', ['booking_reference' => $bookingModel->booking_reference]);
        $result = $phonePeService->createDeskBalancePayment($bookingModel, $remainingBalance, $merchantTransactionId, $redirectUrl);

        if (! ($result['success'] ?? false)) {
            return response()->json([
                'success' => false,
                'message' => $result['message'] ?? 'Unable to initialize PhonePe balance QR.',
            ], 422);
        }

        $payUrl = (string) ($result['redirect_url'] ?? $redirectUrl);
        $qrDataUri = $qrCodeService->generateDataUri($payUrl);

        DB::transaction(function () use ($bookingModel, $remainingBalance, $merchantTransactionId, $payUrl, $request): void {
            $locked = Booking::whereKey($bookingModel->id)->lockForUpdate()->firstOrFail();

            Payment::create([
                'booking_id' => $locked->id,
                'type' => PaymentType::ADVANCE,
                'amount' => $remainingBalance,
                'method' => PaymentMethod::PHONEPE,
                'gateway_reference' => $merchantTransactionId,
                'status' => PaymentStatus::PENDING,
                'collected_by' => $request->user()->id,
                'notes' => 'Staff desk PhonePe balance QR initiated',
            ]);

            $breakdown = is_array($locked->price_breakdown_json) ? $locked->price_breakdown_json : [];
            $breakdown['balance_phonepe_transaction_id'] = $merchantTransactionId;
            $breakdown['balance_phonepe_amount'] = $remainingBalance;
            $breakdown['balance_phonepe_redirect_url'] = $payUrl;
            $locked->update(['price_breakdown_json' => $breakdown]);
        });

        return response()->json([
            'success' => true,
            'transaction_id' => $merchantTransactionId,
            'amount' => $remainingBalance,
            'redirect_url' => $payUrl,
            'qr_data_uri' => $qrDataUri,
        ]);
    }

    /**
     * Poll booking payment status (with PhonePe Check Status API fallback if webhook hasn't arrived yet).
     */
    public function paymentStatus(int|string $booking, Request $request, PhonePeService $phonePeService): JsonResponse
    {
        $bookingModel = $this->resolveAuthorizedBookingByIdOrRef($booking, $request->user());
        $remainder = BikeBookingPayments::remainder($bookingModel);
        $breakdown = is_array($bookingModel->price_breakdown_json) ? $bookingModel->price_breakdown_json : [];
        $pendingTxnId = (string) ($breakdown['balance_phonepe_transaction_id'] ?? '');
        $providerRef = null;

        if ($remainder > 0 && $pendingTxnId !== '') {
            $status = $phonePeService->checkPaymentStatus($pendingTxnId);
            if (($status['success'] ?? false) && ($status['code'] ?? '') === 'PAYMENT_SUCCESS') {
                $providerRef = (string) ($status['transaction_id'] ?: $pendingTxnId);
                $paidAmount = (float) ($status['amount'] ?? $breakdown['balance_phonepe_amount'] ?? $remainder);

                DB::transaction(function () use ($bookingModel, $pendingTxnId, $providerRef, $paidAmount): void {
                    $locked = Booking::whereKey($bookingModel->id)->lockForUpdate()->firstOrFail();
                    $pendingPayment = Payment::where('booking_id', $locked->id)
                        ->where('gateway_reference', $pendingTxnId)
                        ->where('status', PaymentStatus::PENDING)
                        ->lockForUpdate()
                        ->first();

                    if ($pendingPayment) {
                        $pendingPayment->update([
                            'amount' => $paidAmount,
                            'gateway_reference' => $providerRef,
                            'status' => PaymentStatus::SUCCESS,
                            'notes' => 'PhonePe balance QR auto-verified via status check',
                        ]);
                    } else {
                        Payment::firstOrCreate(
                            ['gateway_reference' => $providerRef],
                            [
                                'booking_id' => $locked->id,
                                'type' => PaymentType::ADVANCE,
                                'amount' => $paidAmount,
                                'method' => PaymentMethod::PHONEPE,
                                'status' => PaymentStatus::SUCCESS,
                                'collected_by' => null,
                                'notes' => 'PhonePe balance QR auto-verified via status check',
                            ]
                        );
                    }

                    $b = is_array($locked->price_breakdown_json) ? $locked->price_breakdown_json : [];
                    $b['payment_status'] = 'paid';
                    $b['balance_due_on_pickup'] = 0;
                    unset($b['balance_phonepe_transaction_id'], $b['balance_phonepe_amount'], $b['balance_phonepe_redirect_url']);
                    $locked->update(['price_breakdown_json' => $b]);

                    ActivityLog::create([
                        'user_id' => $locked->user_id,
                        'store_id' => $locked->pickup_store_id,
                        'action' => 'payment.phonepe_balance_confirmed',
                        'subject_type' => Booking::class,
                        'subject_id' => $locked->id,
                        'new_values' => [
                            'merchant_transaction_id' => $pendingTxnId,
                            'gateway_reference' => $providerRef,
                            'amount' => $paidAmount,
                        ],
                    ]);
                });

                $bookingModel->refresh();
                $remainder = BikeBookingPayments::remainder($bookingModel);
            }
        }

        $paidTotal = (float) $bookingModel->payments()->where('status', PaymentStatus::SUCCESS)->sum('amount');

        return response()->json([
            'success' => true,
            'paid_amount' => $paidTotal,
            'balance_due' => $remainder,
            'payment_status' => $remainder <= 0 ? 'paid' : 'partial',
            'auto_verified' => $remainder <= 0,
            'provider_reference' => $providerRef,
        ]);
    }

    /**
     * Explicit manual Cash confirmation at hub desk under logged-in staff/admin ID.
     */
    public function confirmCashBalance(int|string $booking, Request $request): JsonResponse
    {
        $bookingModel = $this->resolveAuthorizedBookingByIdOrRef($booking, $request->user());
        $remainder = BikeBookingPayments::remainder($bookingModel);

        if ($remainder <= 0) {
            return response()->json([
                'success' => true,
                'paid_amount' => (float) $bookingModel->payments()->where('status', PaymentStatus::SUCCESS)->sum('amount'),
                'balance_due' => 0.0,
                'payment_status' => 'paid',
                'message' => 'Balance is already settled.',
            ]);
        }

        $staff = $request->user();
        DB::transaction(function () use ($bookingModel, $remainder, $staff): void {
            $locked = Booking::whereKey($bookingModel->id)->lockForUpdate()->firstOrFail();

            Payment::create([
                'booking_id' => $locked->id,
                'type' => PaymentType::ADVANCE,
                'amount' => $remainder,
                'method' => PaymentMethod::CASH,
                'status' => PaymentStatus::SUCCESS,
                'collected_by' => $staff->id,
                'notes' => 'Cash received at hub desk',
            ]);

            $b = is_array($locked->price_breakdown_json) ? $locked->price_breakdown_json : [];
            $b['payment_status'] = 'paid';
            $b['balance_due_on_pickup'] = 0;
            unset($b['balance_phonepe_transaction_id'], $b['balance_phonepe_amount'], $b['balance_phonepe_redirect_url']);
            $locked->update(['price_breakdown_json' => $b]);

            ActivityLog::create([
                'user_id' => $staff->id,
                'store_id' => $locked->pickup_store_id,
                'action' => 'payment.cash_balance_collected',
                'subject_type' => Booking::class,
                'subject_id' => $locked->id,
                'new_values' => [
                    'amount' => $remainder,
                    'collected_by' => $staff->id,
                ],
            ]);
        });

        $paidTotal = (float) $bookingModel->payments()->where('status', PaymentStatus::SUCCESS)->sum('amount');

        return response()->json([
            'success' => true,
            'paid_amount' => $paidTotal,
            'balance_due' => 0.0,
            'payment_status' => 'paid',
            'message' => 'Cash payment recorded and balance settled.',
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

    private function resolveAuthorizedBookingByIdOrRef(int|string $idOrRef, ?User $staff): Booking
    {
        abort_unless($staff !== null && $staff->isStaffOrAdmin(), 403, 'Staff or admin access required.');

        $booking = Booking::with(['bike.category', 'pickupStore', 'returnStore', 'payments', 'user'])
            ->where(function ($q) use ($idOrRef): void {
                if (is_numeric($idOrRef)) {
                    $q->where('id', (int) $idOrRef)->orWhere('booking_reference', (string) $idOrRef);
                } else {
                    $q->where('booking_reference', trim((string) $idOrRef));
                }
            })
            ->firstOrFail();

        if ($staff->role !== UserRole::SUPER_ADMIN) {
            $storeIds = $staff->accessibleStoreIds();
            $inBranch = in_array((int) $booking->pickup_store_id, $storeIds, true)
                || in_array((int) $booking->return_store_id, $storeIds, true);
            abort_unless($inBranch, 403, 'This booking belongs to another branch.');
        }

        return $booking;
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
