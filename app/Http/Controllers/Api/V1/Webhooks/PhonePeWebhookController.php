<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Webhooks;

use App\Enums\BookingStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Enums\PaymentType;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Booking;
use App\Models\Payment;
use App\Models\ServiceBooking;
use App\Models\ServicePaymentReceipt;
use App\Models\User;
use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Notifications\ServiceBookingConfirmedNotification;
use App\Notifications\ServiceManagerBookingAlertNotification;
use App\Notifications\ServicePaymentReceivedNotification;
use App\Services\BookingService;
use App\Services\BikeBookingPayments;
use App\Services\PhonePeService;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Notification;

class PhonePeWebhookController extends Controller
{
    /**
     * Handle incoming server-to-server PhonePe payment webhooks.
     * Validates X-VERIFY signature and flips booking to confirmed status.
     */
    public function handle(
        Request $request,
        PhonePeService $phonePeService,
        BookingService $bookingService
    ): JsonResponse {
        $signature = $request->header('X-VERIFY');
        $base64Response = (string) $request->input('response');

        if (! $phonePeService->verifyWebhookSignature($base64Response, $signature)) {
            \App\Models\IntegrationLog::record(
                channel: 'phonepe',
                direction: 'inbound',
                status: 'failed',
                endpoint: '/webhooks/phonepe',
                httpStatus: 400,
                errorMessage: 'Invalid webhook signature.'
            );

            return response()->json([
                'success' => false,
                'data' => null,
                'message' => 'Invalid webhook signature.',
                'errors' => null,
            ], 400);
        }

        $payload = $phonePeService->decodeWebhookResponse($base64Response);
        if ($payload === null) {
            \App\Models\IntegrationLog::record(
                channel: 'phonepe',
                direction: 'inbound',
                status: 'failed',
                endpoint: '/webhooks/phonepe',
                httpStatus: 400,
                errorMessage: 'Invalid webhook payload encoding.'
            );

            return response()->json([
                'success' => false,
                'data' => null,
                'message' => 'Invalid webhook payload encoding.',
                'errors' => null,
            ], 400);
        }

        $code = (string) ($payload['code'] ?? '');
        $merchantTxnRef = (string) ($payload['data']['merchantTransactionId'] ?? '');
        \App\Models\IntegrationLog::record(
            channel: 'phonepe',
            direction: 'inbound',
            status: $code === 'PAYMENT_SUCCESS' ? 'success' : 'failed',
            referenceId: $merchantTxnRef !== '' ? $merchantTxnRef : null,
            endpoint: '/webhooks/phonepe',
            httpStatus: 200,
            payload: is_array($payload) ? $payload : null,
            errorMessage: $code === 'PAYMENT_SUCCESS' ? null : "Webhook code: {$code}"
        );
        if ($code !== 'PAYMENT_SUCCESS') {
            return response()->json([
                'success' => true,
                'data' => null,
                'message' => 'Ignored payment status: '.$code,
            ]);
        }

        $data = $payload['data'] ?? [];
        $merchantTransactionId = (string) ($data['merchantTransactionId'] ?? '');
        $gatewayTransactionId = (string) ($data['transactionId'] ?? $merchantTransactionId);
        $amountPaise = (int) ($data['amount'] ?? 0);
        $amount = round($amountPaise / 100, 2);

        if (preg_match('/^TXN_SRV_(\d+)_/', $merchantTransactionId, $srvMatches)) {
            return $this->handleServiceBookingWebhook(
                (int) $srvMatches[1],
                $merchantTransactionId,
                $gatewayTransactionId,
                $amountPaise,
                $amount,
                $code
            );
        }

        try {
            return DB::transaction(function () use (
                $merchantTransactionId,
                $gatewayTransactionId,
                $amount,
                $code,
                $bookingService
            ) {
                $booking = null;
                if (preg_match('/^(?:TXN_BK_|BAL-)(\d+)[_-]/', $merchantTransactionId, $matches)) {
                    $booking = Booking::where('id', (int) $matches[1])->lockForUpdate()->first();
                }

                if (! $booking) {
                    $booking = Booking::where('price_breakdown_json->phonepe_transaction_id', $merchantTransactionId)
                        ->orWhere('price_breakdown_json->balance_phonepe_transaction_id', $merchantTransactionId)
                        ->lockForUpdate()
                        ->first();
                }

                if (! $booking) {
                    return response()->json([
                        'success' => false,
                        'data' => null,
                        'message' => 'Booking not found for PhonePe payment webhook.',
                        'errors' => null,
                    ], 404);
                }

                $breakdown = is_array($booking->price_breakdown_json) ? $booking->price_breakdown_json : [];
                $isInitialTxn = hash_equals((string) ($breakdown['phonepe_transaction_id'] ?? ''), $merchantTransactionId);
                $isBalanceTxn = ! $isInitialTxn && hash_equals((string) ($breakdown['balance_phonepe_transaction_id'] ?? ''), $merchantTransactionId);
                $expectedAmount = $isBalanceTxn
                    ? (float) ($breakdown['balance_phonepe_amount'] ?? BikeBookingPayments::remainder($booking))
                    : BikeBookingPayments::expectedGatewayAmount($booking);

                if ($gatewayTransactionId === '' || $merchantTransactionId === '' || (! $isInitialTxn && ! $isBalanceTxn) ||
                    (int) round($amount * 100) !== (int) round($expectedAmount * 100)) {
                    return response()->json(['success' => false, 'message' => 'Payment does not match the checkout transaction.'], 422);
                }

                // Idempotency: return 200 if already processed
                $existingPayment = Payment::where('gateway_reference', $gatewayTransactionId)->lockForUpdate()->first();
                if ($existingPayment && (int) $existingPayment->booking_id !== (int) $booking->id) {
                    return response()->json(['success' => false, 'message' => 'Payment reference belongs to another booking.'], 409);
                }
                if ($existingPayment && ($isBalanceTxn || $booking->status === BookingStatus::CONFIRMED)) {
                    return response()->json([
                        'success' => true,
                        'data' => [
                            'booking_id' => $booking->id,
                            'booking_reference' => $booking->booking_reference,
                            'status' => $booking->status->value,
                            'gateway_reference' => $gatewayTransactionId,
                        ],
                        'message' => 'Webhook already processed.',
                    ]);
                }

                // Record successful payment atomically (promote pending BAL-* row if present, else firstOrCreate)
                $pendingBalancePayment = $isBalanceTxn
                    ? Payment::where('booking_id', $booking->id)
                        ->where('gateway_reference', $merchantTransactionId)
                        ->where('status', PaymentStatus::PENDING)
                        ->lockForUpdate()
                        ->first()
                    : null;

                if ($pendingBalancePayment) {
                    $pendingBalancePayment->update([
                        'amount' => $amount,
                        'gateway_reference' => $gatewayTransactionId,
                        'status' => PaymentStatus::SUCCESS,
                        'notes' => 'PhonePe balance QR auto-verified via webhook',
                    ]);
                    $payment = $pendingBalancePayment;
                } else {
                    $payment = $existingPayment ?? Payment::firstOrCreate(
                        ['gateway_reference' => $gatewayTransactionId],
                        [
                            'booking_id' => $booking->id,
                            'type' => PaymentType::ADVANCE,
                            'amount' => $amount,
                            'method' => PaymentMethod::PHONEPE,
                            'status' => PaymentStatus::SUCCESS,
                            'collected_by' => null,
                            'notes' => $isBalanceTxn
                                ? 'PhonePe online remaining rental balance payment via webhook'
                                : 'PhonePe online bike rental '.(($breakdown['checkout_payment_option'] ?? 'full') === 'advance' ? 'advance' : 'full').' payment via webhook',
                        ]
                    );
                }

                if ($isBalanceTxn) {
                    $remaining = BikeBookingPayments::remainder($booking);
                    $breakdown['balance_due_on_pickup'] = $remaining;
                    if ($remaining <= 0) {
                        $breakdown['payment_status'] = 'paid';
                    }
                    unset($breakdown['balance_phonepe_transaction_id'], $breakdown['balance_phonepe_amount'], $breakdown['balance_phonepe_redirect_url']);
                    $booking->update(['price_breakdown_json' => $breakdown]);

                    if ($booking->user !== null) {
                        try {
                            $booking->user->notify(new \App\Notifications\PaymentReceiptNotification($payment, $booking));
                        } catch (\Throwable $e) {
                            \Illuminate\Support\Facades\Log::channel('daily')->warning('PhonePe receipt notification dispatch failed.', [
                                'booking_id' => $booking->id,
                                'error' => $e->getMessage(),
                            ]);
                        }
                    }
                } elseif (in_array($booking->status, [BookingStatus::HELD, BookingStatus::PENDING_PAYMENT], true)) {
                    // Transition booking status to CONFIRMED
                    $bookingService->confirmPayment($booking, $gatewayTransactionId);
                }

                ActivityLog::create([
                    'user_id' => $booking->user_id,
                    'store_id' => $booking->pickup_store_id,
                    'action' => $isBalanceTxn ? 'payment.phonepe_balance_confirmed' : 'payment.phonepe_webhook_confirmed',
                    'subject_type' => Booking::class,
                    'subject_id' => $booking->id,
                    'new_values' => [
                        'code' => $code,
                        'gateway_reference' => $gatewayTransactionId,
                        'merchant_transaction_id' => $merchantTransactionId,
                        'amount' => $amount,
                    ],
                ]);

                return response()->json([
                    'success' => true,
                    'data' => [
                        'booking_id' => $booking->id,
                        'booking_reference' => $booking->booking_reference,
                        'status' => $booking->fresh()->status->value,
                        'gateway_reference' => $gatewayTransactionId,
                    ],
                    'message' => 'PhonePe payment webhook processed and booking confirmed.',
                ]);
            });
        } catch (UniqueConstraintViolationException $e) {
            Log::warning('PhonePe webhook duplicate delivery caught by unique constraint', [
                'gateway_reference' => $gatewayTransactionId,
                'merchant_transaction_id' => $merchantTransactionId,
                'error' => $e->getMessage(),
            ]);

            $existingBooking = Booking::whereHas('payments', function ($q) use ($gatewayTransactionId) {
                $q->where('gateway_reference', $gatewayTransactionId);
            })->first();

            return response()->json([
                'success' => true,
                'data' => [
                    'booking_id' => $existingBooking?->id,
                    'booking_reference' => $existingBooking?->booking_reference,
                    'status' => $existingBooking?->status?->value ?? BookingStatus::CONFIRMED->value,
                    'gateway_reference' => $gatewayTransactionId,
                ],
                'message' => 'Duplicate webhook delivery acknowledged.',
            ], 200);
        }
    }

