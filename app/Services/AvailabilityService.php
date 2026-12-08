<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\BookingChannel;
use App\Enums\BookingStatus;
use App\Enums\BikeStatus;
use App\Enums\StoreStatus;
use App\Exceptions\BikeNotAvailableException;
use App\Exceptions\ServiceItemNotAvailableException;
use App\Models\Bike;
use App\Models\BikeModel;
use App\Models\Booking;
use App\Models\Store;
use App\Models\ServiceBooking;
use App\Models\ServiceItem;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AvailabilityService
{
    public function __construct(
        protected PricingService $pricingService,
        protected BikeLocationSchedule $bikeLocationSchedule
    ) {
    }

    /**
     * Check if a bike is available for a given date range.
     */
    public function checkAvailability(
        int|Bike $bike,
        CarbonInterface|string $startDate,
        CarbonInterface|string $endDate,
        ?int $excludeBookingId = null,
        ?int $pickupStoreId = null,
        ?int $returnStoreId = null
    ): bool {
        $bikeModel = $bike instanceof Bike ? $bike : Bike::findOrFail($bike);

        $start = Carbon::parse($startDate)->startOfDay()->toDateTimeString();
        $end = Carbon::parse($endDate)->endOfDay()->toDateTimeString();

        $query = Booking::where(function ($q) use ($bikeModel): void {
                $q->where('bike_id', $bikeModel->id)
                    ->orWhereHas('items', fn ($iq) => $iq->where('bike_id', $bikeModel->id));
            })
            ->where(function ($query): void {
                $query->whereIn('status', [
                    BookingStatus::CONFIRMED->value,
                    BookingStatus::HANDED_OVER->value,
                ])->orWhere(function ($q): void {
                    $q->whereIn('status', [BookingStatus::HELD->value, BookingStatus::PENDING_PAYMENT->value])
                        ->where(function ($hq): void {
                            $hq->whereNull('held_until')
                                ->orWhere('held_until', '>', now());
                        });
                });
            })
            ->where('start_date', '<=', $end)
            ->where('end_date', '>=', $start);

        if ($excludeBookingId !== null) {
            $query->where('id', '!=', $excludeBookingId);
        }

        if ($query->exists()) {
            return false;
        }

        return $pickupStoreId === null
            || $this->bikeLocationSchedule->canReserve(
                $bikeModel,
                $startDate,
                $endDate,
                $pickupStoreId,
                $returnStoreId ?? $pickupStoreId,
                $excludeBookingId
            );
    }

    /**
     * Get unavailable date ranges for a given bike in a specific month (e.g. 2026-09).
     *
     * @return array<int, array{start_date: string, end_date: string, status: string}>
     */
    public function getUnavailableDateRanges(int|Bike $bike, CarbonInterface|string $month): array
    {
        $bikeModel = $bike instanceof Bike ? $bike : Bike::findOrFail($bike);

        $monthCarbon = Carbon::parse($month);
        $startOfMonth = $monthCarbon->copy()->startOfMonth()->toDateString();
        $endOfMonth = $monthCarbon->copy()->endOfMonth()->toDateString();

        $bookings = Booking::where('bike_id', $bikeModel->id)
            ->where(function ($query): void {
                $query->whereIn('status', [
                    BookingStatus::CONFIRMED->value,
                    BookingStatus::HANDED_OVER->value,
                ])->orWhere(function ($q): void {
                    $q->whereIn('status', [BookingStatus::HELD->value, BookingStatus::PENDING_PAYMENT->value])
                        ->where(function ($hq): void {
                            $hq->whereNull('held_until')
                                ->orWhere('held_until', '>', now());
                        });
                });
            })
            ->where('start_date', '<=', $endOfMonth)
            ->where('end_date', '>=', $startOfMonth)
            ->orderBy('start_date')
            ->get();

        return $bookings->map(fn (Booking $b): array => [
            'start_date' => Carbon::parse($b->start_date)->toDateString(),
            'end_date' => Carbon::parse($b->end_date)->toDateString(),
            'status' => $b->status->value,
        ])->values()->all();
    }

    /**
     * Create a concurrency-safe booking hold with row-level locking.
     *
     * @param  array{
     *     bike_id: int,
     *     user_id: int,
     *     pickup_store_id: int,
     *     return_store_id: int,
     *     start_date: CarbonInterface|string,
     *     end_date: CarbonInterface|string,
     *     channel: BookingChannel|string,
     *     idempotency_key: string,
     *     coupon_code?: string|null,
     *     addons?: array<int, array<string, mixed>>,
     *     created_by?: int|null
     * }  $params
     */
    public function holdBooking(array $params): Booking
    {
        $idempotencyKey = $params['idempotency_key'];

        // An idempotency key may be retried only for the same customer and
        // exact bike/route/date request. Never disclose another user's booking.
        $existing = Booking::where('idempotency_key', $idempotencyKey)->first();
        if ($existing !== null) {
            $channel = $params['channel'] instanceof BookingChannel
                ? $params['channel']
                : BookingChannel::from((string) $params['channel']);
            $matches = (int) $existing->user_id === (int) $params['user_id']
                && (int) $existing->bike_id === (int) $params['bike_id']
                && (int) ($existing->bike_model_id ?? 0) === (int) ($params['bike_model_id'] ?? 0)
                && (int) $existing->pickup_store_id === (int) $params['pickup_store_id']
                && (int) $existing->return_store_id === (int) $params['return_store_id']
                && app(BookingPickupPoints::class)->sameAsBooking($existing, $params)
                && $existing->start_date->toDateString() === Carbon::parse($params['start_date'])->toDateString()
                && $existing->end_date->toDateString() === Carbon::parse($params['end_date'])->toDateString()
                && $existing->channel === $channel;
            if (! $matches) {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'idempotency_key' => 'This request key was already used for a different booking.',
                ]);
            }

            return $existing;
        }

        $bikeId = (int) $params['bike_id'];
        $userId = (int) $params['user_id'];
        $pickupStoreId = (int) $params['pickup_store_id'];
        $returnStoreId = (int) $params['return_store_id'];
        $channel = $params['channel'] instanceof BookingChannel
            ? $params['channel']
            : BookingChannel::from((string) $params['channel']);
        $couponCode = $params['coupon_code'] ?? null;
        $addons = $params['addons'] ?? [];
        $createdBy = $params['created_by'] ?? null;

        $start = Carbon::parse($params['start_date'])->startOfDay()->toDateString();
        $end = Carbon::parse($params['end_date'])->startOfDay()->toDateString();
        $startBoundary = Carbon::parse($params['start_date'])->startOfDay()->toDateTimeString();
        $endBoundary = Carbon::parse($params['end_date'])->endOfDay()->toDateTimeString();

        return DB::transaction(function () use (
            $bikeId,
            $userId,
            $pickupStoreId,
            $returnStoreId,
            $start,
            $end,
            $startBoundary,
            $endBoundary,
            $channel,
            $idempotencyKey,
            $couponCode,
            $addons,
            $createdBy,
            $params
        ): Booking {
            // 1. Acquire row-level lock on the bike
            $bike = Bike::where('id', $bikeId)->lockForUpdate()->firstOrFail();
            if (isset($params['bike_model_id'])
                && ((int) $bike->bike_model_id !== (int) $params['bike_model_id']
                    || ! BikeModel::whereKey($params['bike_model_id'])->where('is_active', true)->exists())) {
                throw new BikeNotAvailableException('The selected catalog model is not available.');
            }

            // A vehicle cannot be picked up from another branch, nor rented
            // while physically unavailable or under maintenance.
            if ($bike->status !== \App\Enums\BikeStatus::AVAILABLE || ($bike->compliance_hold ?? false)) {
                throw new BikeNotAvailableException('The selected bike is not available for pickup at this branch.');
            }

            $pickupStore = \App\Models\Store::findOrFail($pickupStoreId);
            $returnStore = \App\Models\Store::findOrFail($returnStoreId);
            if ($pickupStore->status !== \App\Enums\StoreStatus::ACTIVE || $returnStore->status !== \App\Enums\StoreStatus::ACTIVE) {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'return_store_id' => 'Pickup and return branches must both be active.',
                ]);
            }

            // Resolve and authorize points server-side, independent of browser selections.
            $selectedPoints = app(BookingPickupPoints::class)->resolve($params);

            // 2. Check overlapping bookings in held/confirmed/handed_over
            $hasConflict = Booking::where(function ($q) use ($bike): void {
                    $q->where('bike_id', $bike->id)
                        ->orWhereHas('items', fn ($iq) => $iq->where('bike_id', $bike->id));
                })
                ->where(function ($query): void {
                    $query->whereIn('status', [
                        BookingStatus::CONFIRMED->value,
                        BookingStatus::HANDED_OVER->value,
                    ])->orWhere(function ($q): void {
                        $q->whereIn('status', [BookingStatus::HELD->value, BookingStatus::PENDING_PAYMENT->value])
                            ->where(function ($hq): void {
                                $hq->whereNull('held_until')
                                    ->orWhere('held_until', '>', now());
                            });
                    });
                })
                ->where('start_date', '<=', $endBoundary)
                ->where('end_date', '>=', $startBoundary)
                ->exists();

            if ($hasConflict) {
                throw new BikeNotAvailableException('Bike is not available for the requested dates.');
            }

            // A future booking may change the bike's branch before this pickup.
            // Also reject a new route that would strand an existing later booking.
            if (! $this->bikeLocationSchedule->canReserve(
                $bike,
                $start,
                $end,
                $pickupStoreId,
                $returnStoreId
            )) {
                throw new BikeNotAvailableException(
                    'Bike is not available at the requested pickup branch for these dates.'
                );
            }


            // 3. Compute itemized price quote
            $quote = $this->pricingService->calculateQuote(
                bike: $bike,
                startDate: $start,
                endDate: $end,
                pickupStore: $pickupStoreId,
                returnStore: $returnStoreId,
                couponCode: $couponCode,
                addons: $addons,
                userId: $userId,
                pickupTime: $params['pickup_time'] ?? null,
                returnTime: $params['return_time'] ?? null,
            );

            // The selected pickup and return fees are authoritative and must be
            // configured before creating a paid hold. They are distinct from
            // the inter-branch one-way vehicle relocation fee.
            $locationCharges = app(BookingLocationFees::class)->forSelection($selectedPoints);
            if ($locationCharges['location_fee_amount'] > 0) {
                $existingMode = $quote['price_breakdown_json']['bike_gst']['price_mode'] ?? 'inclusive';
                $taxInputBase = $existingMode === 'exclusive'
                    ? round((float) ($quote['taxable_amount'] ?? ($quote['total_amount'] - $quote['deposit_amount'])) + $locationCharges['location_fee_amount'], 2)
                    : round((float) $quote['total_amount'] - (float) $quote['deposit_amount'] + $locationCharges['location_fee_amount'], 2);
                $recalcGst = app(BikeGstQuote::class)->calculate(
                    $taxInputBase,
                    $quote['gst_rate'] ?? null,
                    $quote['sac_code'] ?? null
                );
                $quote['gst_rate'] = $recalcGst['gst_rate_percent'] ?? $quote['gst_rate'];
                $quote['sac_code'] = $recalcGst['sac_code'];
                $quote['taxable_amount'] = $recalcGst['taxable_amount'];
                $quote['cgst_amount'] = $recalcGst['cgst_amount'];
                $quote['sgst_amount'] = $recalcGst['sgst_amount'];
                $quote['tax_amount'] = $recalcGst['gst_amount'];
                $quote['is_tax_inclusive'] = $recalcGst['is_tax_inclusive'];
                $quote['total_amount'] = round($recalcGst['total_after_gst'] + (float) $quote['deposit_amount'], 2);
                $quote['price_breakdown_json'] = [
                    ...$quote['price_breakdown_json'],
                    ...$locationCharges,
                    'gst_rate' => $quote['gst_rate'],
                    'sac_code' => $quote['sac_code'],
                    'taxable_amount' => $quote['taxable_amount'],
                    'cgst_amount' => $quote['cgst_amount'],
                    'sgst_amount' => $quote['sgst_amount'],
                    'tax_amount' => $quote['tax_amount'],
                    'is_tax_inclusive' => $quote['is_tax_inclusive'],
                    'bike_gst' => $recalcGst,
                    'total_amount' => $quote['total_amount'],
                ];
            } else {
                $quote['price_breakdown_json'] = [
                    ...$quote['price_breakdown_json'],
                    ...$locationCharges,
                ];
            }

            // Customer online bike rentals no longer require a security deposit.
            // Do not rewrite older booking financial records.
            if ($channel === BookingChannel::ONLINE) {
                $quote = BikeBookingPayments::waiveDeposit($quote);
            }

            // Lock and re-verify coupon usage caps before committing discount
            $lockedCoupon = null;
            if (! empty($couponCode) && (float) ($quote['discount_amount'] ?? 0) > 0) {
                $lockedCoupon = \App\Models\Coupon::where('code', strtoupper(trim((string) $couponCode)))
                    ->lockForUpdate()
                    ->first();
                if ($lockedCoupon !== null) {
                    if ($lockedCoupon->max_uses_total !== null
                        && $lockedCoupon->usages()->count() >= $lockedCoupon->max_uses_total) {
                        throw \Illuminate\Validation\ValidationException::withMessages([
                            'coupon_code' => 'This coupon has reached its maximum usage limit.',
                        ]);
                    }
                    if ($lockedCoupon->max_uses_per_user !== null
                        && $lockedCoupon->usages()->where('user_id', $userId)->count() >= $lockedCoupon->max_uses_per_user) {
                        throw \Illuminate\Validation\ValidationException::withMessages([
                            'coupon_code' => 'You have already reached the usage limit for this coupon.',
                        ]);
                    }
                }
            }

            // 4. Create the 'held' booking with held_until = 10 minutes from now
            $booking = Booking::create([
                'booking_reference' => $this->generateBookingReference(),
                'bike_id' => $bike->id,
                'bike_model_id' => $params['bike_model_id'] ?? null,
                'user_id' => $userId,
                'pickup_store_id' => $pickupStoreId,
                'return_store_id' => $returnStoreId,
                ...$selectedPoints,
                'channel' => $channel,
                'status' => BookingStatus::HELD,
                'start_date' => $start,
                'end_date' => $end,
                'base_amount' => $quote['base_amount'],
                'pricing_adjustments_amount' => $quote['pricing_adjustments_amount'],
                'one_way_fee_amount' => $quote['one_way_fee_amount'],
                'addon_amount' => $quote['addon_amount'],
                'discount_amount' => $quote['discount_amount'],
                'deposit_amount' => $quote['deposit_amount'],
                'total_amount' => $quote['total_amount'],
                'gst_rate' => $quote['gst_rate'] ?? 18.0,
                'sac_code' => $quote['sac_code'] ?? '9973',
                'taxable_amount' => $quote['taxable_amount'] ?? 0.0,
                'cgst_amount' => $quote['cgst_amount'] ?? 0.0,
                'sgst_amount' => $quote['sgst_amount'] ?? 0.0,
                'tax_amount' => $quote['tax_amount'] ?? 0.0,
                'is_tax_inclusive' => $quote['is_tax_inclusive'] ?? true,
                'price_breakdown_json' => $quote['price_breakdown_json'],
                'held_until' => now()->addMinutes(10),
                'created_by' => $createdBy,
                'idempotency_key' => $idempotencyKey,
                'utm_source' => $params['utm_source'] ?? request()?->input('utm_source'),
                'utm_medium' => $params['utm_medium'] ?? request()?->input('utm_medium'),
                'utm_campaign' => $params['utm_campaign'] ?? request()?->input('utm_campaign'),
                'gclid' => $params['gclid'] ?? request()?->input('gclid'),
            ]);

            if ($lockedCoupon !== null) {
                \App\Models\CouponUsage::create([
                    'coupon_id' => $lockedCoupon->id,
                    'user_id' => $userId,
                    'booking_id' => $booking->id,
                ]);
            }

            // 5. Store addons if any
            foreach ($addons as $addon) {
                $booking->addons()->create([
                    'addon_type' => $addon['addon_type'],
                    'quantity' => (int) ($addon['quantity'] ?? 1),
                    'unit_price' => (float) (\App\Services\PricingService::ADDON_RATES[(string) $addon['addon_type']] ?? 0.0),
                ]);
            }

            return $booking;
        });
    }


    /**
     * Allocate one specific vehicle under a model for the requested route.
     * Serializes model allocations and delegates the actual hold and pricing
     * to holdBooking(), which rechecks vehicle availability under its row lock.
     *
     * Retries must use the same model, customer, route, dates and key.
     *
     * @param array<string, mixed> $params
     */
    public function holdModelBooking(array $params): Booking
    {
        return DB::transaction(function () use ($params): Booking {
            $modelId = (int) $params['bike_model_id'];
            $model = BikeModel::whereKey($modelId)->lockForUpdate()->firstOrFail();
            $key = (string) $params['idempotency_key'];
            $userId = (int) $params['user_id'];
            $pickupId = (int) $params['pickup_store_id'];
            $returnId = (int) $params['return_store_id'];

            $existing = Booking::query()->where('idempotency_key', $key)->first();
            if ($existing !== null) {
                $matches = (int) $existing->user_id === $userId
                    && (int) ($existing->bike_model_id ?? 0) === $modelId
                    && (int) $existing->pickup_store_id === $pickupId
                    && (int) $existing->return_store_id === $returnId
                    && app(BookingPickupPoints::class)->sameAsBooking($existing, $params)
                    && $existing->start_date->toDateString() === Carbon::parse($params['start_date'])->toDateString()
                    && $existing->end_date->toDateString() === Carbon::parse($params['end_date'])->toDateString()
                    && $existing->channel === BookingChannel::ONLINE;
                if (! $matches) {
                    throw \Illuminate\Validation\ValidationException::withMessages([
                        'idempotency_key' => 'This request key was already used for a different booking.',
                    ]);
                }

                return $existing;
            }

            if (! $model->is_active
                || ! Store::whereKey($pickupId)->where('status', StoreStatus::ACTIVE)->exists()
                || ! Store::whereKey($returnId)->where('status', StoreStatus::ACTIVE)->exists()) {
                throw new BikeNotAvailableException('This model or route is not currently available.');
            }

            $candidates = Bike::query()
                ->where('bike_model_id', $modelId)
                ->where('status', BikeStatus::AVAILABLE)
                ->when(\Illuminate\Support\Facades\Schema::hasColumn('bikes', 'compliance_hold'), fn ($q) => $q->where('compliance_hold', false))
                ->orderBy('id')
                ->get();

            foreach ($candidates as $bike) {
                if (! $this->checkAvailability(
                    $bike,
                    $params['start_date'],
                    $params['end_date'],
                    null,
                    $pickupId,
                    $returnId
                )) {
                    continue;
                }

                // The hold path independently locks the vehicle, checks its
                // schedule, and calculates authoritative pricing.
                return $this->holdBooking([
                    ...$params,
                    'bike_id' => $bike->id,
                    'channel' => BookingChannel::ONLINE,
                ]);
            }

            throw new BikeNotAvailableException(
                'No vehicles of this model are available for the selected route and dates.'
            );
        });
    }

    /**
     * Atomically allocate and hold multiple bike units (same or mixed models)
     * under a single parent booking reference.
     *
     * @param  array<string, mixed>  $params
     */
    public function holdGroupBooking(array $params): Booking
    {
        return DB::transaction(function () use ($params): Booking {
            $rawItems = $params['items'] ?? [];
            $mergedQuantities = [];
            foreach ($rawItems as $entry) {
                $mId = (int) ($entry['bike_model_id'] ?? 0);
                $qty = (int) ($entry['quantity'] ?? 0);
                if ($mId > 0 && $qty > 0) {
                    $mergedQuantities[$mId] = ($mergedQuantities[$mId] ?? 0) + $qty;
                }
            }

            if ($mergedQuantities === []) {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'items' => 'Select at least one bike to book.',
                ]);
            }

            $totalRequested = array_sum($mergedQuantities);
            if ($totalRequested > 20) {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'items' => 'A single group booking can include at most 20 bikes.',
                ]);
            }

            ksort($mergedQuantities);
            $key = (string) $params['idempotency_key'];
            $userId = (int) $params['user_id'];
            $pickupId = (int) $params['pickup_store_id'];
            $returnId = (int) $params['return_store_id'];
            $start = Carbon::parse($params['start_date'])->startOfDay()->toDateString();
            $end = Carbon::parse($params['end_date'])->startOfDay()->toDateString();

            $existing = Booking::query()->where('idempotency_key', $key)->first();
            if ($existing !== null) {
                $matches = (int) $existing->user_id === $userId
                    && (int) $existing->pickup_store_id === $pickupId
                    && (int) $existing->return_store_id === $returnId
                    && app(BookingPickupPoints::class)->sameAsBooking($existing, $params)
                    && $existing->start_date->toDateString() === $start
                    && $existing->end_date->toDateString() === $end
                    && $existing->channel === BookingChannel::ONLINE;
                if (! $matches) {
                    throw \Illuminate\Validation\ValidationException::withMessages([
                        'idempotency_key' => 'This request key was already used for a different booking.',
                    ]);
                }

                return $existing;
            }

            $pickupStore = Store::findOrFail($pickupId);
            $returnStore = Store::findOrFail($returnId);
            if ($pickupStore->status !== StoreStatus::ACTIVE || $returnStore->status !== StoreStatus::ACTIVE) {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'return_store_id' => 'Pickup and return branches must both be active.',
                ]);
            }

            $selectedPoints = app(BookingPickupPoints::class)->resolve($params);
            $locationCharges = app(BookingLocationFees::class)->forSelection($selectedPoints);
            $couponCode = $params['coupon_code'] ?? null;
            $addons = $params['addons'] ?? [];

            $allocatedUnits = [];
            $groupSummary = [];

            foreach ($mergedQuantities as $modelId => $qty) {
                $model = BikeModel::whereKey($modelId)->lockForUpdate()->firstOrFail();
                if (! $model->is_active) {
                    throw new BikeNotAvailableException("{$model->brand} {$model->name} is not currently active.");
                }

                $candidates = Bike::query()
                    ->where('bike_model_id', $modelId)
                    ->where('status', BikeStatus::AVAILABLE)
                ->when(\Illuminate\Support\Facades\Schema::hasColumn('bikes', 'compliance_hold'), fn ($q) => $q->where('compliance_hold', false))
                    ->orderByRaw('CASE WHEN current_store_id = ? THEN 0 ELSE 1 END', [$pickupId])
                    ->orderBy('id')
                    ->get();

                $pickedForModel = [];
                foreach ($candidates as $candidate) {
                    if (count($pickedForModel) >= $qty) {
                        break;
                    }
                    $lockedBike = Bike::whereKey($candidate->id)->lockForUpdate()->first();
                    if (! $lockedBike || $lockedBike->status !== BikeStatus::AVAILABLE || ($lockedBike->compliance_hold ?? false)) {
                        continue;
                    }
                    if (! $this->checkAvailability($lockedBike, $start, $end, null, $pickupId, $returnId)) {
                        continue;
                    }
                    $pickedForModel[] = $lockedBike;
                }

                if (count($pickedForModel) < $qty) {
                    $avail = count($pickedForModel);
                    throw new BikeNotAvailableException(
                        "Only {$avail} unit(s) of {$model->brand} {$model->name} are available for the selected branch and dates."
                    );
                }

                $modelTotal = 0.0;
                foreach ($pickedForModel as $idx => $bike) {
                    // Apply addons/coupon on the first unit of the group only so they aren't multiplied N times unless desired.
                    $isFirstOverall = count($allocatedUnits) === 0;
                    $unitQuote = $this->pricingService->calculateQuote(
                        bike: $bike,
                        startDate: $start,
                        endDate: $end,
                        pickupStore: $pickupId,
                        returnStore: $returnId,
                        couponCode: $isFirstOverall ? $couponCode : null,
                        addons: $isFirstOverall ? $addons : [],
                        userId: $userId,
                        pickupTime: $params['pickup_time'] ?? null,
                        returnTime: $params['return_time'] ?? null,
                    );

                    if ($locationCharges['location_fee_amount'] > 0) {
                        $unitQuote['total_amount'] = round((float) $unitQuote['total_amount'] + (float) $locationCharges['location_fee_amount'], 2);
                        $unitQuote['price_breakdown_json'] = [
                            ...$unitQuote['price_breakdown_json'],
                            ...$locationCharges,
                            'total_amount' => $unitQuote['total_amount'],
                        ];
                    } else {
                        $unitQuote['price_breakdown_json'] = [
                            ...$unitQuote['price_breakdown_json'],
                            ...$locationCharges,
                        ];
                    }

                    $unitQuote = BikeBookingPayments::waiveDeposit($unitQuote);
                    $modelTotal = round($modelTotal + (float) $unitQuote['total_amount'], 2);

                    $allocatedUnits[] = [
                        'bike' => $bike,
                        'model' => $model,
                        'quote' => $unitQuote,
                    ];
                }

                $groupSummary[] = [
                    'bike_model_id' => $model->id,
                    'brand' => $model->brand,
                    'name' => $model->name,
                    'quantity' => $qty,
                    'subtotal' => $modelTotal,
                ];
            }

            $baseAmount = round(array_sum(array_map(fn ($u) => (float) $u['quote']['base_amount'], $allocatedUnits)), 2);
            $adjAmount = round(array_sum(array_map(fn ($u) => (float) $u['quote']['pricing_adjustments_amount'], $allocatedUnits)), 2);
            $oneWayAmount = round(array_sum(array_map(fn ($u) => (float) $u['quote']['one_way_fee_amount'], $allocatedUnits)), 2);
            $addonAmount = round(array_sum(array_map(fn ($u) => (float) $u['quote']['addon_amount'], $allocatedUnits)), 2);
            $discountAmount = round(array_sum(array_map(fn ($u) => (float) $u['quote']['discount_amount'], $allocatedUnits)), 2);
            $grossTotal = round(array_sum(array_map(fn ($u) => (float) $u['quote']['total_amount'], $allocatedUnits)), 2);

            $primaryQuote = $allocatedUnits[0]['quote'];
            $gst = app(BikeGstQuote::class)->calculate(
                $grossTotal,
                $primaryQuote['gst_rate'] ?? null,
                $primaryQuote['sac_code'] ?? null
            );

            $lockedCoupon = null;
            if (! empty($couponCode) && $discountAmount > 0) {
                $lockedCoupon = \App\Models\Coupon::where('code', strtoupper(trim((string) $couponCode)))
                    ->lockForUpdate()
                    ->first();
                if ($lockedCoupon !== null) {
                    if ($lockedCoupon->max_uses_total !== null && $lockedCoupon->usages()->count() >= $lockedCoupon->max_uses_total) {
                        throw \Illuminate\Validation\ValidationException::withMessages([
                            'coupon_code' => 'This coupon has reached its maximum usage limit.',
                        ]);
                    }
                    if ($lockedCoupon->max_uses_per_user !== null && $lockedCoupon->usages()->where('user_id', $userId)->count() >= $lockedCoupon->max_uses_per_user) {
                        throw \Illuminate\Validation\ValidationException::withMessages([
                            'coupon_code' => 'You have already reached the usage limit for this coupon.',
                        ]);
                    }
                }
            }

            $combinedBreakdown = [
                ...$primaryQuote['price_breakdown_json'],
                'is_group_booking' => true,
                'unit_count' => count($allocatedUnits),
                'group_items' => $groupSummary,
                'base_amount' => $baseAmount,
                'pricing_adjustments_amount' => $adjAmount,
                'one_way_fee_amount' => $oneWayAmount,
                'addon_amount' => $addonAmount,
                'discount_amount' => $discountAmount,
                'deposit_amount' => 0.0,
                'deposit_waived' => true,
                'bike_gst' => $gst,
                'gst_rate' => $gst['gst_rate_percent'] ?? $primaryQuote['gst_rate'] ?? 18.0,
                'sac_code' => $gst['sac_code'],
                'taxable_amount' => $gst['taxable_amount'],
                'cgst_amount' => $gst['cgst_amount'],
                'sgst_amount' => $gst['sgst_amount'],
                'tax_amount' => $gst['gst_amount'],
                'is_tax_inclusive' => $gst['is_tax_inclusive'],
                'total_amount' => $gst['total_after_gst'],
            ];

            $booking = Booking::create([
                'booking_reference' => $this->generateBookingReference(),
                'bike_id' => $allocatedUnits[0]['bike']->id,
                'bike_model_id' => $allocatedUnits[0]['model']->id,
                'user_id' => $userId,
                'pickup_store_id' => $pickupId,
                'return_store_id' => $returnId,
                ...$selectedPoints,
                'channel' => BookingChannel::ONLINE,
                'status' => BookingStatus::HELD,
                'start_date' => $start,
                'end_date' => $end,
                'base_amount' => $baseAmount,
                'pricing_adjustments_amount' => $adjAmount,
                'one_way_fee_amount' => $oneWayAmount,
                'addon_amount' => $addonAmount,
                'discount_amount' => $discountAmount,
                'deposit_amount' => 0.0,
                'total_amount' => $gst['total_after_gst'],
                'gst_rate' => $gst['gst_rate_percent'] ?? 18.0,
                'sac_code' => $gst['sac_code'] ?? '9973',
                'taxable_amount' => $gst['taxable_amount'] ?? 0.0,
                'cgst_amount' => $gst['cgst_amount'] ?? 0.0,
                'sgst_amount' => $gst['sgst_amount'] ?? 0.0,
                'tax_amount' => $gst['gst_amount'] ?? 0.0,
                'is_tax_inclusive' => $gst['is_tax_inclusive'] ?? true,
                'price_breakdown_json' => $combinedBreakdown,
                'held_until' => now()->addMinutes(10),
                'idempotency_key' => $key,
                'utm_source' => $params['utm_source'] ?? request()?->input('utm_source'),
                'utm_medium' => $params['utm_medium'] ?? request()?->input('utm_medium'),
                'utm_campaign' => $params['utm_campaign'] ?? request()?->input('utm_campaign'),
                'gclid' => $params['gclid'] ?? request()?->input('gclid'),
            ]);

            foreach ($allocatedUnits as $unit) {
                $booking->items()->create([
                    'bike_id' => $unit['bike']->id,
                    'bike_model_id' => $unit['model']->id,
                    'base_amount' => $unit['quote']['base_amount'],
                    'pricing_adjustments_amount' => $unit['quote']['pricing_adjustments_amount'],
                    'one_way_fee_amount' => $unit['quote']['one_way_fee_amount'],
                    'discount_amount' => $unit['quote']['discount_amount'],
                    'total_amount' => $unit['quote']['total_amount'],
                    'price_breakdown_json' => $unit['quote']['price_breakdown_json'],
                ]);
            }

            if ($lockedCoupon !== null) {
                \App\Models\CouponUsage::create([
                    'coupon_id' => $lockedCoupon->id,
                    'user_id' => $userId,
                    'booking_id' => $booking->id,
                ]);
            }

            foreach ($addons as $addon) {
                $booking->addons()->create([
                    'addon_type' => $addon['addon_type'],
                    'quantity' => (int) ($addon['quantity'] ?? 1),
                    'unit_price' => (float) (\App\Services\PricingService::ADDON_RATES[(string) $addon['addon_type']] ?? 0.0),
                ]);
            }

            return $booking;
        });
    }

    /**
     * Release expired held bookings back to available.
     */
    public function releaseExpiredHolds(): int
    {
        return Booking::where('status', BookingStatus::HELD->value)
            ->where('held_until', '<', now())
            ->update(['status' => BookingStatus::EXPIRED->value]);
    }

    /**
     * Generate a unique human-readable booking reference (e.g. BK-2026-XXXXX).
     */
    protected function generateBookingReference(): string
    {
        do {
            $reference = 'BK-' . date('Y') . '-' . strtoupper(Str::random(6));
        } while (Booking::where('booking_reference', $reference)->exists());

        return $reference;
    }

    /**
     * Create a concurrency-safe ServiceBooking with row-level locking on the ServiceItem.
     *
     * @param array<string, mixed> $params
     * @throws ServiceItemNotAvailableException
     */
    public function createServiceBooking(array $params): ServiceBooking
    {
        $serviceItemId = $params['service_item_id'] ?? null;
        $serviceType = (string) $params['service_type'];
        $startDateTime = $params['start_datetime'];
        $endDateTime = $params['end_datetime'] ?? null;
        $quantity = (int) ($params['quantity'] ?? 1);

        return DB::transaction(function () use (
            $serviceItemId,
            $serviceType,
            $startDateTime,
            $endDateTime,
            $quantity,
            $params
        ): ServiceBooking {
            $item = null;
            if (! empty($serviceItemId)) {
                // Acquire row-level lock on the specific ServiceItem
                $item = ServiceItem::where('id', (int) $serviceItemId)->lockForUpdate()->firstOrFail();
            } else {
                // If no specific item ID, lock the first available item matching this service type
                $item = ServiceItem::where('service_type', $serviceType)
                    ->where('status', 'available')
                    ->lockForUpdate()
                    ->first();
            }

            if ($item !== null) {
                // 1. Check status
                if (! $item->isAvailable()) {
                    throw new ServiceItemNotAvailableException(
                        "Service item '{$item->name}' is currently unavailable ({$item->status})."
                    );
                }

                // 2. Check live availability and capacity for requested datetime window
                $isAvailable = $item->checkAvailability(
                    startDateTime: $startDateTime,
                    endDateTime: $endDateTime,
                    requestedQuantity: $quantity
                );

                if (! $isAvailable) {
                    throw new ServiceItemNotAvailableException(
                        "Service item '{$item->name}' is not available for the requested time or capacity is exhausted."
                    );
                }

                $params['service_item_id'] = $item->id;
                if (isset($params['store_id']) && $item->store_id !== null && (int) $params['store_id'] !== (int) $item->store_id) {
                    throw new ServiceItemNotAvailableException('Service item belongs to another branch.');
                }
                $params['store_id'] = $item->store_id;
            }

            // Generate booking number if not provided
            if (empty($params['booking_number'])) {
                $prefix = match ($serviceType) {
                    'two_wheelers' => 'TW',
                    'taxi' => 'TX',
                    'boating' => 'BT',
                    'scuba' => 'SC',
                    'homestay' => 'HS',
                    'guide' => 'GD',
                    'tours' => 'TR',
                    default => 'SRV',
                };
                $dateCode = Carbon::now()->format('ymd');
                $randomCode = strtoupper(Str::random(4));
                $params['booking_number'] = "GKW-{$prefix}-{$dateCode}-{$randomCode}";
            }

            $booking = ServiceBooking::create($params);

            // Decrement availability / update live status for discrete items if booking covers the current moment
            if ($item !== null && ($booking->status === 'confirmed' || $booking->status === 'in_progress')) {
                $now = now();
                $start = Carbon::parse($startDateTime);
                $end = $endDateTime ? Carbon::parse($endDateTime) : $start->copy()->endOfDay();
                if ($now->between($start, $end)) {
                    $item->decrementAvailability($quantity);
                }
            }

            return $booking;
        });
    }

    /**
     * Check if a service item is available for a given datetime window.
     */
    public function checkServiceItemAvailability(
        int|ServiceItem $serviceItem,
        CarbonInterface|string $startDateTime,
        CarbonInterface|string|null $endDateTime = null,
        int $quantity = 1,
        ?int $excludeBookingId = null
    ): bool {
        $item = $serviceItem instanceof ServiceItem ? $serviceItem : ServiceItem::findOrFail($serviceItem);

        return $item->checkAvailability(
            startDateTime: $startDateTime,
            endDateTime: $endDateTime,
            requestedQuantity: $quantity,
            excludeBookingId: $excludeBookingId
        );
    }

    /**
     * Confirm a service booking with row-level locking on the ServiceItem.
     *
     * @throws ServiceItemNotAvailableException
     */
    public function confirmServiceBooking(int|ServiceBooking $booking): ServiceBooking
    {
        $bookingModel = $booking instanceof ServiceBooking ? $booking : ServiceBooking::findOrFail($booking);

        return DB::transaction(function () use ($bookingModel): ServiceBooking {
            if ($bookingModel->service_item_id) {
                $item = ServiceItem::where('id', $bookingModel->service_item_id)->lockForUpdate()->firstOrFail();

                if (! $item->isAvailable() && $bookingModel->status !== 'confirmed') {
                    throw new ServiceItemNotAvailableException("Service item '{$item->name}' is currently unavailable ({$item->status}).");
                }

                $isAvailable = $item->checkAvailability(
                    startDateTime: $bookingModel->start_datetime,
                    endDateTime: $bookingModel->end_datetime,
                    requestedQuantity: (int) $bookingModel->quantity,
                    excludeBookingId: $bookingModel->id
                );

                if (! $isAvailable && $bookingModel->status !== 'confirmed') {
                    throw new ServiceItemNotAvailableException("Service item '{$item->name}' has no available capacity for the requested booking window.");
                }

                $item->decrementAvailability((int) $bookingModel->quantity);
            }

            $bookingModel->update(['status' => 'confirmed']);

            return $bookingModel->refresh();
        });
    }

    /**
     * Create a concurrency-safe hold on a service booking.
     */
    public function holdServiceBooking(array $params): ServiceBooking
    {
        return app(ServiceAvailabilityService::class)->holdServiceBooking($params);
    }

    /**
     * Release expired held service bookings.
     */
    public function releaseExpiredServiceHolds(): int
    {
        return app(ServiceAvailabilityService::class)->releaseExpiredServiceHolds();
    }
}
