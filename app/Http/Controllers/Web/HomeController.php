<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Enums\BikeStatus;
use App\Enums\BookingStatus;
use App\Enums\StoreStatus;
use App\Http\Controllers\Controller;
use App\Http\Middleware\HandleInertiaRequests;
use App\Models\Bike;
use App\Models\BikeCategory;
use App\Models\BikeModel;
use App\Models\Booking;
use App\Models\PickupPoint;
use App\Models\Review;
use App\Models\ServiceItem;
use App\Models\Store;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    /**
     * Map canonical service slugs to ServiceItem::service_type values and visual metadata.
     *
     * @var array<string, array{service_type: string, image: string, default_unit: string, desc: string}>
     */
    protected const SERVICE_META = [
        'bikes' => [
            'service_type' => 'two_wheelers',
            'image' => '/images/services/two_wheelers.webp',
            'default_unit' => 'per day',
            'desc' => 'Self-drive scooters & motorcycles with 2 free ISI helmets and ₹0 deposit.',
        ],
        'cabs' => [
            'service_type' => 'taxi',
            'image' => '/images/services/taxi.webp',
            'default_unit' => 'per km',
            'desc' => 'Clean AC sedans, SUVs & Tempo Travellers with verified local chauffeurs.',
        ],
        'homestays' => [
            'service_type' => 'homestay',
            'image' => '/images/services/homestay.webp',
            'default_unit' => 'per night',
            'desc' => 'Verified coastal cottages, riverfront rooms & heritage villas.',
        ],
        'rooms' => [
            'service_type' => 'homestay',
            'image' => '/images/services/homestay.webp',
            'default_unit' => 'per night',
            'desc' => 'Clean AC temple-view rooms and beachfront coastal stays.',
        ],
        'boating' => [
            'service_type' => 'boating',
            'image' => '/images/services/boating.webp',
            'default_unit' => 'per trip',
            'desc' => 'Sharavathi mangrove cruises, island rides & golden-hour estuary safaris.',
        ],
        'scuba' => [
            'service_type' => 'scuba',
            'image' => '/images/services/scuba.webp',
            'default_unit' => 'per person',
            'desc' => 'PADI & SSI certified Netrani Island coral reef diving with 4K GoPro footage.',
        ],
        'guide' => [
            'service_type' => 'guide',
            'image' => '/images/services/guide.webp',
            'default_unit' => 'per trip',
            'desc' => 'Native coastal storytellers for Mirjan Fort, Yana Caves & waterfall trails.',
        ],
        'tours' => [
            'service_type' => 'tours',
            'image' => '/images/services/tour.webp',
            'default_unit' => 'per booking',
            'desc' => 'All-inclusive coastal Karnataka itineraries with stays, rides & activities.',
        ],
    ];

    public function __invoke(Request $request): Response
    {
        $stores = Store::where('status', StoreStatus::ACTIVE)
            ->withCount(['bikes' => function ($query): void {
                $query->where('status', BikeStatus::AVAILABLE);
            }])
            ->orderBy('id')
            ->get();

        $activeBranch = HandleInertiaRequests::resolveActiveBranch($request);
        $activeStoreId = $activeBranch['id'] ?? $stores->first()?->id;

        $branches = $stores
            ->map(fn (Store $s): array => HandleInertiaRequests::formatBranch($s))
            ->values()
            ->all();

        $categories = BikeCategory::withCount(['bikes' => function ($query): void {
            $query->where('status', BikeStatus::AVAILABLE);
        }])->get();

        $pickupPoints = PickupPoint::where('is_active', true)
            ->orderBy('sort_order')
            ->get(['id', 'store_id', 'name', 'slug', 'address_line', 'landmark', 'delivery_fee', 'pickup_fee', 'return_fee', 'supports_pickup', 'supports_return']);

        $allBikeModels = BikeModel::where('is_active', true)
            ->with([
                'category:id,name,base_daily_rate',
                'branchPrices.store:id,name,city',
            ])
            ->withCount(['bikes' => fn ($q) => $q->where('status', BikeStatus::AVAILABLE)])
            ->orderBy('brand')
            ->orderBy('name')
            ->get();

        $startDate = $request->query('start_date');
        $endDate = $request->query('end_date');
        $pickupTime = $request->query('pickup_time', '09:00');
        $returnTime = $request->query('return_time', '08:00');

        $overlappingBookingIds = (is_string($startDate) && is_string($endDate) && $startDate !== '' && $endDate !== '')
            ? Booking::query()
                ->whereIn('status', [
                    BookingStatus::PENDING_PAYMENT,
                    BookingStatus::CONFIRMED,
                    BookingStatus::HANDED_OVER,
                ])
                ->whereDate('start_date', '<=', $endDate)
                ->whereDate('end_date', '>=', $startDate)
                ->pluck('id')
                ->all()
            : [];

        $bookedBikeIds = $overlappingBookingIds !== []
            ? array_values(array_unique(array_merge(
                Booking::whereIn('id', $overlappingBookingIds)->pluck('bike_id')->filter()->all(),
                \App\Models\BookingItem::whereIn('booking_id', $overlappingBookingIds)->pluck('bike_id')->filter()->all()
            )))
            : [];

        // Branch-scoped available unit counts per BikeModel (deduplicated by BikeModel)
        $branchBikeCounts = $activeStoreId
            ? Bike::query()
                ->where('current_store_id', $activeStoreId)
                ->where('status', BikeStatus::AVAILABLE)
                ->when($bookedBikeIds !== [], fn ($q) => $q->whereNotIn('id', $bookedBikeIds))
                ->selectRaw('bike_model_id, count(*) as total')
                ->groupBy('bike_model_id')
                ->pluck('total', 'bike_model_id')
            : collect();

        $branchStockedModelIds = $activeStoreId
            ? Bike::query()
                ->where('current_store_id', $activeStoreId)
                ->distinct()
                ->pluck('bike_model_id')
                ->filter()
                ->all()
            : [];

        $featuredBikeModels = $allBikeModels->map(function (BikeModel $model) use ($activeStoreId, $branchBikeCounts): array {
            $rep = $model->bikes()->whereNotNull('primary_image_path')->first(['primary_image_path']);
            $img = $model->primary_image_path ?: $rep?->primary_image_path;

            $branchPrice = $activeStoreId
                ? $model->branchPrices->firstWhere('store_id', $activeStoreId)
                : $model->branchPrices->first();

            $weekdayRate = (float) ($branchPrice?->weekday_rate ?? $model->branchPrices->first()?->weekday_rate ?? $model->category?->base_daily_rate ?? 0);
            $weekendRate = (float) ($branchPrice?->weekend_rate ?? $model->branchPrices->first()?->weekend_rate ?? $weekdayRate);
            $branchAvailableCount = $activeStoreId
                ? (int) ($branchBikeCounts[$model->id] ?? 0)
                : (int) $model->bikes_count;

            return [
                'id' => $model->id,
                'brand' => $model->brand,
                'name' => $model->name,
                'slug' => Str::slug($model->brand.' '.$model->name),
                'category_name' => $model->category?->name,
                'fuel_type' => $model->fuel_type->value,
                'transmission' => $model->transmission->value,
                'gst_rate' => (float) ($model->gst_rate ?? 18),
                'available_count' => $branchAvailableCount,
                'total_available_count' => (int) $model->bikes_count,
                'weekday_rate' => $weekdayRate,
                'weekend_rate' => $weekendRate,
                'indicative_daily_rate' => $weekdayRate,
                'branch_prices' => $model->branchPrices->map(fn ($bp): array => [
                    'store_id' => $bp->store_id,
                    'store_name' => $bp->store?->name,
                    'store_city' => $bp->store?->city,
                    'weekday_rate' => (float) $bp->weekday_rate,
                    'weekend_rate' => (float) $bp->weekend_rate,
                ])->values()->all(),
                'image_url' => $img
                    ? (str_starts_with($img, 'http') || str_starts_with($img, '/') ? $img : Storage::disk('public')->url($img))
                    : '/images/bikes/honda-activa.webp',
            ];
        })->values();

        $allServiceItems = ServiceItem::whereIn('status', ['available', 'active'])
            ->with(['images' => fn ($q) => $q->orderBy('sort_order'), 'store'])
            ->orderBy('sort_order')
            ->get();

        $branchServiceItems = $activeStoreId
            ? $allServiceItems->filter(fn (ServiceItem $item): bool => (int) $item->store_id === (int) $activeStoreId)->values()
            : $allServiceItems;

        $enabledServices = $activeBranch['enabled_services'] ?? [];
        $enabledServiceTypes = collect($enabledServices)
            ->map(fn (array $svc): ?string => self::SERVICE_META[$svc['slug']]['service_type'] ?? null)
            ->filter()
            ->unique()
            ->values()
            ->all();

        $minBikeRate = $featuredBikeModels
            ->filter(fn (array $m): bool => ($m['weekday_rate'] ?? 0) > 0)
            ->min('weekday_rate');

        // Build branchServices strictly from activeBranch.enabled_services
        $branchServices = collect($enabledServices)->map(function (array $svc) use ($branchServiceItems, $featuredBikeModels, $minBikeRate): array {
            $slug = $svc['slug'];
            $meta = self::SERVICE_META[$slug] ?? [
                'service_type' => $slug,
                'image' => '/images/services/two_wheelers.webp',
                'default_unit' => 'per booking',
                'desc' => '',
            ];

            if ($slug === 'bikes') {
                return [
                    ...$svc,
                    'service_type' => 'two_wheelers',
                    'image_url' => $meta['image'],
                    'description' => $meta['desc'],
                    'min_price' => $minBikeRate ? round((float) $minBikeRate) : null,
                    'price_unit' => 'per day',
                    'item_count' => $featuredBikeModels->count(),
                ];
            }

            $matching = $branchServiceItems->where('service_type', $meta['service_type']);
            $minPrice = $matching->min('price_base');
            $firstItem = $matching->first();

            return [
                ...$svc,
                'service_type' => $meta['service_type'],
                'image_url' => $firstItem?->primary_image_url ?: $meta['image'],
                'description' => $meta['desc'],
                'min_price' => $minPrice !== null ? round((float) $minPrice) : null,
                'price_unit' => $firstItem?->price_unit ?: $meta['default_unit'],
                'item_count' => $matching->count(),
            ];
        })->values()->all();

        // Featured bikes strictly scoped to activeBranch (models stocked or priced at activeStoreId)
        $featuredBikes = $featuredBikeModels
            ->filter(function (array $model) use ($activeStoreId, $branchStockedModelIds): bool {
                if (! $activeStoreId) {
                    return true;
                }
                $hasUnitAtBranch = in_array((int) $model['id'], $branchStockedModelIds, true);
                $hasPriceAtBranch = collect($model['branch_prices'] ?? [])->contains(
                    fn (array $bp): bool => (int) ($bp['store_id'] ?? 0) === (int) $activeStoreId
                );

                return $hasUnitAtBranch || $hasPriceAtBranch;
            })
            ->sortByDesc('available_count')
            ->take(8)
            ->values()
            ->all();

        // Featured non-bike items ONLY for services enabled on activeBranch
        $featuredOtherServices = $branchServiceItems
            ->filter(fn (ServiceItem $item): bool => in_array($item->service_type, $enabledServiceTypes, true))
            ->map(function (ServiceItem $item): array {
                $slugMap = [
                    'taxi' => 'cabs',
                    'homestay' => 'homestays',
                    'boating' => 'boating',
                    'scuba' => 'scuba',
                    'guide' => 'guide',
                    'tours' => 'tours',
                ];
                $serviceSlug = $slugMap[$item->service_type] ?? $item->service_type;
                $fallbackImage = self::SERVICE_META[$serviceSlug]['image'] ?? '/images/services/taxi.webp';

                return [
                    'id' => $item->id,
                    'name' => $item->name,
                    'service_type' => $item->service_type,
                    'service_slug' => $serviceSlug,
                    'category' => $item->category,
                    'description' => $item->description,
                    'price_base' => round((float) $item->price_base),
                    'price_unit' => $item->price_unit ?: (self::SERVICE_META[$serviceSlug]['default_unit'] ?? 'per booking'),
                    'capacity' => $item->capacity,
                    'duration' => $item->duration,
                    'image_url' => $item->primary_image_url ?: $fallbackImage,
                ];
            })
            ->values()
            ->all();

        $serviceCategories = $allServiceItems->groupBy('service_type')->map(fn ($items, $type): array => [
            'service_type' => $type,
            'count' => $items->count(),
            'min_price' => (float) $items->min('price_base'),
            'items' => $items->values(),
        ]);

        $reviews = Review::where('is_visible', true)
            ->with(['user:id,name', 'bike:id,registration_number,brand,model_name'])
            ->where('rating', '>=', 4)
            ->latest()
            ->take(6)
            ->get()
            ->map(fn (Review $r): array => [
                'id' => $r->id,
                'rating' => (int) $r->rating,
                'comment' => $r->comment,
                'customer_name' => $r->user?->name ?? 'Verified Traveler',
                'bike_name' => $r->bike ? trim(($r->bike->brand ?? '').' '.($r->bike->model_name ?? '')) : 'Coastal Rental',
                'created_at' => $r->created_at?->toISOString(),
            ]);

        $liveStats = [
            'active_bikes' => Bike::where('status', BikeStatus::AVAILABLE)->count(),
            'coastal_hubs' => Store::where('status', StoreStatus::ACTIVE)->count(),
            'pickup_points' => PickupPoint::where('is_active', true)->count(),
            'completed_bookings' => Booking::whereIn('status', [BookingStatus::COMPLETED, BookingStatus::RETURNED])->count(),
        ];

        return Inertia::render('Welcome', [
            'activeBranch' => $activeBranch,
            'branches' => $branches,
            'branchServices' => $branchServices,
            'featuredBikes' => $featuredBikes,
            'featuredOtherServices' => $featuredOtherServices,
            'categories' => $categories,
            'stores' => $stores,
            'pickupPoints' => $pickupPoints,
            'featuredBikeModels' => $featuredBikeModels,
            'serviceCategories' => $serviceCategories,
            'featuredServices' => $allServiceItems,
            'availableItems' => $allServiceItems,
            'reviews' => $reviews,
            'liveStats' => $liveStats,
            'filters' => [
                'branch' => $activeBranch['slug'] ?? ($branches[0]['slug'] ?? ''),
                'start_date' => is_string($startDate) ? $startDate : null,
                'end_date' => is_string($endDate) ? $endDate : null,
                'pickup_time' => is_string($pickupTime) ? $pickupTime : '09:00',
                'return_time' => is_string($returnTime) ? $returnTime : '08:00',
            ],
        ]);
    }
}
