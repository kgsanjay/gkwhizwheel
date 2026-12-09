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
use App\Models\BranchBikeModelPrice;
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
            'desc' => 'Self-drive scooters & motorcycles with 1 complimentary ISI helmet and ₹0 deposit.',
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
        $activeBranch = HandleInertiaRequests::resolveActiveBranch($request);
        $activeStoreId = $activeBranch['id'] ?? null;

        $startDate = $request->query('start_date');
        $endDate = $request->query('end_date');
        $pickupTime = $request->query('pickup_time', '09:00');
        $returnTime = $request->query('return_time', '08:00');

        $homePayload = \Illuminate\Support\Facades\Cache::remember('whizwheel:home:payload:' . ($activeStoreId ?? 'all'), 300, function () use ($activeBranch, $activeStoreId): array {
            $stores = Store::where('status', StoreStatus::ACTIVE)
                ->withCount([
                    'bikes' => function ($query): void {
                        $query->where('status', BikeStatus::AVAILABLE);
                    }
                ])
                ->orderBy('id')
                ->get();

            $resolvedStoreId = $activeStoreId ?? $stores->first()?->id;

            $branches = $stores
                ->map(fn(Store $s): array => HandleInertiaRequests::formatBranch($s))
                ->values()
                ->all();

            $categories = BikeCategory::withCount([
                'bikes' => function ($query): void {
                    $query->where('status', BikeStatus::AVAILABLE);
                }
            ])->get();

            $pickupPoints = PickupPoint::where('is_active', true)
                ->orderBy('sort_order')
                ->get(['id', 'store_id', 'name', 'slug', 'address_line', 'landmark', 'google_maps_url', 'delivery_fee', 'pickup_fee', 'return_fee', 'supports_pickup', 'supports_return']);

            $allServiceItems = ServiceItem::whereIn('status', ['available', 'active'])
                ->with(['images' => fn($q) => $q->orderBy('sort_order'), 'store:id,name,city,slug'])
                ->orderBy('sort_order')
                ->get(['id', 'store_id', 'service_type', 'name', 'category', 'description', 'price_base', 'price_unit', 'capacity', 'image_url', 'badge', 'features', 'status', 'sort_order']);

            $activeBikeModelCount = BikeModel::where('is_active', true)->count();

            $branchServiceItems = $resolvedStoreId
                ? $allServiceItems->filter(fn(ServiceItem $item): bool => (int) $item->store_id === (int) $resolvedStoreId)->values()
                : $allServiceItems;

            $enabledServices = $activeBranch['enabled_services'] ?? [];

            $minBikeRate = $resolvedStoreId
                ? BranchBikeModelPrice::where('store_id', $resolvedStoreId)
                    ->where('weekday_rate', '>', 0)
                    ->min('weekday_rate')
                : null;
            if ($minBikeRate === null && $resolvedStoreId) {
                $minBikeRate = Bike::query()
                    ->join('bike_categories', 'bikes.category_id', '=', 'bike_categories.id')
                    ->where('bikes.current_store_id', $resolvedStoreId)
                    ->where('bikes.status', BikeStatus::AVAILABLE)
                    ->where('bike_categories.base_daily_rate', '>', 0)
                    ->min('bike_categories.base_daily_rate');
            }

            $branchServices = collect($enabledServices)->map(function (array $svc) use ($branchServiceItems, $activeBikeModelCount, $minBikeRate): array {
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
                        'item_count' => $activeBikeModelCount,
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

            $serviceCategories = $allServiceItems->groupBy('service_type')->map(fn($items, $type): array => [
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
                ->map(fn(Review $r): array => [
                    'id' => $r->id,
                    'rating' => (int) $r->rating,
                    'comment' => $r->comment,
                    'customer_name' => $r->user?->name ?? 'Verified Traveler',
                    'bike_name' => $r->bike ? trim(($r->bike->brand ?? '') . ' ' . ($r->bike->model_name ?? '')) : 'Coastal Rental',
                    'created_at' => $r->created_at?->toISOString(),
                ]);

            $liveStats = [
                'active_bikes' => Bike::where('status', BikeStatus::AVAILABLE)->count(),
                'coastal_hubs' => Store::where('status', StoreStatus::ACTIVE)->count(),
                'pickup_points' => PickupPoint::where('is_active', true)->count(),
                'completed_bookings' => Booking::whereIn('status', [BookingStatus::COMPLETED, BookingStatus::RETURNED])->count(),
            ];

            return compact('stores', 'branches', 'categories', 'pickupPoints', 'allServiceItems', 'branchServices', 'serviceCategories', 'reviews', 'liveStats');
        });

        return Inertia::render('Welcome', [
            'activeBranch' => $activeBranch,
            'branches' => $homePayload['branches'],
            'branchServices' => $homePayload['branchServices'],
            'featuredBikes' => [],
            'featuredBikeModels' => [],
            'featuredOtherServices' => [],
            'categories' => $homePayload['categories'],
            'stores' => $homePayload['stores'],
            'pickupPoints' => $homePayload['pickupPoints'],
            'serviceCategories' => $homePayload['serviceCategories'],
            'featuredServices' => $homePayload['allServiceItems'],
            'availableItems' => $homePayload['allServiceItems'],
            'reviews' => $homePayload['reviews'],
            'liveStats' => $homePayload['liveStats'],
            'filters' => [
                'branch' => $activeBranch['slug'] ?? ($homePayload['branches'][0]['slug'] ?? ''),
                'start_date' => is_string($startDate) ? $startDate : null,
                'end_date' => is_string($endDate) ? $endDate : null,
                'pickup_time' => is_string($pickupTime) ? $pickupTime : '09:00',
                'return_time' => is_string($returnTime) ? $returnTime : '08:00',
            ],
        ]);
    }
}
