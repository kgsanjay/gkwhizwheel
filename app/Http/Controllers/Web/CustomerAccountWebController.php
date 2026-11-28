<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Enums\BookingStatus;
use App\Enums\PaymentStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Customer\CancelBookingRequest;
use App\Http\Requests\Customer\ExtendBookingRequest;
use App\Http\Resources\BookingResource;
use App\Http\Resources\KycDocumentResource;
use App\Models\Booking;
use App\Models\Review;
use App\Models\ServiceBooking;
use App\Models\ServiceEnquiry;
use App\Services\AvailabilityService;
use App\Services\BookingService;
use App\Services\PricingService;
use App\Services\RefundService;
use App\Services\ServicePaymentEligibility;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class CustomerAccountWebController extends Controller
{
    /**
     * Display the customer account dashboard with booking history.
     */
    public function index(Request $request): mixed
    {
        $user = $request->user();

        if ($user === null) {
            return redirect()->guest(route('login'));
        }

        $bookings = Booking::where('user_id', $user->id)
            ->with([
                'bike.images',
                'bike.category',
                'bike.bikeModel',
                'pickupStore',
                'returnStore',
                'pickupPoint',
                'returnPoint',
                'addons',
                'payments',
                'refunds',
                'review',
                'conditionLogs.photos',
            ])
            ->latest()
            ->get();

        $serviceBookings = ServiceBooking::with(['serviceItem'])
            ->where('user_id', $user->id)
            ->latest()
            ->get();

        $paymentEligibility = app(ServicePaymentEligibility::class);

        $serviceBookings->transform(function ($sb) use ($paymentEligibility) {
            $coord = (new \App\Notifications\ServiceBookingConfirmedNotification($sb))->getCoordinatorDetails();
            $sb->coordinator = $coord;
            $sb->is_payment_eligible = $paymentEligibility->issue($sb) === null;
            return $sb;
        });

        // Enquiries strictly owned by the authenticated customer
        $serviceEnquiries = ServiceEnquiry::query()
            ->where('user_id', $user->id)
            ->latest()
            ->get([
                'id', 'reference', 'service_type', 'start_datetime',
                'pickup_location', 'drop_location', 'quantity', 'status',
                'customer_name', 'customer_phone', 'customer_email',
                'created_at',
            ]);

        $activeStatuses = [
            BookingStatus::HELD->value,
            BookingStatus::PENDING_PAYMENT->value,
            BookingStatus::CONFIRMED->value,
            BookingStatus::HANDED_OVER->value,
        ];

        $bikeActiveCount = $bookings->filter(fn ($b) => in_array($b->status->value, $activeStatuses, true))->count();
        $bikeCompletedCount = $bookings->filter(fn ($b) => in_array($b->status, [BookingStatus::RETURNED, BookingStatus::COMPLETED], true))->count();
        $bikeCancelledCount = $bookings->filter(fn ($b) => $b->status === BookingStatus::CANCELLED)->count();

        $serviceActiveCount = $serviceBookings->filter(fn ($sb) => in_array($sb->status, ['held', 'pending_payment', 'confirmed', 'in_progress'], true))->count();
        $enquiryActiveCount = $serviceEnquiries->filter(fn ($e) => in_array($e->status, ['requested', 'reviewing'], true))->count();
        $serviceCompletedCount = $serviceBookings->filter(fn ($sb) => $sb->status === 'completed')->count();
        $serviceCancelledCount = $serviceBookings->filter(fn ($sb) => $sb->status === 'cancelled')->count();

        $activeCount = $bikeActiveCount + $serviceActiveCount + $enquiryActiveCount;
        $completedCount = $bikeCompletedCount + $serviceCompletedCount;
        $cancelledCount = $bikeCancelledCount + $serviceCancelledCount + $serviceEnquiries->filter(fn ($e) => $e->status === 'cancelled')->count();

        $isWeekendToday = in_array(\Carbon\Carbon::now('Asia/Kolkata')->dayOfWeekIso, [5, 6, 7], true);
        $featuredBikes = \App\Models\Bike::with(['category', 'currentStore', 'images', 'bikeModel.branchPrices'])
            ->where('status', \App\Enums\BikeStatus::AVAILABLE)
            ->take(12)
            ->get()
            ->unique(fn ($b) => $b->bike_model_id ?: $b->id)
            ->take(3)
            ->values()
            ->map(function ($b) use ($isWeekendToday) {
                $data = (new \App\Http\Resources\BikeResource($b))->resolve();
                $bp = $b->bikeModel?->branchPrices?->firstWhere('store_id', $b->current_store_id)
                    ?? $b->bikeModel?->branchPrices?->first();
                $weekday = $bp ? (float) $bp->weekday_rate : (float) ($data['weekday_rate'] ?? $data['daily_rate'] ?? 500);
                $weekend = $bp ? (float) $bp->weekend_rate : (float) ($data['weekend_rate'] ?? round($weekday * 1.2));
                $data['bike_model_id'] = $b->bike_model_id;
                $data['weekday_rate'] = $weekday;
                $data['weekend_rate'] = $weekend;
                $data['active_rate'] = $isWeekendToday ? $weekend : $weekday;
                $data['is_weekend_rate'] = $isWeekendToday && $weekend !== $weekday;
                return $data;
            })
            ->all();

        $isKycVerified = $user->kycDocuments()->where('verified', true)->exists();
        $hasKycUploaded = $user->kycDocuments()->exists();

        return Inertia::render('Account/Bookings', [
            'bookings' => BookingResource::collection($bookings)->resolve(),
            'serviceBookings' => $serviceBookings,
            'serviceEnquiries' => $serviceEnquiries,
            'stats' => [
                'active_count' => $activeCount,
                'completed_count' => $completedCount,
                'cancelled_count' => $cancelledCount,
                'total_count' => $bookings->count() + $serviceBookings->count() + $serviceEnquiries->count(),
            ],
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'is_kyc_verified' => $isKycVerified,
                'has_kyc_uploaded' => $hasKycUploaded,
            ],
            'featuredBikes' => $featuredBikes,
        ]);
    }

    /**
     * Display detailed booking overview with bike documents and self-service actions.
     */
    public function show(int $id, Request $request): mixed
    {
        $currentUser = $request->user();

        if ($currentUser === null) {
            return redirect()->guest(route('login'));
        }

        $booking = Booking::with([
            'bike.images',
            'bike.category',
            'bike.documents',
            'pickupStore',
            'returnStore',
            'pickupPoint',
            'returnPoint',
            'addons',
            'payments',
            'refunds',
            'review',
            'conditionLogs.photos',
            'user',
        ])->findOrFail($id);

        $isOwner = $currentUser->id === $booking->user_id;

        if (! $isOwner && ! $currentUser->can('view', $booking)) {
            abort(403, 'You are not authorized to view this booking.');
        }

        $bookingData = (new BookingResource($booking))->resolve();
        $qrDataUri = app(\App\Services\QrCodeService::class)->generateDataUri(route('bookings.confirmation', $booking->id));
        $bookingData['qr_data_uri'] = $qrDataUri;
        $bookingData['qr_code_url'] = route('bookings.qr', $booking->id);

        return Inertia::render('Account/BookingDetail', [
            'booking' => $bookingData,
            'qrDataUri' => $qrDataUri,
        ]);
    }

    /**
     * Initiate or resume PhonePe online payment from the customer account portal.
     * Supports:
     * 1) Completing/resuming payment on HELD / PENDING_PAYMENT bookings (even if payment tab closed).
     * 2) Paying remaining rental balance online on CONFIRMED / HANDED_OVER bookings.
     */
    public function payBooking(
        int $id,
        Request $request,
        \App\Services\PhonePeService $phonePeService,
        BookingService $bookingService,
        AvailabilityService $availabilityService
    ): \Illuminate\Http\JsonResponse {
        $user = $request->user();
        abort_unless($user !== null, 401);

        $booking = Booking::with(['bike', 'user', 'payments'])->findOrFail($id);
        abort_unless((int) $booking->user_id === (int) $user->id, 403, 'You do not own this booking.');

        $validated = $request->validate([
            'payment_option' => ['nullable', 'string', 'in:advance,full,balance'],
        ]);

        $breakdown = is_array($booking->price_breakdown_json) ? $booking->price_breakdown_json : [];

        // Flow 1: Resume / complete initial payment on HELD or PENDING_PAYMENT booking
        if (in_array($booking->status, [BookingStatus::HELD, BookingStatus::PENDING_PAYMENT], true)) {
            $revival = \Illuminate\Support\Facades\DB::transaction(function () use (
                $booking,
                $validated,
                $bookingService,
                $availabilityService
            ) {
                $lockedBike = $booking->bike_id
                    ? \App\Models\Bike::whereKey($booking->bike_id)->lockForUpdate()->first()
                    : null;
                $lockedBooking = Booking::whereKey($booking->id)->lockForUpdate()->firstOrFail();

                if (! in_array($lockedBooking->status, [BookingStatus::HELD, BookingStatus::PENDING_PAYMENT], true)) {
                    return response()->json([
                        'success' => false,
                        'message' => 'This booking is no longer awaiting initial payment.',
                    ], 422);
                }

                if ($lockedBooking->held_until !== null && $lockedBooking->held_until->lte(now())) {
                    $stillAvailable = $lockedBike !== null
                        && $lockedBike->status === \App\Enums\BikeStatus::AVAILABLE
                        && $availabilityService->checkAvailability(
                            bike: $lockedBike,
                            startDate: $lockedBooking->start_date,
                            endDate: $lockedBooking->end_date,
                            excludeBookingId: $lockedBooking->id,
                            pickupStoreId: $lockedBooking->pickup_store_id,
                            returnStoreId: $lockedBooking->return_store_id,
                        );

                    if (! $stillAvailable) {
                        return response()->json([
                            'success' => false,
                            'message' => 'This reservation hold expired and the vehicle is no longer available for those dates. Please book another available bike.',
                        ], 422);
                    }

                    $lockedBooking->held_until = now()->addMinutes(15);
                    $lockedBooking->save();
                }

                $breakdown = is_array($lockedBooking->price_breakdown_json) ? $lockedBooking->price_breakdown_json : [];
                $option = (string) ($breakdown['checkout_payment_option'] ?? (($validated['payment_option'] ?? null) === 'full' ? 'full' : 'advance'));
                $amount = isset($breakdown['checkout_amount'])
                    ? (float) $breakdown['checkout_amount']
                    : \App\Services\BikeBookingPayments::amountFor($lockedBooking, $option);

                if ($amount <= 0) {
                    return response()->json([
                        'success' => false,
                        'message' => 'No payable amount found for this reservation.',
                    ], 422);
                }

                $breakdown['checkout_payment_option'] = $option;
                $breakdown['checkout_gateway'] = 'phonepe';
                $breakdown['checkout_amount'] = $amount;
                $breakdown['balance_due_on_pickup'] = round(max(0, (float) $lockedBooking->total_amount - $amount), 2);
                if ($lockedBooking->status === BookingStatus::HELD) {
                    $lockedBooking = $bookingService->markPendingPayment($lockedBooking);
                }
                $lockedBooking->update(['price_breakdown_json' => $breakdown]);

                return [$lockedBooking, $breakdown, $amount];
            });

            if ($revival instanceof \Illuminate\Http\JsonResponse) {
                return $revival;
            }

            [$booking, $breakdown, $amount] = $revival;

            $paymentData = $phonePeService->createPayment($booking, null, $amount);

            $breakdown = is_array($booking->fresh()->price_breakdown_json) ? $booking->fresh()->price_breakdown_json : $breakdown;
            $breakdown['phonepe_transaction_id'] = $paymentData['merchant_transaction_id'];
            $breakdown['phonepe_redirect_url'] = $paymentData['redirect_url'];
            $booking->update(['price_breakdown_json' => $breakdown]);

            return response()->json([
                'success' => true,
                'data' => [
                    'mode' => 'initial',
                    'booking_id' => $booking->id,
                    'amount' => $amount,
                    'merchant_transaction_id' => $paymentData['merchant_transaction_id'],
                    'redirect_url' => $paymentData['redirect_url'],
                ],
                'message' => 'Redirecting to PhonePe secure checkout...',
            ]);
        }

        // Flow 2: Pay remaining rental balance online on CONFIRMED or HANDED_OVER booking
        if (in_array($booking->status, [BookingStatus::CONFIRMED, BookingStatus::HANDED_OVER], true)) {
            $remainder = \App\Services\BikeBookingPayments::remainder($booking);
            if ($remainder <= 0) {
                return response()->json([
                    'success' => false,
                    'message' => 'This booking is already paid in full.',
                ], 422);
            }

            $paymentData = $phonePeService->createPayment($booking, null, $remainder);

            $breakdown['balance_phonepe_transaction_id'] = $paymentData['merchant_transaction_id'];
            $breakdown['balance_phonepe_amount'] = $remainder;
            $breakdown['balance_phonepe_redirect_url'] = $paymentData['redirect_url'];
            $booking->update(['price_breakdown_json' => $breakdown]);

            return response()->json([
                'success' => true,
                'data' => [
                    'mode' => 'balance',
                    'booking_id' => $booking->id,
                    'amount' => $remainder,
                    'merchant_transaction_id' => $paymentData['merchant_transaction_id'],
                    'redirect_url' => $paymentData['redirect_url'],
                ],
                'message' => 'Redirecting to PhonePe to settle remaining balance...',
            ]);
        }

        return response()->json([
            'success' => false,
            'message' => 'Online payment is not available for bookings with status: '.$booking->status->value,
        ], 422);
    }

    /**
     * Cancel customer's own booking prior to pickup and process eligible refund.
     */
    public function cancelBooking(
        int $id,
        CancelBookingRequest $request,
        BookingService $bookingService,
        RefundService $refundService
    ): mixed {
        $user = $request->user();
        abort_unless($user !== null, 401);

        $booking = Booking::with('payments')->findOrFail($id);
        abort_unless((int) $booking->user_id === (int) $user->id, 403, 'You do not own this booking.');

        if (! in_array($booking->status, [BookingStatus::HELD, BookingStatus::PENDING_PAYMENT, BookingStatus::CONFIRMED], true)) {
            return back()->withErrors(['booking' => 'Booking cannot be cancelled in its current status: '.$booking->status->value]);
        }

        $reason = (string) ($request->validated('reason') ?? 'Customer cancelled via account portal');
        $hasPaid = $booking->payments()->where('status', PaymentStatus::SUCCESS)->exists();

        $bookingService->cancel($booking, $reason, $user->id);

        if ($hasPaid) {
            $refundService->processCancellationRefund(
                booking: $booking,
                reason: $reason,
                processedBy: $user->id
            );
        }

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => 'Booking cancelled successfully.',
                'data' => (new BookingResource($booking->fresh(['payments', 'refunds'])))->resolve(),
            ]);
        }

        return back()->with('success', 'Booking cancelled successfully.');
    }

    /**
     * Extend customer's own active or confirmed booking if bike is available.
     */
    public function extendBooking(
        int $id,
        ExtendBookingRequest $request,
        BookingService $bookingService,
        AvailabilityService $availabilityService,
        PricingService $pricingService
    ): mixed {
        $user = $request->user();
        abort_unless($user !== null, 401);

        $booking = Booking::with('bike')->findOrFail($id);
        abort_unless((int) $booking->user_id === (int) $user->id, 403, 'You do not own this booking.');

        $newEndDate = (string) $request->validated('new_end_date');

        try {
            $booking = $bookingService->extend(
                booking: $booking,
                newEndDate: $newEndDate,
                availabilityService: $availabilityService,
                pricingService: $pricingService
            );
        } catch (\InvalidArgumentException|\App\Exceptions\BikeNotAvailableException|\App\Exceptions\InvalidBookingTransitionException $e) {
            if ($request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => $e->getMessage(),
                    'errors' => ['new_end_date' => [$e->getMessage()]],
                ], 422);
            }

            return back()->withErrors(['new_end_date' => $e->getMessage()]);
        }

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => 'Booking extended successfully.',
                'data' => (new BookingResource($booking->fresh(['payments', 'refunds'])))->resolve(),
            ]);
        }

        return back()->with('success', 'Booking extended successfully to '.$newEndDate.'.');
    }

    /**
     * Rate and review customer's own completed booking.
     */
    public function reviewBooking(int $id, Request $request): mixed
    {
        $user = $request->user();
        abort_unless($user !== null, 401);

        $booking = Booking::with('review')->findOrFail($id);
        abort_unless((int) $booking->user_id === (int) $user->id, 403, 'You do not own this booking.');

        if (! in_array($booking->status, [BookingStatus::COMPLETED, BookingStatus::RETURNED], true)) {
            abort(422, 'Reviews can only be submitted after the rental trip is completed.');
        }

        if ($booking->review !== null || Review::where('booking_id', $booking->id)->exists()) {
            abort(422, 'A review has already been submitted for this booking.');
        }

        $validated = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['nullable', 'string', 'max:1000'],
        ]);

        $review = Review::create([
            'booking_id' => $booking->id,
            'user_id' => $user->id,
            'bike_id' => $booking->bike_id,
            'rating' => (int) $validated['rating'],
            'comment' => $validated['comment'] ?? null,
            'is_visible' => true,
        ]);

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => 'Thank you for rating your trip!',
                'data' => $review,
            ]);
        }

        return back()->with('success', 'Thank you for your review!');
    }

    /**
     * Update customer profile details.
     */
    public function updateProfile(Request $request): mixed
    {
        $user = $request->user();
        abort_unless($user !== null, 401);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'phone' => ['required', 'string', 'max:20', Rule::unique('users', 'phone')->ignore($user->id)],
        ]);

        $cleanPhone = preg_replace('/\D+/', '', (string) $validated['phone']) ?? '';
        if (strlen($cleanPhone) === 12 && str_starts_with($cleanPhone, '91')) {
            $cleanPhone = substr($cleanPhone, 2);
        } elseif (strlen($cleanPhone) === 11 && str_starts_with($cleanPhone, '0')) {
            $cleanPhone = substr($cleanPhone, 1);
        }

        if ($cleanPhone !== '' && \App\Models\User::where('id', '!=', $user->id)
            ->where(fn ($q) => $q->where('phone', $cleanPhone)->orWhere('phone', '91'.$cleanPhone)->orWhere('phone', '+91'.$cleanPhone))
            ->exists()) {
            return back()->withErrors(['phone' => 'This phone number is already registered with another account.']);
        }

        $newEmail = strtolower(trim($validated['email']));
        $emailChanged = strtolower((string) $user->email) !== $newEmail;
        $user->update([
            'name' => $validated['name'],
            'email' => $newEmail,
            'phone' => $cleanPhone !== '' ? $cleanPhone : $validated['phone'],
        ]);
        if ($emailChanged) {
            $user->forceFill(['email_verified_at' => null])->save();
        }

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => 'Profile updated successfully.',
                'data' => $user->fresh(),
            ]);
        }

        return back()->with('success', 'Profile updated successfully.');
    }

    /**
     * Display customer KYC compliance and upload portal.
     */
    public function kyc(Request $request): mixed
    {
        $user = $request->user();

        if ($user === null) {
            return redirect()->guest(route('login'));
        }

        $documents = $user->kycDocuments()->latest()->get();

        return Inertia::render('Account/Kyc', [
            'documents' => KycDocumentResource::collection($documents)->resolve(),
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
            ],
        ]);
    }
}
