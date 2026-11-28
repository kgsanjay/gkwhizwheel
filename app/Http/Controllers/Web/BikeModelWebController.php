<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Enums\BikeStatus;
use App\Enums\StoreStatus;
use App\Http\Controllers\Controller;
use App\Models\BikeModel;
use App\Models\PickupPoint;
use App\Models\Store;
use App\Services\BikeBookingPayments;
use App\Services\BookingLocationFees;
use App\Services\PricingService;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class BikeModelWebController extends Controller
{
    public function show(int $id, Request $request, ?string $slug = null): Response|RedirectResponse
    {
        $model = BikeModel::query()->where('is_active', true)
            ->with(['category:id,name,base_daily_rate', 'branchPrices'])
            ->withCount('bikes')
            ->withCount(['bikes as available_units_count' => fn ($q) => $q->where('status', BikeStatus::AVAILABLE)])
            ->findOrFail($id);

        // Do not index empty catalog entries or leak individual registrations.
        abort_if($model->bikes_count === 0, 404);

        $canonicalSlug = Str::slug($model->brand.' '.$model->name);
        if ($slug !== $canonicalSlug) {
            return redirect()->route('services.bikes.models.show', [
                'id' => $model->id, 'slug' => $canonicalSlug,
            ], 301);
        }

        $params = $request->validate([
            'pickup_store_id' => ['nullable', 'integer', 'exists:stores,id'],
            'return_store_id' => ['nullable', 'integer', 'exists:stores,id'],
            'pickup_point_id' => ['nullable', 'integer', 'exists:pickup_points,id'],
            'return_point_id' => ['nullable', 'integer', 'exists:pickup_points,id'],
            'start_date' => ['nullable', 'date_format:Y-m-d'],
            'end_date' => ['nullable', 'date_format:Y-m-d'],
            'pickup_time' => ['nullable', 'date_format:H:i'],
            'return_time' => ['nullable', 'date_format:H:i'],
        ]);

        $representative = $model->bikes()
            ->whereNotNull('primary_image_path')
            ->orderBy('id')->first(['primary_image_path']);

        $imagePath = $model->primary_image_path ?: $representative?->primary_image_path;

        $stores = Store::query()
            ->where('status', StoreStatus::ACTIVE)
            ->with(['pickupPoints' => fn ($q) => $q->where('is_active', true)->orderBy('sort_order')->orderBy('name')])
            ->orderBy('name')
            ->get(['id', 'name', 'city', 'address_line', 'phone']);

        $branchPrices = $model->branchPrices->mapWithKeys(fn ($bp): array => [
            (string) $bp->store_id => [
                'weekday_rate' => (float) $bp->weekday_rate,
                'weekend_rate' => (float) $bp->weekend_rate,
            ],
        ])->all();

        $defaultStoreId = (int) ($params['pickup_store_id'] ?? $stores->first()?->id ?? 0);
        $returnStoreId = (int) ($params['return_store_id'] ?? $defaultStoreId);
        $istToday = Carbon::now('Asia/Kolkata')->toDateString();
        $istTomorrow = Carbon::now('Asia/Kolkata')->addDay()->toDateString();
        $quoteStart = $params['start_date'] ?? $istToday;
        $quoteEnd = $params['end_date'] ?? ($quoteStart > $istTomorrow ? $quoteStart : $istTomorrow);
        $quotePickupTime = $params['pickup_time'] ?? '09:00';
        $quoteReturnTime = $params['return_time'] ?? '08:00';

        $initialQuote = null;
        if ($defaultStoreId > 0) {
            $pickupStoreModel = $stores->firstWhere('id', $defaultStoreId);
            $returnStoreModel = $stores->firstWhere('id', $returnStoreId) ?? $pickupStoreModel;
            $repBike = $model->bikes()
                ->where('status', BikeStatus::AVAILABLE)
                ->orderByRaw('CASE WHEN current_store_id = ? THEN 0 ELSE 1 END', [$defaultStoreId])
                ->orderBy('id')
                ->first() ?? $model->bikes()->orderBy('id')->first();

            if ($repBike && $pickupStoreModel && $returnStoreModel) {
                try {
                    $quote = app(PricingService::class)->calculateQuote(
                        bike: $repBike,
                        startDate: $quoteStart,
                        endDate: $quoteEnd,
                        pickupStore: $pickupStoreModel,
                        returnStore: $returnStoreModel,
                        pickupTime: $quotePickupTime,
                        returnTime: $quoteReturnTime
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
                        $quote['total_amount'] = round((float) $quote['total_amount'] + (float) $fees['location_fee_amount'], 2);
                        $quote['price_breakdown_json'] = [
                            ...$quote['price_breakdown_json'],
                            ...$fees,
                            'total_amount' => $quote['total_amount'],
                        ];
                    }

                    $quote = BikeBookingPayments::waiveDeposit($quote);
                    $initialQuote = [
                        'pickup_store_id' => (string) $defaultStoreId,
                        'return_store_id' => (string) $returnStoreModel->id,
                        'pickup_point_id' => $pickupPt ? (string) $pickupPt->id : '',
                        'return_point_id' => $returnPt ? (string) $returnPt->id : '',
                        'start_date' => $quoteStart,
                        'end_date' => $quoteEnd,
                        'pickup_time' => $quotePickupTime,
                        'return_time' => $quoteReturnTime,
                        'total_amount' => (float) $quote['total_amount'],
                        'days' => (int) ($quote['price_breakdown_json']['days'] ?? 1),
                        'daily_breakdown' => $quote['price_breakdown_json']['daily_breakdown'] ?? [],
                    ];
                } catch (\Throwable) {
                    $initialQuote = null;
                }
            }
        }

        return Inertia::render('Bikes/ModelShow', [
            'model' => [
                'id' => $model->id,
                'brand' => $model->brand,
                'name' => $model->name,
                'description' => $model->description,
                'category_id' => $model->category_id,
                'category_name' => $model->category?->name,
                'fuel_type' => $model->fuel_type->value,
                'transmission' => $model->transmission->value,
                'total_units' => $model->bikes_count,
                'available_units_now' => $model->available_units_count,
                'indicative_daily_rate' => $model->category?->base_daily_rate === null
                    ? null : (float) $model->category->base_daily_rate,
                'gst_rate' => $model->effectiveGstRate(),
                'sac_code' => $model->effectiveSacCode(),
                'branch_prices' => $branchPrices,
                'primary_image_url' => $imagePath
                    ? (str_starts_with($imagePath, 'http') || str_starts_with($imagePath, '/')
                        ? $imagePath
                        : Storage::disk('public')->url($imagePath))
                    : null,
                'canonical_path' => '/services/bikes/models/'.$model->id.'/'.$canonicalSlug,
            ],
            'stores' => $stores->map(fn (Store $store): array => [
                'id' => $store->id,
                'name' => $store->name,
                'city' => $store->city,
                'slug' => Str::slug($store->city ?: $store->name),
                'address_line' => $store->address_line,
                'phone' => $store->phone,
                'pickup_points' => $store->pickupPoints->map(fn ($point): array => [
                    'id' => $point->id,
                    'name' => $point->name,
                    'landmark' => $point->landmark,
                    'delivery_fee' => (float) ($point->delivery_fee ?? 0),
                    'pickup_fee' => (float) ($point->pickup_fee ?? $point->delivery_fee ?? 0),
                    'return_fee' => (float) ($point->return_fee ?? $point->delivery_fee ?? 0),
                    'supports_pickup' => (bool) $point->supports_pickup,
                    'supports_return' => (bool) $point->supports_return,
                ])->values()->all(),
            ])->values()->all(),
            'initialFilters' => $params,
            'initialQuote' => $initialQuote,
        ]);
    }
}
