<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Enums\StoreStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\BikeResource;
use App\Models\Bike;
use App\Models\BikeModel;
use App\Models\PickupPoint;
use App\Models\ServiceItem;
use App\Models\Store;
use App\Services\BikeBookingPayments;
use App\Services\BookingLocationFees;
use App\Services\PricingService;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * A shareable, server-validated checkout entry point.
 * No holds or payments are created by loading this GET page.
 */
final class BikeCheckoutWebController extends Controller
{
    public function show(Request $request): Response
    {
        $rawItems = $request->input('items');
        $parsedItems = [];
        if (is_string($rawItems) && trim($rawItems) !== '') {
            $decoded = json_decode($rawItems, true);
            if (is_array($decoded)) {
                foreach ($decoded as $entry) {
                    if (is_array($entry) && isset($entry['bike_model_id'], $entry['quantity'])) {
                        $mId = (int) $entry['bike_model_id'];
                        $qty = (int) $entry['quantity'];
                        if ($mId > 0 && $qty > 0) {
                            $parsedItems[$mId] = ($parsedItems[$mId] ?? 0) + $qty;
                        }
                    }
                }
            }
        } elseif (is_array($rawItems)) {
            foreach ($rawItems as $k => $v) {
                if (is_array($v) && isset($v['bike_model_id'], $v['quantity'])) {
                    $mId = (int) $v['bike_model_id'];
                    $qty = (int) $v['quantity'];
                } else {
                    $mId = (int) $k;
                    $qty = (int) $v;
                }
                if ($mId > 0 && $qty > 0) {
                    $parsedItems[$mId] = ($parsedItems[$mId] ?? 0) + $qty;
                }
            }
        }

        $hasGroupItems = count($parsedItems) > 0;

        $params = $request->validate([
            'bike_id' => $hasGroupItems ? ['nullable', 'integer', 'exists:bikes,id'] : ['required_without:bike_model_id', 'prohibits:bike_model_id', 'integer', 'exists:bikes,id'],
            'bike_model_id' => $hasGroupItems ? ['nullable', 'integer', 'exists:bike_models,id'] : ['required_without:bike_id', 'prohibits:bike_id', 'integer', 'exists:bike_models,id'],
            'start_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:today'],
            'end_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:start_date'],
            'pickup_store_id' => ['required', 'integer', 'exists:stores,id'],
            'return_store_id' => ['required', 'integer', 'exists:stores,id'],
            'pickup_point_id' => ['nullable', 'integer', 'exists:pickup_points,id'],
            'return_point_id' => ['nullable', 'integer', 'exists:pickup_points,id'],
            'custom_pickup_location' => ['nullable', 'string', 'max:255'],
            'custom_pickup_maps_url' => ['nullable', 'url:http,https', 'max:500'],
            'custom_drop_location' => ['nullable', 'string', 'max:255'],
            'custom_drop_maps_url' => ['nullable', 'url:http,https', 'max:500'],
            'pickup_time' => ['nullable', 'string', 'max:10'],
            'return_time' => ['nullable', 'string', 'max:10'],
            'coupon_code' => ['nullable', 'string', 'max:50'],
            'addons' => ['nullable', 'json', 'max:2000'],
        ]);

        $addons = json_decode($params['addons'] ?? '[]', true);
        if (! is_array($addons) || count($addons) > 10) {
            throw ValidationException::withMessages(['addons' => 'Invalid booking add-ons.']);
        }
        foreach ($addons as $addon) {
            if (! is_array($addon)
                || ! isset($addon['addon_type'], $addon['quantity'])
                || ! in_array($addon['addon_type'], array_keys(\App\Services\PricingService::ADDON_RATES), true)
                || ! is_numeric($addon['quantity'])
                || (int) $addon['quantity'] < 1
                || (int) $addon['quantity'] > 10) {
                throw ValidationException::withMessages(['addons' => 'Invalid booking add-on selection.']);
            }
        }

        $pickup = Store::query()->where('status', StoreStatus::ACTIVE)
            ->findOrFail((int) $params['pickup_store_id']);
        $return = Store::query()->where('status', StoreStatus::ACTIVE)
            ->findOrFail((int) $params['return_store_id']);

        if (! empty($params['coupon_code'])) {
            $coupon = \App\Models\Coupon::where('code', strtoupper(trim($params['coupon_code'])))
                ->where('is_active', true)
                ->first();
            if ($coupon && $coupon->store_id !== null && (int) $coupon->store_id !== (int) $pickup->id) {
                throw ValidationException::withMessages([
                    'coupon_code' => 'This coupon is not valid for the selected pickup branch.',
                ]);
            }
        }

        $groupItems = [];
        $bikeModelId = $params['bike_model_id'] ?? null;

        if ($hasGroupItems) {
            if (array_sum($parsedItems) > 20) {
                throw ValidationException::withMessages(['items' => 'A group booking can include at most 20 bikes.']);
            }

            $pickupPt = ! empty($params['pickup_point_id']) ? PickupPoint::find((int) $params['pickup_point_id']) : null;
            $returnPt = ! empty($params['return_point_id']) ? PickupPoint::find((int) $params['return_point_id']) : null;
            $fees = ($pickupPt || $returnPt)
                ? app(BookingLocationFees::class)->forSelection(['pickup_point' => $pickupPt, 'return_point' => $returnPt])
                : null;

            $totalBase = 0.0;
            $totalAdj = 0.0;
            $totalOneWay = 0.0;
            $totalLoc = 0.0;
            $totalGross = 0.0;
            $primaryModelQuote = null;
            $primaryBikeData = null;

            foreach ($parsedItems as $mId => $qty) {
                $model = BikeModel::query()->where('is_active', true)->with(['category'])->findOrFail($mId);
                $imagePath = $model->primary_image_path;
                $imageUrl = $imagePath
                    ? (str_starts_with($imagePath, 'http') || str_starts_with($imagePath, '/')
                        ? $imagePath
                        : \Illuminate\Support\Facades\Storage::disk('public')->url($imagePath))
                    : '/images/bikes/honda-activa.webp';

                $branchPrice = \App\Models\BranchBikeModelPrice::where('store_id', $pickup->id)
                    ->where('bike_model_id', $model->id)
                    ->first();
                $weekdayRate = $branchPrice?->weekday_rate ?? $model->category?->base_daily_rate ?? 500.0;
                $weekendRate = $branchPrice?->weekend_rate ?? ($weekdayRate * 1.2);

                $repBike = $model->bikes()
                    ->where('status', \App\Enums\BikeStatus::AVAILABLE)
                    ->orderByRaw('CASE WHEN current_store_id = ? THEN 0 ELSE 1 END', [$pickup->id])
                    ->orderBy('id')
                    ->first() ?? $model->bikes()->orderBy('id')->first();

                $unitTotal = (float) $weekdayRate;
                $unitTaxable = $unitTotal;
                $unitGst = 0.0;
                if ($repBike) {
                    $q = app(PricingService::class)->calculateQuote(
                        bike: $repBike,
                        startDate: $params['start_date'],
                        endDate: $params['end_date'],
                        pickupStore: $pickup,
                        returnStore: $return,
                        pickupTime: $params['pickup_time'] ?? '09:00',
                        returnTime: $params['return_time'] ?? '09:00'
                    );
                    if ($fees && $fees['location_fee_amount'] > 0) {
                        $q['total_amount'] = round((float) $q['total_amount'] + (float) $fees['location_fee_amount'], 2);
                        $q['price_breakdown_json'] = [...$q['price_breakdown_json'], ...$fees, 'total_amount' => $q['total_amount']];
                    }
                    $q = BikeBookingPayments::waiveDeposit($q);
                    $unitTotal = (float) $q['total_amount'];
                    $unitTaxable = (float) ($q['taxable_amount'] ?? $unitTotal);
                    $unitGst = (float) ($q['tax_amount'] ?? 0);

                    $totalBase = round($totalBase + ((float) $q['base_amount'] * $qty), 2);
                    $totalAdj = round($totalAdj + ((float) $q['pricing_adjustments_amount'] * $qty), 2);
                    $totalOneWay = round($totalOneWay + ((float) $q['one_way_fee_amount'] * $qty), 2);
                    $totalLoc = round($totalLoc + ((float) ($q['price_breakdown_json']['location_fee_amount'] ?? 0) * $qty), 2);
                    $totalGross = round($totalGross + ($unitTotal * $qty), 2);
                    $primaryModelQuote ??= $q;
                }

                $groupItems[] = [
                    'model_id' => $model->id,
                    'bike_model_id' => $model->id,
                    'brand' => $model->brand,
                    'name' => $model->name,
                    'category_name' => $model->category?->name ?? 'Scooter',
                    'image' => $imageUrl,
                    'image_url' => $imageUrl,
                    'quantity' => $qty,
                    'unit_rate' => (float) $weekdayRate,
                    'unit_total' => $unitTotal,
                    'line_subtotal' => round($unitTaxable * $qty, 2),
                    'line_gst' => round($unitGst * $qty, 2),
                    'line_total' => round($unitTotal * $qty, 2),
                    'subtotal' => round($unitTotal * $qty, 2),
                ];

                $primaryBikeData ??= [
                    'id' => $model->id,
                    'brand' => $model->brand,
                    'name' => $model->name,
                    'model_name' => $model->name,
                    'primary_image_url' => $imageUrl,
                    'image_url' => $imageUrl,
                    'category_name' => $model->category?->name ?? 'Scooter',
                    'fuel_type' => $model->fuel_type->value ?? 'Petrol',
                    'transmission' => $model->transmission->value ?? 'Automatic',
                    'description' => $model->description,
                    'weekday_rate' => (float) $weekdayRate,
                    'weekend_rate' => (float) $weekendRate,
                ];
            }

            $bike = $primaryBikeData;
            $bikeModelId = $groupItems[0]['bike_model_id'];
            $branchSlug = \Illuminate\Support\Str::slug($pickup->city ?: $pickup->name ?: 'honnavar');
            $backUrl = "/{$branchSlug}/services/bikes";

            $gst = app(\App\Services\BikeGstQuote::class)->calculate(
                $totalGross,
                $primaryModelQuote['gst_rate'] ?? null,
                $primaryModelQuote['sac_code'] ?? null
            );
            $initialQuote = [
                'base_amount' => $totalBase,
                'pricing_adjustments_amount' => $totalAdj,
                'one_way_fee_amount' => $totalOneWay,
                'location_fee_amount' => $totalLoc,
                'deposit_amount' => 0.0,
                'total_amount' => $gst['total_after_gst'],
                'price_breakdown_json' => [
                    'days' => $primaryModelQuote['price_breakdown_json']['days'] ?? 1,
                    'base_amount' => $totalBase,
                    'pricing_adjustments_amount' => $totalAdj,
                    'one_way_fee_amount' => $totalOneWay,
                    'location_fee_amount' => $totalLoc,
                    'deposit_amount' => 0.0,
                    'deposit_waived' => true,
                    'bike_gst' => $gst,
                    'total_amount' => $gst['total_after_gst'],
                ],
            ];
        } elseif ($bikeModelId !== null) {
            $model = BikeModel::query()->where('is_active', true)
                ->with(['category'])
                ->withCount('bikes')->findOrFail((int) $bikeModelId);
            abort_if($model->bikes_count === 0, 404, 'No bike units are listed for this model.');

            $imagePath = $model->primary_image_path;
            $imageUrl = $imagePath
                ? (str_starts_with($imagePath, 'http') || str_starts_with($imagePath, '/')
                    ? $imagePath
                    : \Illuminate\Support\Facades\Storage::disk('public')->url($imagePath))
                : '/images/bikes/honda-activa.webp';

            $branchPrice = \App\Models\BranchBikeModelPrice::where('store_id', $pickup->id)
                ->where('bike_model_id', $model->id)
                ->first();
            $weekdayRate = $branchPrice?->weekday_rate ?? $model->category?->base_daily_rate ?? 500.0;
            $weekendRate = $branchPrice?->weekend_rate ?? ($weekdayRate * 1.2);

            $bike = [
                'id' => $model->id,
                'brand' => $model->brand,
                'name' => $model->name,
                'model_name' => $model->name,
                'primary_image_url' => $imageUrl,
                'image_url' => $imageUrl,
                'category_name' => $model->category?->name ?? 'Scooter',
                'fuel_type' => $model->fuel_type->value ?? 'Petrol',
                'transmission' => $model->transmission->value ?? 'Automatic',
                'description' => $model->description,
                'weekday_rate' => (float) $weekdayRate,
                'weekend_rate' => (float) $weekendRate,
            ];
            $backUrl = '/services/bikes/models/'.$model->id.'/'.\Illuminate\Support\Str::slug($model->brand.' '.$model->name);

            $initialQuote = null;
            $repBike = $model->bikes()
                ->where('status', \App\Enums\BikeStatus::AVAILABLE)
                ->orderByRaw('CASE WHEN current_store_id = ? THEN 0 ELSE 1 END', [$pickup->id])
                ->orderBy('id')
                ->first() ?? $model->bikes()->orderBy('id')->first();

            if ($repBike) {
                try {
                    $q = app(PricingService::class)->calculateQuote(
                        bike: $repBike,
                        startDate: $params['start_date'],
                        endDate: $params['end_date'],
                        pickupStore: $pickup,
                        returnStore: $return,
                        pickupTime: $params['pickup_time'] ?? '09:00',
                        returnTime: $params['return_time'] ?? '09:00'
                    );

                    $pickupPt = ! empty($params['pickup_point_id'])
                        ? PickupPoint::find((int) $params['pickup_point_id'])
                        : null;
                    $returnPt = ! empty($params['return_point_id'])
                        ? PickupPoint::find((int) $params['return_point_id'])
                        : null;

                    if ($pickupPt || $returnPt) {
                        $fees = app(BookingLocationFees::class)->forSelection([
                            'pickup_point' => $pickupPt,
                            'return_point' => $returnPt,
                        ]);
                        $q['total_amount'] = round((float) $q['total_amount'] + (float) $fees['location_fee_amount'], 2);
                        $q['price_breakdown_json'] = [
                            ...$q['price_breakdown_json'],
                            ...$fees,
                            'total_amount' => $q['total_amount'],
                        ];
                    }

                    $initialQuote = BikeBookingPayments::waiveDeposit($q);
                } catch (\Throwable) {
                    $initialQuote = null;
                }
            }
        } else {
            $unit = Bike::with(['category', 'images'])->findOrFail((int) $params['bike_id']);
            $bike = (new BikeResource($unit))->resolve();
            $backUrl = '/services/bikes/'.$unit->id;
            $initialQuote = null;
        }

        // Preserve the selected route, points, dates and times if a customer edits the trip.
        $backParams = [
            'pickup_store_id' => $pickup->id,
            'return_store_id' => $return->id,
            'start_date' => $params['start_date'],
            'end_date' => $params['end_date'],
        ];
        if (! empty($params['pickup_point_id'])) {
            $backParams['pickup_point_id'] = $params['pickup_point_id'];
        }
        if (! empty($params['return_point_id'])) {
            $backParams['return_point_id'] = $params['return_point_id'];
        }
        if (! empty($params['pickup_time'])) {
            $backParams['pickup_time'] = $params['pickup_time'];
        }
        if (! empty($params['return_time'])) {
            $backParams['return_time'] = $params['return_time'];
        }

        $backUrl .= '?'.http_build_query($backParams);

        $groupItems = array_values($groupItems);
        $totalSelectedBikes = $hasGroupItems
            ? array_sum(array_column($groupItems, 'quantity'))
            : 1;
        $advancePerBike = (float) config('booking.web_advance_amount', 100);
        $totalAmount = (float) ($initialQuote['total_amount'] ?? 0);
        $advanceAmount = $totalAmount > 0 ? min($totalAmount, round($advancePerBike * max(1, $totalSelectedBikes), 2)) : 0.0;
        $bikeGst = $initialQuote['price_breakdown_json']['bike_gst'] ?? null;
        $pricing = [
            'subtotal' => (float) ($bikeGst['taxable_amount'] ?? $initialQuote['base_amount'] ?? $totalAmount),
            'gst' => (float) ($bikeGst['gst_amount'] ?? 0),
            'total_amount' => $totalAmount,
            'advance_amount' => $advanceAmount,
            'balance_due' => max(0.0, round($totalAmount - $advanceAmount, 2)),
            'days' => (int) ($initialQuote['price_breakdown_json']['days'] ?? 1),
            'pickup_at' => $params['start_date'].' '.($params['pickup_time'] ?? '09:00'),
            'return_at' => $params['end_date'].' '.($params['return_time'] ?? '09:00'),
        ];

        $safeBike = is_array($bike) && count($bike) > 0
            ? $bike
            : ($groupItems[0] ?? [
                'id' => $bikeModelId,
                'brand' => 'GK Fleet',
                'name' => 'Rental Bike',
                'model_name' => 'Rental Bike',
                'image' => '/images/bikes/honda-activa.webp',
                'image_url' => '/images/bikes/honda-activa.webp',
                'primary_image_url' => '/images/bikes/honda-activa.webp',
                'category_name' => 'Scooter',
            ]);

        $branchSlug = $pickup->slug ?: strtolower((string) $pickup->city) ?: 'honnavar';
        $serviceRouteMap = [
            'boating' => 'boating',
            'scuba' => 'scuba',
            'homestay' => 'homestays',
        ];
        $comboUpsellOffers = ServiceItem::query()
            ->where('status', 'active')
            ->whereIn('service_type', ['boating', 'scuba', 'homestay'])
            ->where(function ($q) use ($pickup): void {
                $q->where('store_id', $pickup->id)->orWhereNull('store_id');
            })
            ->orderByRaw('CASE WHEN store_id = ? THEN 0 ELSE 1 END', [$pickup->id])
            ->orderBy('sort_order')
            ->orderBy('price_base')
            ->get()
            ->unique('service_type')
            ->take(3)
            ->values()
            ->map(function (ServiceItem $item) use ($branchSlug, $serviceRouteMap, $params): array {
                $base = (float) $item->price_base;
                $comboPrice = round($base * 0.90, 0);
                $routeSegment = $serviceRouteMap[$item->service_type] ?? $item->service_type;
                $dateParam = ! empty($params['start_date']) ? '&date=' . urlencode((string) $params['start_date']) : '';

                return [
                    'id' => $item->id,
                    'service_type' => $item->service_type,
                    'name' => $item->name,
                    'price_base' => $base,
                    'combo_price' => $comboPrice,
                    'savings' => max(0, round($base - $comboPrice, 0)),
                    'price_unit' => $item->price_unit ?? 'per booking',
                    'image_url' => $item->primary_image_url,
                    'badge' => $item->badge ?: 'Combo 10% Off',
                    'book_url' => "/{$branchSlug}/services/{$routeSegment}?combo=1{$dateParam}",
                ];
            })
            ->all();

        return Inertia::render('Bikes/Checkout', [
            'bike' => $safeBike,
            'bikeModel' => $safeBike,
            'bikeModelId' => $bikeModelId !== null ? (int) $bikeModelId : null,
            'groupItems' => $groupItems,
            'isGroupBooking' => $hasGroupItems && $totalSelectedBikes > 0,
            'totalSelectedBikes' => $totalSelectedBikes,
            'advancePerBike' => $advancePerBike,
            'pricing' => $pricing,
            'pickupStore' => $pickup->only(['id', 'name', 'city', 'slug', 'address_line', 'phone']),
            'returnStore' => $return->only(['id', 'name', 'city', 'slug', 'address_line', 'phone']),
            'comboUpsellOffers' => $comboUpsellOffers,
            'startDate' => $params['start_date'],
            'endDate' => $params['end_date'],
            'pickupTime' => $params['pickup_time'] ?? '09:00',
            'returnTime' => $params['return_time'] ?? '09:00',
            'pickupPointId' => ! empty($params['pickup_point_id']) ? (int) $params['pickup_point_id'] : null,
            'returnPointId' => ! empty($params['return_point_id']) ? (int) $params['return_point_id'] : null,
            'initialCustomPickupLocation' => (string) ($params['custom_pickup_location'] ?? ''),
            'initialCustomPickupMapsUrl' => (string) ($params['custom_pickup_maps_url'] ?? ''),
            'initialCustomDropLocation' => (string) ($params['custom_drop_location'] ?? ''),
            'initialCustomDropMapsUrl' => (string) ($params['custom_drop_maps_url'] ?? ''),
            'couponCode' => $params['coupon_code'] ?? '',
            'selectedAddons' => array_map(fn (array $addon) => [
                'addon_type' => $addon['addon_type'],
                'quantity' => (int) $addon['quantity'],
            ], $addons),
            'backUrl' => $backUrl,
            'initialQuote' => $initialQuote,
        ]);
    }
}
