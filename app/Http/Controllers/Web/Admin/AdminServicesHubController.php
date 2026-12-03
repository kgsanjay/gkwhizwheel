<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web\Admin;

use App\Enums\StoreStatus;
use App\Http\Controllers\Controller;
use App\Models\ServiceBooking;
use App\Models\ServiceItem;
use App\Models\Store;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminServicesHubController extends Controller
{
    public const HUB_SERVICES = ['homestay', 'boating', 'scuba', 'guide', 'tours'];

    /**
     * Consolidated Stays & Experiences workspace (/admin/services-hub).
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user && ($user->isSuperAdmin() || $user->isAdmin() || $user->isManager()), 403);

        $isSuperAdmin = $user->isSuperAdmin();
        $accessibleStores = $user->accessibleStoreIds();
        $allowedServices = $isSuperAdmin
            ? self::HUB_SERVICES
            : array_values(array_intersect(self::HUB_SERVICES, $user->assignedServicesList()));

        $requestedService = (string) $request->query('service', 'all');
        if ($requestedService !== 'all' && ! in_array($requestedService, self::HUB_SERVICES, true)) {
            $requestedService = 'all';
        }

        $bookingsQuery = ServiceBooking::query()
            ->with(['serviceItem:id,name,service_type', 'store:id,name,city'])
            ->whereIn('service_type', $allowedServices ?: ['__none__']);

        $itemsQuery = ServiceItem::query()
            ->with('store:id,name,city')
            ->whereIn('service_type', $allowedServices ?: ['__none__']);

        if (! $isSuperAdmin) {
            if ($accessibleStores === []) {
                $bookingsQuery->whereRaw('1 = 0');
                $itemsQuery->whereRaw('1 = 0');
            } else {
                $bookingsQuery->whereIn('store_id', $accessibleStores);
                $itemsQuery->whereIn('store_id', $accessibleStores);
            }
        }

        if ($requestedService !== 'all') {
            $bookingsQuery->where('service_type', $requestedService);
            $itemsQuery->where('service_type', $requestedService);
        }

        $serviceBookings = $bookingsQuery
            ->orderByDesc('id')
            ->limit(150)
            ->get()
            ->map(fn (ServiceBooking $b): array => [
                'id' => $b->id,
                'booking_number' => $b->booking_number,
                'service_type' => $b->service_type,
                'customer_name' => $b->customer_name,
                'customer_phone' => $b->customer_phone,
                'customer_email' => $b->customer_email,
                'store_id' => $b->store_id,
                'store_name' => $b->store?->name,
                'service_item_id' => $b->service_item_id,
                'service_item_name' => $b->serviceItem?->name,
                'start_datetime' => $b->start_datetime?->format('Y-m-d H:i'),
                'end_datetime' => $b->end_datetime?->format('Y-m-d H:i'),
                'quantity' => $b->quantity,
                'total_amount' => (float) $b->total_amount,
                'balance_due' => (float) $b->balance_due,
                'status' => $b->status,
                'booking_channel' => $b->booking_channel,
            ]);

        $serviceItems = $itemsQuery
            ->orderBy('service_type')
            ->orderBy('name')
            ->get()
            ->map(fn (ServiceItem $item): array => [
                'id' => $item->id,
                'service_type' => $item->service_type,
                'name' => $item->name,
                'category' => $item->category,
                'store_id' => $item->store_id,
                'store_name' => $item->store?->name,
                'price_base' => (float) $item->price_base,
                'rate_unit' => $item->rate_unit,
                'capacity' => $item->capacity,
                'status' => $item->status,
                'short_description' => $item->short_description,
            ]);

        $stores = Store::where('status', StoreStatus::ACTIVE)
            ->when(! $isSuperAdmin, fn ($q) => $q->whereIn('id', $accessibleStores))
            ->orderBy('name')
            ->get(['id', 'name', 'city']);

        $enquiriesProps = app(AdminServiceEnquiryWebController::class)->getIndexProps($request);

        return Inertia::render('Admin/ServicesHub/Workspace', [
            'active_tab' => (string) $request->query('tab', 'bookings'),
            'active_service' => $requestedService,
            'initial_action' => (string) $request->query('action', ''),
            'allowed_services' => $allowedServices,
            'enquiries_props' => $enquiriesProps,
            'service_bookings' => $serviceBookings,
            'service_items' => $serviceItems,
            'stores' => $stores,
        ]);
    }
}
