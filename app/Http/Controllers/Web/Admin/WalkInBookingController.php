<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web\Admin;

use App\Enums\BikeStatus;
use App\Enums\BookingChannel;
use App\Enums\BookingStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Enums\PaymentType;
use App\Enums\StoreStatus;
use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Bike;
use App\Models\Booking;
use App\Models\Payment;
use App\Models\PickupPoint;
use App\Models\Store;
use App\Models\User;
use App\Services\QrCodeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class WalkInBookingController extends Controller
{
    public function options(Request $request): JsonResponse
    {
        $user = $request->user();
        $isSuperAdmin = $user->isSuperAdmin();
        $allowedStoreIds = $isSuperAdmin ? null : $user->accessibleStoreIds();

        $stores = Store::query()
            ->where('status', StoreStatus::ACTIVE)
            ->when($allowedStoreIds !== null, fn ($q) => $q->whereIn('id', $allowedStoreIds))
            ->orderBy('name')
            ->get(['id', 'name', 'city']);

        $bikes = Bike::query()
            ->with(['category', 'bikeModel'])
            ->where('status', BikeStatus::AVAILABLE)
            ->when($allowedStoreIds !== null, fn ($q) => $q->whereIn('current_store_id', $allowedStoreIds))
            ->orderBy('brand')
            ->orderBy('model_name')
            ->get()
            ->map(fn (Bike $b): array => [
                'id' => $b->id,
                'store_id' => $b->current_store_id,
                'name' => trim("{$b->brand} {$b->model_name}"),
                'registration_number' => $b->registration_number,
                'daily_rate' => (float) ($b->base_daily_rate_override ?? $b->category?->base_daily_rate ?? 400),
                'gst_rate' => $b->effectiveGstRate(),
                'sac_code' => $b->effectiveSacCode(),
            ])
            ->values();

        $pickupPoints = PickupPoint::query()
            ->where('is_active', true)
            ->when($allowedStoreIds !== null, fn ($q) => $q->whereIn('store_id', $allowedStoreIds))
            ->orderByDesc('is_default')
            ->orderBy('sort_order')
            ->get(['id', 'store_id', 'name', 'slug', 'is_default', 'delivery_fee', 'return_fee']);

        return response()->json([
            'stores' => $stores,
            'bikes' => $bikes,
            'pickup_points' => $pickupPoints,
        ]);
    }

    public function store(Request $request, QrCodeService $qrCodeService): JsonResponse
    {
        $staff = $request->user();
        $validated = $request->validate([
            'store_id' => ['required', 'integer', 'exists:stores,id'],
            'bike_id' => ['required', 'integer', 'exists:bikes,id'],
            'customer_name' => ['required', 'string', 'max:120'],
            'customer_phone' => ['required', 'string', 'max:20'],
            'driving_licence_number' => ['required', 'string', 'max:40'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'pickup_time' => ['nullable', 'string', 'max:10'],
            'return_time' => ['nullable', 'string', 'max:10'],
            'pickup_point_id' => ['nullable', 'integer', 'exists:pickup_points,id'],
            'return_point_id' => ['nullable', 'integer', 'exists:pickup_points,id'],
            'payment_mode' => ['required', 'in:cash,upi,advance_100'],
        ]);

        $storeId = (int) $validated['store_id'];
        if (! $staff->isSuperAdmin() && ! in_array($storeId, $staff->accessibleStoreIds(), true)) {
            abort(403, 'You are not authorized to create walk-in bookings for this branch.');
        }

        $digits = preg_replace('/\D/', '', (string) $validated['customer_phone']);
        $tenDigits = strlen($digits) > 10 ? substr($digits, -10) : $digits;
        if (strlen($tenDigits) !== 10) {
            throw ValidationException::withMessages([
                'customer_phone' => ['Please enter a valid 10-digit mobile number.'],
            ]);
        }
        $normalizedPhone = '+91' . $tenDigits;
        $whatsappDigits = '91' . $tenDigits;

        $pickupTime = $validated['pickup_time'] ?? '09:00';
        $returnTime = $validated['return_time'] ?? '08:00';
        $startAt = Carbon::parse($validated['start_date'] . ' ' . $pickupTime, 'Asia/Kolkata');
        $endAt = Carbon::parse($validated['end_date'] . ' ' . $returnTime, 'Asia/Kolkata');
        $hours = max(1, (int) ceil($startAt->diffInMinutes($endAt, false) / 60));
        $days = max(1, (int) ceil($hours / 24));

        $result = DB::transaction(function () use (
            $validated,
            $storeId,
            $staff,
            $normalizedPhone,
            $tenDigits,
            $days,
            $pickupTime,
            $returnTime
        ) {
            $bike = Bike::with(['category', 'bikeModel'])
                ->whereKey($validated['bike_id'])
                ->lockForUpdate()
                ->firstOrFail();

            if ((int) $bike->current_store_id !== $storeId) {
                throw ValidationException::withMessages([
                    'bike_id' => ['Selected bike does not belong to the chosen branch.'],
                ]);
            }

            if ($bike->status !== BikeStatus::AVAILABLE) {
                throw ValidationException::withMessages([
                    'bike_id' => ['Selected bike is not currently available.'],
                ]);
            }

            $customer = User::query()
                ->where('phone', $normalizedPhone)
                ->orWhere('phone', 'like', '%' . $tenDigits)
                ->first();

            if (! $customer) {
                $customer = User::create([
                    'name' => trim($validated['customer_name']),
                    'email' => "walkin.{$tenDigits}." . Str::lower(Str::random(4)) . '@whizwheels.local',
                    'phone' => $normalizedPhone,
                    'password' => Hash::make(Str::random(24)),
                    'role' => UserRole::CUSTOMER,
                    'status' => UserStatus::ACTIVE,
                    'driving_licence_number' => strtoupper(trim($validated['driving_licence_number'])),
                ]);
            } elseif (empty($customer->driving_licence_number)) {
                $customer->update([
                    'driving_licence_number' => strtoupper(trim($validated['driving_licence_number'])),
                ]);
            }

            $pickupPoint = ! empty($validated['pickup_point_id'])
                ? PickupPoint::where('store_id', $storeId)->find($validated['pickup_point_id'])
                : PickupPoint::where('store_id', $storeId)->orderByDesc('is_default')->orderBy('sort_order')->first();

            $returnPoint = ! empty($validated['return_point_id'])
                ? PickupPoint::where('store_id', $storeId)->find($validated['return_point_id'])
                : $pickupPoint;

            $dailyRate = (float) ($bike->base_daily_rate_override ?? $bike->category?->base_daily_rate ?? 400);
            $baseAmount = round($dailyRate * $days, 2);
            $pickupFee = (float) ($pickupPoint?->delivery_fee ?? 0);
            $returnFee = (float) ($returnPoint?->return_fee ?? 0);
            $locationFee = round($pickupFee + $returnFee, 2);
            $totalAmount = round($baseAmount + $locationFee, 2);

            $gstRate = $bike->effectiveGstRate();
            $sacCode = $bike->effectiveSacCode();
            $taxableAmount = round($totalAmount / (1 + ($gstRate / 100)), 2);
            $taxAmount = round($totalAmount - $taxableAmount, 2);
            $cgstAmount = round($taxAmount / 2, 2);
            $sgstAmount = round($taxAmount - $cgstAmount, 2);

            $paidAmount = match ($validated['payment_mode']) {
                'advance_100' => min(100.0, $totalAmount),
                default => $totalAmount,
            };
            $paymentMethod = $validated['payment_mode'] === 'upi' ? PaymentMethod::PHONEPE : PaymentMethod::CASH;

            $reference = 'WW-' . now('Asia/Kolkata')->format('Ymd') . '-' . strtoupper(Str::random(5));

            $booking = Booking::create([
                'booking_reference' => $reference,
                'bike_id' => $bike->id,
                'bike_model_id' => $bike->bike_model_id,
                'user_id' => $customer->id,
                'pickup_store_id' => $storeId,
                'return_store_id' => $storeId,
                'pickup_point_id' => $pickupPoint?->id,
                'return_point_id' => $returnPoint?->id,
                'channel' => BookingChannel::OFFLINE,
                'status' => BookingStatus::CONFIRMED,
                'start_date' => $validated['start_date'],
                'end_date' => $validated['end_date'],
                'base_amount' => $baseAmount,
                'one_way_fee_amount' => $locationFee,
                'deposit_amount' => 0,
                'total_amount' => $totalAmount,
                'gst_rate' => $gstRate,
                'sac_code' => $sacCode,
                'taxable_amount' => $taxableAmount,
                'cgst_amount' => $cgstAmount,
                'sgst_amount' => $sgstAmount,
                'tax_amount' => $taxAmount,
                'is_tax_inclusive' => true,
                'helmets_issued' => 1,
                'created_by' => $staff->id,
                'physical_dl_verified_at' => now(),
                'verified_by_user_id' => $staff->id,
                'idempotency_key' => 'walkin-' . Str::uuid(),
                'price_breakdown_json' => [
                    'pickup_time' => $pickupTime,
                    'return_time' => $returnTime,
                    'days' => $days,
                    'daily_rate' => $dailyRate,
                    'base_amount' => $baseAmount,
                    'location_fee_amount' => $locationFee,
                    'payment_status' => $paidAmount >= $totalAmount ? 'paid' : 'partial',
                    'walk_in_payment_mode' => $validated['payment_mode'],
                    'bike_gst' => [
                        'status' => 'configured',
                        'sac_code' => $sacCode,
                        'gst_rate_percent' => $gstRate,
                        'taxable_amount' => $taxableAmount,
                        'cgst_amount' => $cgstAmount,
                        'sgst_amount' => $sgstAmount,
                        'gst_amount' => $taxAmount,
                        'is_tax_inclusive' => true,
                        'total_after_gst' => $totalAmount,
                    ],
                ],
            ]);

            Payment::create([
                'booking_id' => $booking->id,
                'type' => PaymentType::ADVANCE,
                'amount' => $paidAmount,
                'method' => $paymentMethod,
                'status' => PaymentStatus::SUCCESS,
                'collected_by' => $staff->id,
                'notes' => "Walk-in counter ({$validated['payment_mode']})",
            ]);

            $bike->update(['status' => BikeStatus::ON_RENT]);

            ActivityLog::create([
                'user_id' => $staff->id,
                'store_id' => $storeId,
                'action' => 'booking.walk_in_created',
                'subject_type' => Booking::class,
                'subject_id' => $booking->id,
                'new_values' => [
                    'booking_reference' => $reference,
                    'total_amount' => $totalAmount,
                    'paid_amount' => $paidAmount,
                    'sac_code' => $sacCode,
                    'gst_rate' => $gstRate,
                ],
            ]);

            return [$booking, $bike, $customer, $pickupPoint, $paidAmount];
        });

        [$booking, $bike, $customer, $pickupPoint, $paidAmount] = $result;
        $signedScanUrl = URL::signedRoute('staff.scan', ['booking_reference' => $booking->booking_reference]);
        $qrDataUri = $qrCodeService->generateDataUri($signedScanUrl);
        $passUrl = route('bookings.confirmation', $booking->id);

        $waText = "Hi {$customer->name}, your G.K. WhizWheel ride is confirmed!\n"
            . "Ref: {$booking->booking_reference}\n"
            . "Bike: {$bike->brand} {$bike->model_name} ({$bike->registration_number})\n"
            . "Pickup: {$validated['start_date']} ({$pickupTime})" . ($pickupPoint ? " at {$pickupPoint->name}" : '') . "\n"
            . "Total (Incl. GST): ₹" . number_format((float) $booking->total_amount, 0) . " (Paid: ₹" . number_format($paidAmount, 0) . ")\n"
            . "QR Ground Pass: {$passUrl}";

        return response()->json([
            'success' => true,
            'booking_id' => $booking->id,
            'booking_reference' => $booking->booking_reference,
            'total_amount' => (float) $booking->total_amount,
            'paid_amount' => $paidAmount,
            'balance_due' => round((float) $booking->total_amount - $paidAmount, 2),
            'sac_code' => $booking->sac_code,
            'gst_rate' => (float) $booking->gst_rate,
            'taxable_amount' => (float) $booking->taxable_amount,
            'tax_amount' => (float) $booking->tax_amount,
            'qr_data_uri' => $qrDataUri,
            'scan_url' => $signedScanUrl,
            'pass_url' => $passUrl,
            'whatsapp_url' => "https://wa.me/{$whatsappDigits}?text=" . rawurlencode($waText),
        ], 201);
    }
}