    /**
     * Process PhonePe payments for travel service bookings.
     */
    protected function handleServiceBookingWebhook(
        int $serviceBookingId,
        string $merchantTransactionId,
        string $gatewayTransactionId,
        int $amountPaise,
        float $amount,
        string $code
    ): JsonResponse {
        try {
            return DB::transaction(function () use (
                $serviceBookingId,
                $merchantTransactionId,
                $gatewayTransactionId,
                $amountPaise,
                $amount,
                $code
            ) {
                $booking = ServiceBooking::where('id', $serviceBookingId)->lockForUpdate()->first();
                if (! $booking) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Service booking not found for PhonePe payment webhook.',
                    ], 404);
                }

                if (ServicePaymentReceipt::where('provider', 'phonepe')->where('payment_id', $gatewayTransactionId)->exists()) {
                    return response()->json([
                        'success' => true,
                        'data' => [
                            'booking_number' => $booking->booking_number,
                            'status' => $booking->status,
                            'gateway_reference' => $gatewayTransactionId,
                        ],
                        'message' => 'Service payment webhook already processed.',
                    ]);
                }

                $cachedInitiation = \Illuminate\Support\Facades\Cache::get("service_phonepe_txn:{$booking->id}");
                if (is_array($cachedInitiation)
                    && ! empty($cachedInitiation['merchant_transaction_id'])
                    && ! hash_equals((string) $cachedInitiation['merchant_transaction_id'], $merchantTransactionId)) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Webhook transaction does not match the initiated payment for this booking.',
                    ], 422);
                }

                $balancePaise = (int) round((float) $booking->balance_due * 100);
                if ($amountPaise <= 0
                    || in_array($booking->status, ['cancelled', 'expired', 'completed'], true)
                    || $booking->payment_status === 'paid'
                    || $balancePaise <= 0
                    || $amountPaise > $balancePaise) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Booking is not eligible for this payment amount.',
                    ], 422);
                }

                ServicePaymentReceipt::create([
                    'service_booking_id' => $booking->id,
                    'provider' => 'phonepe',
                    'payment_id' => $gatewayTransactionId,
                    'order_id' => $merchantTransactionId,
                    'amount_paise' => $amountPaise,
                ]);

                $newAdvance = round((float) $booking->advance_paid + $amount, 2);
                $newBalance = max(0.0, round((float) $booking->total_amount - $newAdvance, 2));
                $newPaymentStatus = $newBalance <= 0.01 ? 'paid' : 'partial';

                $booking->update([
                    'advance_paid' => $newAdvance,
                    'balance_due' => $newBalance,
                    'payment_status' => $newPaymentStatus,
                    'payment_method' => 'online',
                ]);

                ActivityLog::create([
                    'user_id' => $booking->user_id,
                    'store_id' => $booking->store_id,
                    'action' => 'service_booking.phonepe_payment_received',
                    'subject_type' => ServiceBooking::class,
                    'subject_id' => (string) $booking->id,
                    'new_values' => [
                        'code' => $code,
                        'payment_id' => $gatewayTransactionId,
                        'merchant_transaction_id' => $merchantTransactionId,
                        'amount' => $amount,
                        'balance_due' => $newBalance,
                        'payment_status' => $newPaymentStatus,
                    ],
                ]);

                // Transition booking status to confirmed if still pending
                if ($booking->status === 'pending') {
                    $booking->update(['status' => 'confirmed']);
                }

                // 1. Send customer confirmation voucher (Email + WhatsApp)
                try {
                    $voucherNotification = new ServiceBookingConfirmedNotification($booking);
                    if ($booking->user) {
                        $booking->user->notify($voucherNotification);
                    } elseif ($booking->customer_email || $booking->customer_phone) {
                        $customerRoute = Notification::route('mail', $booking->customer_email ?: 'contact@whizwheels.in');
                        if (! empty($booking->customer_phone)) {
                            $customerRoute->route('whatsapp', (string) $booking->customer_phone);
                        }
                        $customerRoute->notify($voucherNotification);
                    }
                } catch (\Throwable $e) {
                    Log::error('Service booking customer confirmation dispatch failed', [
                        'booking_id' => $booking->id,
                        'error' => $e->getMessage(),
                    ]);
                }

                // 2. Send customer payment receipt (Email)
                try {
                    $receiptNotification = new ServicePaymentReceivedNotification($booking, $gatewayTransactionId, $amountPaise);
                    if ($booking->user && filter_var($booking->user->email, FILTER_VALIDATE_EMAIL)) {
                        $booking->user->notify($receiptNotification);
                    } elseif ($booking->customer_email && filter_var($booking->customer_email, FILTER_VALIDATE_EMAIL)) {
                        Notification::route('mail', $booking->customer_email)->notify($receiptNotification);
                    }
                } catch (\Throwable) {
                }

                // 3. Alert SuperAdmin + Assigned Branch (store.whatsapp & store.email) immediately upon payment success
                try {
                    $superAdmins = User::query()
                        ->where('role', UserRole::SUPER_ADMIN)
                        ->where('status', UserStatus::ACTIVE)
                        ->get();

                    foreach ($superAdmins as $admin) {
                        try {
                            $admin->notify(new ServiceManagerBookingAlertNotification($booking));
                        } catch (\Throwable) {
                        }
                    }

                    $managers = User::query()
                        ->where('role', UserRole::STORE_MANAGER)
                        ->where('status', UserStatus::ACTIVE)
                        ->whereHas('stores', fn ($q) => $q->where('stores.id', $booking->store_id))
                        ->get();

                    foreach ($managers as $manager) {
                        try {
                            $manager->notify(new ServiceManagerBookingAlertNotification($booking));
                        } catch (\Throwable) {
                        }
                    }

                    $store = $booking->store;
                    if ($store && ($store->email || $store->whatsapp || $store->phone)) {
                        $deskRoute = Notification::route('mail', $store->email ?: 'contact@whizwheels.in');
                        $phone = $store->whatsapp ?: $store->phone;
                        if (! empty($phone)) {
                            $deskRoute->route('whatsapp', (string) $phone);
                        }
                        $deskRoute->notify(new ServiceManagerBookingAlertNotification($booking));
                    }
                } catch (\Throwable $e) {
                    Log::warning('Service booking manager alert lookup failed', [
                        'booking_id' => $booking->id,
                        'error' => $e->getMessage(),
                    ]);
                }

                return response()->json([
                    'success' => true,
                    'data' => [
                        'booking_number' => $booking->booking_number,
                        'status' => $booking->status,
                        'gateway_reference' => $gatewayTransactionId,
                    ],
                    'message' => 'PhonePe payment for service booking verified successfully.',
                ]);
            });
        } catch (UniqueConstraintViolationException) {
            return response()->json([
                'success' => true,
                'message' => 'Duplicate service payment delivery acknowledged.',
            ]);
        }
    }
}
