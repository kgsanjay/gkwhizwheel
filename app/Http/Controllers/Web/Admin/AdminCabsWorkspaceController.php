<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web\Admin;

use App\Enums\StoreStatus;
use App\Http\Controllers\Controller;
use App\Models\CabFareRule;
use App\Models\ServiceBooking;
use App\Models\ServiceItem;
use App\Models\Store;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminCabsWorkspaceController extends Controller
{
    /**
     * Consolidated Cabs & Drivers workspace (/admin/cabs).
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user?->canManageService('taxi'), 403);

        $authorized = $user->getAuthorizedStoreIds();
        $scope = static function ($query) use ($authorized) {
            return $authorized === null ? $query : $query->whereIn('store_id', $authorized);
        };

        $operationsProps = app(AdminCabOperationsController::class)->getIndexProps($request);

        $taxiBookings = $scope(
            ServiceBooking::query()
                ->with(['serviceItem:id,name,service_type', 'store:id,name,city'])
                ->where('service_type', 'taxi')
        )
            ->orderByDesc('id')
            ->limit(100)
            ->get()
            ->map(fn (ServiceBooking $b): array => [
                'id' => $b->id,
                'booking_number' => $b->booking_number,
                'customer_name' => $b->customer_name,
                'customer_phone' => $b->customer_phone,
                'customer_email' => $b->customer_email,
                'store_id' => $b->store_id,
                'store_name' => $b->store?->name,
                'service_item_id' => $b->service_item_id,
                'service_item_name' => $b->serviceItem?->name,
                'start_datetime' => $b->start_datetime?->format('Y-m-d H:i'),
                'end_datetime' => $b->end_datetime?->format('Y-m-d H:i'),
                'pickup_location' => $b->pickup_location,
                'drop_location' => $b->drop_location,
                'total_amount' => (float) $b->total_amount,
                'balance_due' => (float) $b->balance_due,
                'status' => $b->status,
                'booking_channel' => $b->booking_channel,
            ]);

        $taxiItems = $scope(
            ServiceItem::query()
                ->with('store:id,name,city')
                ->where('service_type', 'taxi')
        )
            ->orderBy('name')
            ->get()
            ->map(fn (ServiceItem $item): array => [
                'id' => $item->id,
                'name' => $item->name,
                'category' => $item->category,
                'store_id' => $item->store_id,
                'store_name' => $item->store?->name,
                'price_base' => (float) $item->price_base,
                'rate_unit' => $item->rate_unit,
                'capacity' => $item->capacity,
                'status' => $item->status,
            ]);

        $cabRates = $scope(CabFareRule::query()->with('serviceItem:id,name'))
            ->orderByDesc('id')
            ->limit(50)
            ->get([
                'id',
                'store_id',
                'service_item_id',
                'trip_type',
                'route_class',
                'fixed_route_amount',
                'per_km_amount',
                'minimum_amount',
                'hourly_amount',
                'is_approved',
                'is_active',
            ])
            ->map(fn (CabFareRule $rule): array => [
                'id' => $rule->id,
                'store_id' => $rule->store_id,
                'service_item_name' => $rule->serviceItem?->name,
                'trip_type' => $rule->trip_type,
                'route_class' => $rule->route_class,
                'fixed_route_amount' => $rule->fixed_route_amount !== null ? (float) $rule->fixed_route_amount : null,
                'per_km_amount' => $rule->per_km_amount !== null ? (float) $rule->per_km_amount : null,
                'minimum_amount' => $rule->minimum_amount !== null ? (float) $rule->minimum_amount : null,
                'hourly_amount' => $rule->hourly_amount !== null ? (float) $rule->hourly_amount : null,
                'is_approved' => (bool) $rule->is_approved,
                'is_active' => (bool) $rule->is_active,
            ]);

        $stores = Store::where('status', StoreStatus::ACTIVE)
            ->when($authorized !== null, fn ($q) => $q->whereIn('id', $authorized))
            ->orderBy('name')
            ->get(['id', 'name', 'city']);

        return Inertia::render('Admin/Cabs/Workspace', [
            'active_tab' => (string) $request->query('tab', 'bookings'),
            'initial_action' => (string) $request->query('action', ''),
            'operations_props' => $operationsProps,
            'taxi_bookings' => $taxiBookings,
            'taxi_items' => $taxiItems,
            'cab_rates' => $cabRates,
            'stores' => $stores,
        ]);
    }
}
