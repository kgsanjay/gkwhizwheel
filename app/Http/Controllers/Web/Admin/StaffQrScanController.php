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
use App\Models\ServiceBooking;
use App\Models\ServicePaymentReceipt;
use App\Models\SiteSetting;
use App\Models\User;
use App\Services\BikeBookingPayments;
use App\Services\BookingService;
use App\Services\PhonePeService;
use App\Services\QrCodeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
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
            'pendingPhonepe' => null,
            'lookupError' => null,
        ]);
    }

    /**
     * Display mobile-first QR scan & handover/return screen for a bike or service booking.
     */
    public function show(string $booking_reference, Request $request, QrCodeService $qrCodeService): Response
    {
        if ($request->has('signature') && ! $request->hasValidSignature()) {
            abort(403, 'Invalid or tampered booking QR signature.');
        }

        $resolved = $this->resolveAuthorizedBookingOrService($booking_reference, $request->user());
        if ($resolved instanceof ServiceBooking) {
            return $this->renderServiceBookingScan($resolved, $qrCodeService);
        }

        $booking = $resolved;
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
        $resolved = $this->resolveAuthorizedBookingOrService($booking, $request->user());
        if ($resolved instanceof ServiceBooking) {
            return $this->initiateServicePhonepeBalance($resolved, $phonePeService, $qrCodeService);
        }

        $bookingModel = $resolved;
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
        $resolved = $this->resolveAuthorizedBookingOrService($booking, $request->user());
        if ($resolved instanceof ServiceBooking) {
            return $this->servicePaymentStatus($resolved, $phonePeService);
        }

        $bookingModel = $resolved;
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
        $resolved = $this->resolveAuthorizedBookingOrService($booking, $request->user());
        if ($resolved instanceof ServiceBooking) {
            return $this->confirmServiceCashBalance($resolved, $request->user());
        }

        $bookingModel = $resolved;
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
     * Atomically settle remaining balance (Cash / UPI / Other), record physical DL check, and hand over bike or start service.
     */
    public function handover(string $booking_reference, Request $request, BookingService $bookingService): RedirectResponse
    {
        $resolved = $this->resolveAuthorizedBookingOrService($booking_reference, $request->user());
        if ($resolved instanceof ServiceBooking) {
            return $this->handoverServiceBooking($resolved, $request);
        }

        $booking = $resolved;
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
            'pickup_odometer' => ['nullable', 'integer', 'min:0'],
            'pickup_fuel_level' => ['nullable', 'string', 'in:Full,3/4,1/2,1/4,Reserve'],
            'helmets_issued' => ['nullable', 'integer', 'min:0', 'max:4'],
            'condition_photos' => ['nullable', 'array', 'max:4'],
            'condition_photos.*' => ['file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:10240'],
            'signature' => ['nullable', 'string'],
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
        $odometer = isset($validated['pickup_odometer'])
            ? (int) $validated['pickup_odometer']
            : (isset($validated['odometer_reading'])
                ? (int) $validated['odometer_reading']
                : (int) ($booking->bike?->odometer_reading ?? 0));
        $fuelLevel = $validated['pickup_fuel_level'] ?? 'Full';
        $helmetsIssued = isset($validated['helmets_issued']) ? (int) $validated['helmets_issued'] : 1;

        $handoverPhotos = [];
        if ($request->hasFile('condition_photos')) {
            foreach ($request->file('condition_photos') as $photoFile) {
                if ($photoFile instanceof \Illuminate\Http\UploadedFile) {
                    $storedPath = $photoFile->store("inspections/handover/{$booking->booking_reference}", 'public');
                    if ($storedPath) {
                        $handoverPhotos[] = '/storage/' . ltrim($storedPath, '/');
                    }
                }
            }
        }

        DB::transaction(function () use ($booking, $remainder, $validated, $staff, $bookingService, $odometer, $fuelLevel, $helmetsIssued, $handoverPhotos): void {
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

            $signaturePath = $bookingService->storeBase64Signature($validated['signature'] ?? null) ?? 'COUNTER_STAFF_QR_HANDOVER';

            $bookingService->markHandedOver(
                booking: $booking,
                odometerReading: $odometer,
                signaturePath: $signaturePath,
                notes: $validated['notes'] ?? null,
                photoPaths: $handoverPhotos,
                staffId: $staff->id
            );

            $breakdown = is_array($booking->price_breakdown_json) ? $booking->price_breakdown_json : [];
            $breakdown['payment_status'] = 'paid';
            $booking->update([
                'physical_dl_verified_at' => $booking->physical_dl_verified_at ?? now(),
                'handover_photos' => $handoverPhotos !== [] ? $handoverPhotos : ($booking->handover_photos ?? []),
                'pickup_odometer' => $odometer,
                'pickup_fuel_level' => $fuelLevel,
                'helmets_issued' => $helmetsIssued,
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
     * 1-tap Complete Return / Trip action.
     */
    public function completeReturn(string $booking_reference, Request $request, BookingService $bookingService): RedirectResponse
    {
        $resolved = $this->resolveAuthorizedBookingOrService($booking_reference, $request->user());
        if ($resolved instanceof ServiceBooking) {
            if (! in_array($resolved->status, ['confirmed', 'in_progress'], true)) {
                throw ValidationException::withMessages([
                    'booking' => ["Service booking must be confirmed or active to complete. Current status: '{$resolved->status}'."],
                ]);
            }
            $resolved->update(['status' => 'completed']);
            ActivityLog::create([
                'user_id' => $request->user()->id,
                'store_id' => $resolved->store_id,
                'action' => 'service_booking.qr_completed',
                'subject_type' => ServiceBooking::class,
                'subject_id' => $resolved->id,
            ]);

            return back()->with('success', "Service {$resolved->booking_number} marked completed!");
        }

        $booking = $resolved;
        if ($booking->status !== BookingStatus::HANDED_OVER) {
            throw ValidationException::withMessages([
                'booking' => ["Booking must be active ('handed_over') to complete return. Current status: '{$booking->status->value}'."],
            ]);
        }

        $validated = $request->validate([
            'odometer_reading' => ['nullable', 'integer', 'min:0'],
            'return_odometer' => ['nullable', 'integer', 'min:0'],
            'return_fuel_level' => ['nullable', 'string', 'in:Full,3/4,1/2,1/4,Reserve'],
            'late_fee' => ['nullable', 'numeric', 'min:0'],
            'damage_fee' => ['nullable', 'numeric', 'min:0'],
            'condition_photos' => ['nullable', 'array', 'max:4'],
            'condition_photos.*' => ['file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:10240'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $odometer = isset($validated['return_odometer'])
            ? (int) $validated['return_odometer']
            : (isset($validated['odometer_reading'])
                ? (int) $validated['odometer_reading']
                : (int) ($booking->bike?->odometer_reading ?? 0));

        $overdueHours = $booking->computeOverdueHours();
        $hourlyLateRate = (float) (SiteSetting::get('late_return_fee_per_hour') ?: 100);
        $lateFee = isset($validated['late_fee'])
            ? (float) $validated['late_fee']
            : ($overdueHours * $hourlyLateRate);
        $damageFee = (float) ($validated['damage_fee'] ?? 0.0);

        $returnPhotos = [];
        if ($request->hasFile('condition_photos')) {
            foreach ($request->file('condition_photos') as $photoFile) {
                if ($photoFile instanceof \Illuminate\Http\UploadedFile) {
                    $storedPath = $photoFile->store("inspections/return/{$booking->booking_reference}", 'public');
                    if ($storedPath) {
                        $returnPhotos[] = '/storage/' . ltrim($storedPath, '/');
                    }
                }
            }
        }

        $bookingService->markReturned(
            booking: $booking,
            odometerReading: $odometer,
            lateFee: $lateFee,
            damageFee: $damageFee,
            notes: $validated['notes'] ?? null,
            photoPaths: $returnPhotos,
            staffId: $request->user()->id,
            returnStoreId: $booking->return_store_id
        );

        $booking->update([
            'return_photos' => $returnPhotos !== [] ? $returnPhotos : ($booking->return_photos ?? []),
            'return_odometer' => $odometer,
            'return_fuel_level' => $validated['return_fuel_level'] ?? ($booking->pickup_fuel_level ?? 'Full'),
        ]);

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

    private function renderServiceBookingScan(ServiceBooking $sb, QrCodeService $qrCodeService): Response
    {
        $statusMap = [
            'pending_payment' => 'pending_payment',
            'pending' => 'pending_payment',
            'confirmed' => 'confirmed',
            'in_progress' => 'handed_over',
            'completed' => 'returned',
            'cancelled' => 'cancelled',
        ];
        $cachedTxn = Cache::get("service_phonepe_txn:{$sb->id}");

        return Inertia::render('Staff/ScanBooking', [
            'booking' => [
                'id' => $sb->booking_number,
                'is_service_booking' => true,
                'service_type' => $sb->service_type,
                'booking_reference' => $sb->booking_number,
                'status' => $statusMap[$sb->status] ?? $sb->status,
                'start_date' => $sb->start_datetime?->toIso8601String(),
                'end_date' => ($sb->end_datetime ?? $sb->start_datetime)?->toIso8601String(),
                'total_amount' => (float) $sb->total_amount,
                'paid_amount' => (float) $sb->advance_paid,
                'balance_due' => (float) $sb->balance_due,
                'bike' => [
                    'brand' => ucfirst(str_replace('_', ' ', (string) $sb->service_type)),
                    'model' => $sb->serviceItem?->name ?? 'Service Package',
                    'registration_number' => $sb->pickup_location ?: 'Hub Desk',
                ],
                'pickup_store' => [
                    'id' => $sb->store_id,
                    'name' => $sb->pickup_location ?: 'Coastal Hub',
                ],
                'user' => [
                    'name' => $sb->customer_name,
                    'phone' => $sb->customer_phone,
                    'email' => $sb->customer_email,
                ],
            ],
            'upiPayload' => null,
            'upiQrDataUri' => null,
            'upiId' => null,
            'pendingPhonepe' => is_array($cachedTxn) ? [
                'transaction_id' => $cachedTxn['txn_id'] ?? null,
                'redirect_url' => $cachedTxn['redirect_url'] ?? null,
                'qr_data_uri' => ! empty($cachedTxn['redirect_url']) ? $qrCodeService->generateDataUri((string) $cachedTxn['redirect_url']) : null,
            ] : null,
            'lookupError' => null,
        ]);
    }

    private function initiateServicePhonepeBalance(ServiceBooking $sb, PhonePeService $phonePeService, QrCodeService $qrCodeService): JsonResponse
    {
        $remaining = max(0.0, (float) $sb->balance_due);
        if ($remaining <= 0) {
            return response()->json([
                'success' => true,
                'already_paid' => true,
                'balance_due' => 0.0,
                'message' => 'Remaining balance is already settled.',
            ]);
        }

        $redirectUrl = route('staff.scan', ['booking_reference' => $sb->booking_number]);
        $result = $phonePeService->createServicePayment($sb, $remaining, $redirectUrl);
        if (! ($result['success'] ?? false)) {
            return response()->json(['success' => false, 'message' => $result['message'] ?? 'Unable to initialize PhonePe QR.'], 422);
        }

        $txnId = (string) $result['transaction_id'];
        $payUrl = (string) ($result['redirect_url'] ?? $redirectUrl);
        Cache::put("service_phonepe_txn:{$sb->id}", [
            'txn_id' => $txnId,
            'amount' => $remaining,
            'redirect_url' => $payUrl,
        ], now()->addHours(2));

        return response()->json([
            'success' => true,
            'transaction_id' => $txnId,
            'amount' => $remaining,
            'redirect_url' => $payUrl,
            'qr_data_uri' => $qrCodeService->generateDataUri($payUrl),
        ]);
    }

    private function servicePaymentStatus(ServiceBooking $sb, PhonePeService $phonePeService): JsonResponse
    {
        $remainder = max(0.0, (float) $sb->balance_due);
        $cached = Cache::get("service_phonepe_txn:{$sb->id}");
        $txnId = is_array($cached) ? (string) ($cached['txn_id'] ?? '') : '';
        $providerRef = null;

        if ($remainder > 0 && $txnId !== '') {
            $status = $phonePeService->checkPaymentStatus($txnId);
            if (($status['success'] ?? false) && ($status['code'] ?? '') === 'PAYMENT_SUCCESS') {
                $providerRef = (string) ($status['transaction_id'] ?: $txnId);
                $paidAmount = (float) ($status['amount'] ?? $cached['amount'] ?? $remainder);

                DB::transaction(function () use ($sb, $providerRef, $paidAmount): void {
                    $locked = ServiceBooking::whereKey($sb->id)->lockForUpdate()->firstOrFail();
                    if (! ServicePaymentReceipt::where('provider', 'phonepe')->where('payment_id', $providerRef)->exists()) {
                        ServicePaymentReceipt::create([
                            'service_booking_id' => $locked->id,
                            'provider' => 'phonepe',
                            'payment_id' => $providerRef,
                            'order_id' => $locked->booking_number,
                            'amount_paise' => (int) round($paidAmount * 100),
                        ]);
                        $newAdv = (float) $locked->advance_paid + $paidAmount;
                        $newBal = max(0.0, (float) $locked->total_amount - $newAdv);
                        $locked->update([
                            'advance_paid' => $newAdv,
                            'balance_due' => $newBal,
                            'payment_status' => $newBal <= 0 ? 'paid' : 'partial',
                            'payment_method' => 'upi',
                            'status' => $locked->status === 'pending' ? 'confirmed' : $locked->status,
                        ]);
                    }
                    Cache::forget("service_phonepe_txn:{$locked->id}");
                });

                $sb->refresh();
                $remainder = max(0.0, (float) $sb->balance_due);
            }
        }

        return response()->json([
            'success' => true,
            'paid_amount' => (float) $sb->advance_paid,
            'balance_due' => $remainder,
            'payment_status' => $remainder <= 0 ? 'paid' : $sb->payment_status,
            'auto_verified' => $remainder <= 0,
            'provider_reference' => $providerRef,
        ]);
    }

    private function confirmServiceCashBalance(ServiceBooking $sb, User $staff): JsonResponse
    {
        $remainder = max(0.0, (float) $sb->balance_due);
        if ($remainder > 0) {
            DB::transaction(function () use ($sb, $remainder, $staff): void {
                $locked = ServiceBooking::whereKey($sb->id)->lockForUpdate()->firstOrFail();
                ServicePaymentReceipt::create([
                    'service_booking_id' => $locked->id,
                    'provider' => 'cash',
                    'payment_id' => 'CASH-' . $locked->booking_number . '-' . Str::upper(Str::random(4)),
                    'order_id' => $locked->booking_number,
                    'amount_paise' => (int) round($remainder * 100),
                ]);
                $locked->update([
                    'advance_paid' => (float) $locked->total_amount,
                    'balance_due' => 0.0,
                    'payment_status' => 'paid',
                    'payment_method' => 'cash',
                ]);
                ActivityLog::create([
                    'user_id' => $staff->id,
                    'store_id' => $locked->store_id,
                    'action' => 'service_payment.cash_balance_collected',
                    'subject_type' => ServiceBooking::class,
                    'subject_id' => $locked->id,
                    'new_values' => ['amount' => $remainder, 'collected_by' => $staff->id],
                ]);
            });
            $sb->refresh();
        }

        return response()->json([
            'success' => true,
            'paid_amount' => (float) $sb->advance_paid,
            'balance_due' => 0.0,
            'payment_status' => 'paid',
            'message' => 'Cash payment recorded and balance settled.',
        ]);
    }

    private function handoverServiceBooking(ServiceBooking $sb, Request $request): RedirectResponse
    {
        if (! in_array($sb->status, ['confirmed', 'pending'], true)) {
            throw ValidationException::withMessages([
                'booking' => ["Service booking must be confirmed before starting. Current status: '{$sb->status}'."],
            ]);
        }

        $validated = $request->validate([
            'physical_dl_verified' => ['required', 'accepted'],
        ]);

        $sb->update(['status' => 'in_progress']);
        ActivityLog::create([
            'user_id' => $request->user()->id,
            'store_id' => $sb->store_id,
            'action' => 'service_booking.qr_started',
            'subject_type' => ServiceBooking::class,
            'subject_id' => $sb->id,
        ]);

        return back()->with('success', "Service {$sb->booking_number} verified and started!");
    }

    private function resolveAuthorizedBookingOrService(int|string $idOrRef, ?User $staff): Booking|ServiceBooking
    {
        abort_unless($staff !== null && $staff->isStaffOrAdmin(), 403, 'Staff or admin access required.');

        $ref = trim((string) $idOrRef);
        $booking = Booking::with(['bike.category', 'items.bike.category', 'items.bikeModel', 'pickupStore', 'returnStore', 'pickupPoint', 'returnPoint', 'payments', 'user'])
            ->where(function ($q) use ($ref): void {
                if (is_numeric($ref)) {
                    $q->where('id', (int) $ref)->orWhere('booking_reference', $ref);
                } else {
                    $q->where('booking_reference', $ref);
                }
            })
            ->first();

        if ($booking) {
            if ($staff->role !== UserRole::SUPER_ADMIN) {
                $storeIds = $staff->accessibleStoreIds();
                $inBranch = in_array((int) $booking->pickup_store_id, $storeIds, true)
                    || in_array((int) $booking->return_store_id, $storeIds, true);
                abort_unless($inBranch, 403, 'This booking belongs to another branch.');
            }

            return $booking;
        }

        $sb = ServiceBooking::with(['serviceItem'])->where('booking_number', $ref)->firstOrFail();
        if ($staff->role !== UserRole::SUPER_ADMIN) {
            $storeIds = $staff->accessibleStoreIds();
            if ($sb->store_id !== null) {
                abort_unless(in_array((int) $sb->store_id, $storeIds, true), 403, 'This service booking belongs to another branch.');
            }
        }

        return $sb;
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
