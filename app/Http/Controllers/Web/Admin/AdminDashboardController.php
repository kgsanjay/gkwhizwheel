<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web\Admin;

use App\Enums\BikeStatus;
use App\Enums\BookingStatus;
use App\Enums\PaymentStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Resources\BookingResource;
use App\Models\Bike;
use App\Models\Booking;
use App\Models\Payment;
use App\Models\Store;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminDashboardController extends Controller
{
    /**
     * Display the main administrative dashboard tailored to the user's role.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $isSuperAdmin = $user->role === UserRole::SUPER_ADMIN;
        $isStoreManager = $user->role === UserRole::STORE_MANAGER;

        // Determine store context
        $authorizedStoreIds = $isSuperAdmin ? null : ($user->getAuthorizedStoreIds() ?? []);
        $stores = Store::where('status', \App\Enums\StoreStatus::ACTIVE)
            ->when(! $isSuperAdmin, fn ($q) => $q->whereIn('id', $authorizedStoreIds))
            ->get();
        $requestedStoreId = $request->filled('store_id') ? $request->integer('store_id') : null;
        if (! $isSuperAdmin && $requestedStoreId !== null && ! $stores->contains('id', $requestedStoreId)) {
            abort(403, 'You are not authorized to access this store.');
        }
        $storeId = $requestedStoreId ?? ($isSuperAdmin ? null : $stores->first()?->id);
        $assignedStore = $storeId !== null ? $stores->firstWhere('id', $storeId) : null;

        // Base queries
        $today = Carbon::today()->toDateString();
        $monthStart = Carbon::now()->startOfMonth();

        $bookingQuery = Booking::query();
        $bikeQuery = Bike::query();

        if (! $isSuperAdmin) {
            $bookingQuery->where(fn ($q) => $q->whereIn('pickup_store_id', $authorizedStoreIds)->orWhereIn('return_store_id', $authorizedStoreIds));
            $bikeQuery->whereIn('current_store_id', $authorizedStoreIds);
        }
        if ($storeId !== null) {
            $bookingQuery->where(fn ($q) => $q->where('pickup_store_id', $storeId)->orWhere('return_store_id', $storeId));
            $bikeQuery->where('current_store_id', $storeId);
        }

        // Operational counts (single batched SELECT on bookings + single batched SELECT on bikes)
        $bookingAgg = (clone $bookingQuery)->selectRaw(
            "SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) as active_rentals,
             SUM(CASE WHEN status = ? AND DATE(start_date) <= ? THEN 1 ELSE 0 END) as pending_handovers,
             SUM(CASE WHEN status = ? AND DATE(end_date) <= ? THEN 1 ELSE 0 END) as expected_returns,
             SUM(CASE WHEN DATE(start_date) = ? AND status IN (?, ?) THEN 1 ELSE 0 END) as today_bike_check_ins,
             SUM(CASE WHEN status IN (?, ?) THEN 1 ELSE 0 END) as active_bike_bookings",
            [
                BookingStatus::HANDED_OVER->value,
                BookingStatus::CONFIRMED->value, $today,
                BookingStatus::HANDED_OVER->value, $today,
                $today, BookingStatus::CONFIRMED->value, BookingStatus::HANDED_OVER->value,
                BookingStatus::CONFIRMED->value, BookingStatus::HANDED_OVER->value,
            ]
        )->first();
        $activeRentalsCount = (int) ($bookingAgg->active_rentals ?? 0);
        $pendingHandoversCount = (int) ($bookingAgg->pending_handovers ?? 0);
        $expectedReturnsCount = (int) ($bookingAgg->expected_returns ?? 0);
        $todayBikeCheckIns = (int) ($bookingAgg->today_bike_check_ins ?? 0);
        $activeBikeBookings = (int) ($bookingAgg->active_bike_bookings ?? 0);

        $bikeAgg = (clone $bikeQuery)->selectRaw(
            "COUNT(*) as fleet_total,
             SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) as fleet_available,
             SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) as fleet_booked,
             SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) as fleet_maintenance",
            [
                BikeStatus::AVAILABLE->value,
                BikeStatus::ON_RENT->value,
                BikeStatus::MAINTENANCE->value,
            ]
        )->first();
        $fleetTotalCount = (int) ($bikeAgg->fleet_total ?? 0);
        $fleetAvailableCount = (int) ($bikeAgg->fleet_available ?? 0);
        $fleetBookedCount = (int) ($bikeAgg->fleet_booked ?? 0);
        $fleetMaintenanceCount = (int) ($bikeAgg->fleet_maintenance ?? 0);

        $unverifiedKycCount = 0;

        // Revenue statistics (single query for month + today PhonePe/Counter split)
        $monthRevenue = 0.0;
        $todayRevenueGross = 0.0;
        $todayRevenueGst = 0.0;
        $todayPhonePeRevenue = 0.0;
        $todayCounterRevenue = 0.0;
        if (($isSuperAdmin || $isStoreManager) && \Illuminate\Support\Facades\Schema::hasTable('payments')) {
            try {
                $methodCol = \Illuminate\Support\Facades\Schema::hasColumn('payments', 'method') ? 'method' : 'payment_method';
                $monthPayments = Payment::where('status', PaymentStatus::SUCCESS)
                    ->where('created_at', '>=', $monthStart)
                    ->when(! $isSuperAdmin, fn ($q) => $q->whereHas('booking', fn ($b) => $b->whereIn('pickup_store_id', $authorizedStoreIds)))
                    ->when($storeId !== null, fn ($q) => $q->whereHas('booking', fn ($b) => $b->where('pickup_store_id', $storeId)))
                    ->get(['amount', $methodCol, 'created_at']);

                $monthRevenue = round((float) $monthPayments->sum('amount'), 2);
                $todayStart = Carbon::today();
                $todayPayments = $monthPayments->filter(fn ($p) => $p->created_at && $p->created_at->gte($todayStart));
                $todayRevenueGross = round((float) $todayPayments->sum('amount'), 2);
                $todayPhonePeRevenue = round((float) $todayPayments->filter(function ($p) use ($methodCol): bool {
                    $val = $p->{$methodCol};

                    return ($val instanceof \BackedEnum ? $val->value : (string) $val) === 'phonepe';
                })->sum('amount'), 2);
                $todayCounterRevenue = round($todayRevenueGross - $todayPhonePeRevenue, 2);
                $todayRevenueGst = \App\Services\GstCalculator::splitInclusive($todayRevenueGross, 5.0, '997311')['gst_amount'];
            } catch (\Throwable) {
                $monthRevenue = 0.0;
                $todayRevenueGross = 0.0;
                $todayRevenueGst = 0.0;
                $todayPhonePeRevenue = 0.0;
                $todayCounterRevenue = 0.0;
            }
        }

        $overdueReturnsCount = 0;
        try {
            $overdueReturnsCount = (clone $bookingQuery)
                ->where('status', BookingStatus::HANDED_OVER)
                ->get(['id', 'status', 'end_date', 'price_breakdown_json'])
                ->filter(fn (Booking $b): bool => $b->computeOverdueHours() > 0)
                ->count();
        } catch (\Throwable) {
            $overdueReturnsCount = 0;
        }

        $unreadNotificationsCount = \Illuminate\Support\Facades\Schema::hasTable('notifications')
            ? (int) $user->unreadNotifications()->count()
            : 0;

        $upcomingDispatch = [];
        try {
            $upcomingDispatch = (clone $bookingQuery)
                ->with(['user', 'bike', 'pickupStore'])
                ->where(function ($q) use ($today): void {
                    $q->where(fn ($sub) => $sub->where('status', BookingStatus::CONFIRMED)->whereDate('start_date', '<=', $today))
                        ->orWhere(fn ($sub) => $sub->where('status', BookingStatus::HANDED_OVER)->whereDate('end_date', '<=', $today));
                })
                ->orderBy('start_date')
                ->limit(8)
                ->get()
                ->map(function (Booking $b): array {
                    $isReturn = $b->status === BookingStatus::HANDED_OVER;

                    return [
                        'id' => $b->id,
                        'booking_reference' => $b->booking_reference,
                        'type' => $isReturn ? 'return' : 'pickup',
                        'customer_name' => $b->user?->name ?? 'Customer',
                        'bike_name' => $b->bike ? trim("{$b->bike->brand} {$b->bike->model_name}") : 'Bike',
                        'store_name' => $b->pickupStore?->name ?? 'Hub',
                        'overdue' => $isReturn && $b->computeOverdueHours() > 0,
                        'scan_url' => "/staff/scan/{$b->booking_reference}",
                    ];
                })
                ->values()
                ->all();
        } catch (\Throwable) {
            $upcomingDispatch = [];
        }

        // Recent bookings table
        $recentBookings = (clone $bookingQuery)
            ->with(['bike', 'user', 'pickupStore', 'returnStore', 'payments'])
            ->latest()
            ->take(8)
            ->get();

        // Multi-Service Operational Metrics (Scoped by Manager's Assigned Services or All for Super Admin)
        $assignedServices = $user->assignedServicesList();
        $allServices = ['two_wheelers', 'taxi', 'boating', 'scuba', 'homestay', 'guide', 'tours'];
        $servicesScope = $isSuperAdmin ? $allServices : $assignedServices;

        $serviceMetrics = [];
        $serviceLabels = [
            'two_wheelers' => 'Two Wheelers',
            'taxi' => 'Cabs & Taxi',
            'boating' => 'Boating & Cruise',
            'scuba' => 'Scuba & Watersports',
            'homestay' => 'Stays & Homestays',
            'guide' => 'Tour Guides',
            'tours' => 'Tour Packages',
        ];

        $cacheKey = 'admin_dash_widgets_' . ($isSuperAdmin ? 'sa' : 'u' . $user->id) . '_' . ($storeId ?? 'all');
        $cachedWidgets = \Illuminate\Support\Facades\Cache::remember($cacheKey, 15, function () use ($isSuperAdmin, $authorizedStoreIds, $storeId, $stores, $servicesScope, $serviceLabels, $fleetTotalCount, $fleetAvailableCount, $fleetBookedCount, $fleetMaintenanceCount, $todayBikeCheckIns, $activeBikeBookings, $today, $monthStart, $bikeQuery): array {
            $serviceMetrics = [];
            if (! empty($servicesScope)) {
                $itemAggs = \App\Models\ServiceItem::whereIn('service_type', $servicesScope)
                    ->when(! $isSuperAdmin, fn ($q) => $q->whereIn('store_id', $authorizedStoreIds))
                    ->when($storeId !== null, fn ($q) => $q->where('store_id', $storeId))
                    ->selectRaw("service_type, COUNT(*) as total, SUM(CASE WHEN status IN ('available','active') THEN 1 ELSE 0 END) as available_items, SUM(CASE WHEN status = 'booked' THEN 1 ELSE 0 END) as booked_items, SUM(CASE WHEN status = 'maintenance' THEN 1 ELSE 0 END) as maintenance_items")
                    ->groupBy('service_type')
                    ->get()
                    ->keyBy('service_type');

                $bookingAggs = \App\Models\ServiceBooking::whereIn('service_type', $servicesScope)
                    ->when(! $isSuperAdmin, fn ($q) => $q->whereIn('store_id', $authorizedStoreIds))
                    ->when($storeId !== null, fn ($q) => $q->where('store_id', $storeId))
                    ->selectRaw("service_type, SUM(CASE WHEN status IN ('confirmed','in_progress') THEN 1 ELSE 0 END) as active_bookings, SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_bookings, SUM(CASE WHEN DATE(start_datetime) = ? AND status IN ('confirmed','in_progress','completed') THEN 1 ELSE 0 END) as today_check_ins, COALESCE(SUM(CASE WHEN payment_status IN ('partial','paid') AND created_at >= ? THEN advance_paid ELSE 0 END), 0) as month_revenue", [$today, $monthStart])
                    ->groupBy('service_type')
                    ->get()
                    ->keyBy('service_type');

                foreach ($servicesScope as $st) {
                    $iRow = $itemAggs->get($st);
                    $bRow = $bookingAggs->get($st);
                    $totalItems = (int) ($iRow->total ?? 0);
                    $availableItems = (int) ($iRow->available_items ?? 0);
                    $bookedItems = (int) ($iRow->booked_items ?? 0);
                    $maintenanceItems = (int) ($iRow->maintenance_items ?? 0);

                    if ($st === 'two_wheelers' && $fleetTotalCount > 0) {
                        $availableItems += $fleetAvailableCount;
                        $totalItems += $fleetTotalCount;
                        $bookedItems += $fleetBookedCount;
                        $maintenanceItems += $fleetMaintenanceCount;
                    }

                    $activeBookings = (int) ($bRow->active_bookings ?? 0);
                    $todayCheckIns = (int) ($bRow->today_check_ins ?? 0);
                    if ($st === 'two_wheelers') {
                        $todayCheckIns += $todayBikeCheckIns;
                        $activeBookings += $activeBikeBookings;
                    }

                    $serviceMetrics[$st] = [
                        'type' => $st,
                        'label' => $serviceLabels[$st] ?? ucfirst($st),
                        'items_count' => $totalItems,
                        'available_items' => $availableItems,
                        'booked_items' => $bookedItems,
                        'maintenance_items' => $maintenanceItems,
                        'active_bookings' => $activeBookings,
                        'today_check_ins' => $todayCheckIns,
                        'pending_bookings' => (int) ($bRow->pending_bookings ?? 0),
                        'month_revenue' => (float) ($bRow->month_revenue ?? 0),
                    ];
                }
            }

            $branchComparison = [];
            if ($isSuperAdmin && $storeId === null && $stores->isNotEmpty()) {
                $branchIds = $stores->pluck('id')->all();
                $bikesByStore = Bike::whereIn('current_store_id', $branchIds)
                    ->selectRaw('current_store_id, COUNT(*) as total_fleet, SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) as available_bikes', [BikeStatus::AVAILABLE->value])
                    ->groupBy('current_store_id')
                    ->get()
                    ->keyBy('current_store_id');

                $activeByStore = Booking::whereIn('pickup_store_id', $branchIds)
                    ->whereIn('status', [BookingStatus::CONFIRMED, BookingStatus::HANDED_OVER])
                    ->whereDate('start_date', '<=', $today)
                    ->whereDate('end_date', '>=', $today)
                    ->selectRaw('pickup_store_id, COUNT(*) as cnt')
                    ->groupBy('pickup_store_id')
                    ->pluck('cnt', 'pickup_store_id');

                $revByStore = Payment::join('bookings', 'payments.booking_id', '=', 'bookings.id')
                    ->where('payments.status', PaymentStatus::SUCCESS->value)
                    ->where('payments.created_at', '>=', $monthStart)
                    ->whereIn('bookings.pickup_store_id', $branchIds)
                    ->selectRaw('bookings.pickup_store_id, COALESCE(SUM(payments.amount), 0) as rev')
                    ->groupBy('bookings.pickup_store_id')
                    ->pluck('rev', 'bookings.pickup_store_id');

                $expDocsByStore = \App\Models\BikeDocument::join('bikes', 'bike_documents.bike_id', '=', 'bikes.id')
                    ->whereIn('bikes.current_store_id', $branchIds)
                    ->whereNotNull('bike_documents.expiry_date')
                    ->where('bike_documents.expiry_date', '<=', now()->addDays(30))
                    ->selectRaw('bikes.current_store_id, COUNT(*) as cnt')
                    ->groupBy('bikes.current_store_id')
                    ->pluck('cnt', 'bikes.current_store_id');

                foreach ($stores as $branch) {
                    $bStat = $bikesByStore->get($branch->id);
                    $branchComparison[] = [
                        'store_id' => $branch->id,
                        'store_name' => $branch->name,
                        'city' => $branch->city,
                        'address_line' => $branch->address_line,
                        'total_fleet' => (int) ($bStat->total_fleet ?? 0),
                        'available_bikes' => (int) ($bStat->available_bikes ?? 0),
                        'active_bookings_today' => (int) ($activeByStore[$branch->id] ?? 0),
                        'month_revenue' => round((float) ($revByStore[$branch->id] ?? 0), 2),
                        'pending_enquiries' => 0,
                        'expiring_documents' => (int) ($expDocsByStore[$branch->id] ?? 0),
                    ];
                }
            }

            $activePricingRulesCount = \App\Models\PricingRule::where('is_active', true)
                ->when(! $isSuperAdmin, fn ($q) => $q->where(fn ($sub) => $sub->whereNull('from_store_id')->orWhereIn('from_store_id', $authorizedStoreIds ?? [])))
                ->count();

            $complianceAlertsList = [];
            $complianceAlertsCount = 0;
            try {
                $allComplianceAlerts = (clone $bikeQuery)
                    ->with(['currentStore', 'documents'])
                    ->get()
                    ->map(function (Bike $bike): ?array {
                        $summary = $bike->complianceSummary();
                        if ($summary['status'] === 'valid') {
                            return null;
                        }

                        return [
                            'id' => $bike->id,
                            'name' => trim("{$bike->brand} {$bike->model_name}"),
                            'registration_number' => $bike->registration_number,
                            'store_name' => $bike->currentStore?->name ?? 'Hub',
                            'status' => $summary['status'],
                            'badge' => $summary['badge'],
                            'severity' => $summary['severity'],
                            'issues' => $summary['issues'],
                        ];
                    })
                    ->filter()
                    ->values();
                $complianceAlertsCount = $allComplianceAlerts->count();
                $complianceAlertsList = $allComplianceAlerts->take(12)->all();
            } catch (\Throwable) {
            }

            return [
                'service_metrics' => array_values($serviceMetrics),
                'branch_comparison' => $branchComparison,
                'active_pricing_rules' => $activePricingRulesCount,
                'compliance_alerts_list' => $complianceAlertsList,
                'compliance_alerts_count' => $complianceAlertsCount,
            ];
        });
        $serviceMetrics = $cachedWidgets['service_metrics'];
        $branchComparison = $cachedWidgets['branch_comparison'];
        $activePricingRulesCount = $cachedWidgets['active_pricing_rules'];
        $complianceAlertsList = $cachedWidgets['compliance_alerts_list'];
        $complianceAlertsCount = $cachedWidgets['compliance_alerts_count'];

        $recentServiceBookings = [];
        if (! empty($servicesScope)) {
            $recentServiceBookingsQuery = \App\Models\ServiceBooking::with('serviceItem')
                ->whereIn('service_type', $servicesScope);
            if (! $isSuperAdmin) {
                $recentServiceBookingsQuery->whereIn('store_id', $authorizedStoreIds);
            }
            if ($storeId !== null) {
                $recentServiceBookingsQuery->where('store_id', $storeId);
            }
            $recentServiceBookings = $recentServiceBookingsQuery
                ->latest()
                ->take(6)
                ->get()
                ->map(fn ($b) => [
                    'id' => $b->id,
                    'booking_number' => $b->booking_number,
                    'service_type' => $b->service_type,
                    'service_name' => $b->serviceItem?->name ?? ucfirst($b->service_type),
                    'customer_name' => $b->customer_name,
                    'customer_phone' => $b->customer_phone,
                    'start_datetime' => $b->start_datetime ? $b->start_datetime->format('d M Y, h:i A') : 'N/A',
                    'total_amount' => (float) $b->total_amount,
                    'advance_paid' => (float) $b->advance_paid,
                    'balance_due' => (float) $b->balance_due,
                    'payment_status' => $b->payment_status,
                    'status' => $b->status,
                    'booking_channel' => $b->booking_channel,
                ])->values()->all();
        }

        // Operations review data only: the frontend may present these tasks in
        // a future dedicated workflow. Never expose another branch's records.
        $relocationQuery = \App\Models\BikeRelocationTask::query()
            ->where('status', 'open')
            ->with(['bike', 'affectedBooking']);
        if (! $isSuperAdmin) {
            $relocationQuery->whereIn('required_store_id', $authorizedStoreIds);
        }
        if ($storeId !== null) {
            $relocationQuery->where('required_store_id', $storeId);
        }
        $pendingRelocations = $relocationQuery->orderBy('id')->limit(20)->get()
            ->map(fn ($task) => [
                'id' => $task->id,
                'bike_id' => $task->bike_id,
                'bike_registration' => $task->bike?->registration_number,
                'affected_booking_id' => $task->affected_booking_id,
                'affected_booking_reference' => $task->affectedBooking?->booking_reference,
                'from_store_id' => $task->from_store_id,
                'required_store_id' => $task->required_store_id,
                'pickup_date' => $task->affectedBooking?->start_date?->toDateString(),
                'status' => $task->status,
            ])->values()->all();

        // Cached in $cachedWidgets above

        return Inertia::render('Admin/Dashboard', [
            'metrics' => [
                'active_rentals' => $activeRentalsCount,
                'pending_handovers' => $pendingHandoversCount,
                'expected_returns' => $expectedReturnsCount,
                'fleet_total' => $fleetTotalCount,
                'fleet_available' => $fleetAvailableCount,
                'fleet_booked' => $fleetBookedCount,
                'fleet_maintenance' => $fleetMaintenanceCount,
                'unverified_kyc' => $unverifiedKycCount,
                'month_revenue' => $monthRevenue,
                'today_revenue_gross' => $todayRevenueGross,
                'today_revenue_gst' => $todayRevenueGst,
                'today_phonepe_revenue' => $todayPhonePeRevenue,
                'today_counter_revenue' => $todayCounterRevenue,
                'overdue_returns_count' => $overdueReturnsCount,
                'unread_notifications_count' => $unreadNotificationsCount,
                'active_pricing_rules' => $activePricingRulesCount,
                'compliance_alerts' => $complianceAlertsCount,
            ],
            'branch_comparison' => $branchComparison,
            'upcoming_dispatch' => $upcomingDispatch,
            'compliance_alerts_list' => $complianceAlertsList,
            'service_metrics' => array_values($serviceMetrics),
            'pending_relocations' => $pendingRelocations,
            'recent_service_bookings' => $recentServiceBookings,
            'assigned_services' => $servicesScope,
            'recent_bookings' => BookingResource::collection($recentBookings)->resolve(),
            'current_store' => $assignedStore ? [
                'id' => $assignedStore->id,
                'name' => $assignedStore->name,
                'city' => $assignedStore->city,
            ] : null,
            'stores' => $stores->map(fn ($s) => [
                'id' => $s->id,
                'name' => $s->name,
                'city' => $s->city,
            ])->values()->all(),
        ]);
    }
}
