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

        // Operational counts
        $activeRentalsCount = (clone $bookingQuery)
            ->where('status', BookingStatus::HANDED_OVER)
            ->count();

        $pendingHandoversCount = (clone $bookingQuery)
            ->where('status', BookingStatus::CONFIRMED)
            ->whereDate('start_date', '<=', $today)
            ->count();

        $expectedReturnsCount = (clone $bookingQuery)
            ->where('status', BookingStatus::HANDED_OVER)
            ->whereDate('end_date', '<=', $today)
            ->count();

        $fleetTotalCount = (clone $bikeQuery)->count();
        $fleetAvailableCount = (clone $bikeQuery)
            ->where('status', BikeStatus::AVAILABLE)
            ->count();
        $fleetBookedCount = (clone $bikeQuery)
            ->where('status', BikeStatus::ON_RENT)
            ->count();
        $fleetMaintenanceCount = (clone $bikeQuery)
            ->where('status', BikeStatus::MAINTENANCE)
            ->count();

        $unverifiedKycCount = 0;

        // Revenue statistics (visible to Super Admin and Store Manager)
        $monthRevenue = 0.0;
        if ($isSuperAdmin || $isStoreManager) {
            $paymentQuery = Payment::where('status', PaymentStatus::SUCCESS)
                ->where('created_at', '>=', $monthStart);

            if (! $isSuperAdmin) {
                $paymentQuery->whereHas('booking', fn ($q) => $q->whereIn('pickup_store_id', $authorizedStoreIds));
            }
            if ($storeId !== null) {
                $paymentQuery->whereHas('booking', fn ($q) => $q->where('pickup_store_id', $storeId));
            }

            $monthRevenue = (float) $paymentQuery->sum('amount');
        }

        // Today's Revenue breakdown (PhonePe vs Counter Cash/UPI + SAC 997311 GST)
        $todayRevenueGross = 0.0;
        $todayRevenueGst = 0.0;
        $todayPhonePeRevenue = 0.0;
        $todayCounterRevenue = 0.0;
        if (($isSuperAdmin || $isStoreManager) && \Illuminate\Support\Facades\Schema::hasTable('payments')) {
            try {
                $todayPaymentsQuery = Payment::where('status', PaymentStatus::SUCCESS)
                    ->where('created_at', '>=', $today);
                if (! $isSuperAdmin) {
                    $todayPaymentsQuery->whereHas('booking', fn ($q) => $q->whereIn('pickup_store_id', $authorizedStoreIds));
                }
                if ($storeId !== null) {
                    $todayPaymentsQuery->whereHas('booking', fn ($q) => $q->where('pickup_store_id', $storeId));
                }
                $methodCol = \Illuminate\Support\Facades\Schema::hasColumn('payments', 'method') ? 'method' : 'payment_method';
                $todayPayments = $todayPaymentsQuery->get(['amount', $methodCol]);
                $todayRevenueGross = round((float) $todayPayments->sum('amount'), 2);
                $todayPhonePeRevenue = round((float) $todayPayments->filter(function ($p) use ($methodCol): bool {
                    $val = $p->{$methodCol};

                    return ($val instanceof \BackedEnum ? $val->value : (string) $val) === 'phonepe';
                })->sum('amount'), 2);
                $todayCounterRevenue = round($todayRevenueGross - $todayPhonePeRevenue, 2);
                $todayRevenueGst = \App\Services\GstCalculator::splitInclusive($todayRevenueGross, 5.0, '997311')['gst_amount'];
            } catch (\Throwable) {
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

        if (! empty($servicesScope)) {
            foreach ($servicesScope as $st) {
                $serviceItemQuery = \App\Models\ServiceItem::where('service_type', $st);
                $serviceBookingQuery = \App\Models\ServiceBooking::where('service_type', $st);
                if (! $isSuperAdmin) {
                    // Unassigned legacy rows are HQ-only and remain excluded.
                    $serviceItemQuery->whereIn('store_id', $authorizedStoreIds);
                    $serviceBookingQuery->whereIn('store_id', $authorizedStoreIds);
                }
                if ($storeId !== null) {
                    $serviceItemQuery->where('store_id', $storeId);
                    $serviceBookingQuery->where('store_id', $storeId);
                }

                $availableItems = (clone $serviceItemQuery)->whereIn('status', ['available', 'active'])->count();
                $totalItems = (clone $serviceItemQuery)->count();
                $bookedItems = (clone $serviceItemQuery)->where('status', 'booked')->count();
                $maintenanceItems = (clone $serviceItemQuery)->where('status', 'maintenance')->count();

                // If two_wheelers, also incorporate the dedicated bike fleet counts
                if ($st === 'two_wheelers') {
                    $bikeTotal = (clone $bikeQuery)->count();
                    if ($bikeTotal > 0) {
                        $availableItems += (clone $bikeQuery)->where('status', BikeStatus::AVAILABLE)->count();
                        $totalItems += $bikeTotal;
                        $bookedItems += (clone $bikeQuery)->where('status', BikeStatus::ON_RENT)->count();
                        $maintenanceItems += (clone $bikeQuery)->where('status', BikeStatus::MAINTENANCE)->count();
                    }
                }

                $activeBookings = (clone $serviceBookingQuery)
                    ->whereIn('status', ['confirmed', 'in_progress'])
                    ->count();

                $pendingBookings = (clone $serviceBookingQuery)
                    ->where('status', 'pending')
                    ->count();

                // Today's service check-ins (start_datetime falls on today)
                $todayCheckIns = (clone $serviceBookingQuery)
                    ->whereDate('start_datetime', $today)
                    ->whereIn('status', ['confirmed', 'in_progress', 'completed'])
                    ->count();

                if ($st === 'two_wheelers') {
                    $todayCheckIns += (clone $bookingQuery)
                        ->whereDate('start_date', $today)
                        ->whereIn('status', [BookingStatus::CONFIRMED, BookingStatus::HANDED_OVER])
                        ->count();
                    $activeBookings += (clone $bookingQuery)
                        ->whereIn('status', [BookingStatus::CONFIRMED, BookingStatus::HANDED_OVER])
                        ->count();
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
                    'pending_bookings' => $pendingBookings,
                    'month_revenue' => (float) (clone $serviceBookingQuery)
                        ->whereIn('payment_status', ['partial', 'paid'])
                        ->where('created_at', '>=', $monthStart)
                        ->sum('advance_paid'),
                ];
            }
        }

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

        // Branch Comparison Matrix for SuperAdmin across active branches
        $branchComparison = [];
        if ($isSuperAdmin && $storeId === null) {
            foreach ($stores as $branch) {
                $bBikes = Bike::where('current_store_id', $branch->id);
                $bTotalFleet = (clone $bBikes)->count();
                $bAvailableBikes = (clone $bBikes)->where('status', BikeStatus::AVAILABLE)->count();

                $bActiveBookingsToday = Booking::where(function ($q) use ($branch): void {
                    $q->where('pickup_store_id', $branch->id)
                        ->orWhere('return_store_id', $branch->id);
                })
                    ->whereIn('status', [BookingStatus::CONFIRMED, BookingStatus::HANDED_OVER])
                    ->whereDate('start_date', '<=', $today)
                    ->whereDate('end_date', '>=', $today)
                    ->count();

                $bMonthRevenue = (float) Payment::where('status', PaymentStatus::SUCCESS)
                    ->where('created_at', '>=', $monthStart)
                    ->whereHas('booking', fn ($q) => $q->where('pickup_store_id', $branch->id))
                    ->sum('amount');

                $bPendingEnquiries = \App\Models\ServiceEnquiry::where('status', 'requested')
                    ->where(function ($q) use ($branch): void {
                        $q->where('pickup_location', 'like', "%{$branch->city}%")
                            ->orWhere('pickup_location', 'like', "%{$branch->name}%")
                            ->orWhereHas('proposal', fn ($pq) => $pq->where('store_id', $branch->id));
                    })
                    ->count();

                $bExpiringDocs = \App\Models\BikeDocument::whereHas('bike', fn ($q) => $q->where('current_store_id', $branch->id))
                    ->whereNotNull('expiry_date')
                    ->where('expiry_date', '<=', now()->addDays(30))
                    ->count();

                $branchComparison[] = [
                    'store_id' => $branch->id,
                    'store_name' => $branch->name,
                    'city' => $branch->city,
                    'address_line' => $branch->address_line,
                    'total_fleet' => $bTotalFleet,
                    'available_bikes' => $bAvailableBikes,
                    'active_bookings_today' => $bActiveBookingsToday,
                    'month_revenue' => $bMonthRevenue,
                    'pending_enquiries' => $bPendingEnquiries,
                    'expiring_documents' => $bExpiringDocs,
                ];
            }
        }

        $activePricingRulesCount = \App\Models\PricingRule::where('is_active', true)
            ->when(! $isSuperAdmin, fn ($q) => $q->where(fn ($sub) => $sub->whereNull('from_store_id')->orWhereIn('from_store_id', $authorizedStoreIds ?? [])))
            ->count();

        $complianceAlertsList = [];
        $complianceAlertsCount = 0;
        if (\Illuminate\Support\Facades\Schema::hasTable('bikes') && \Illuminate\Support\Facades\Schema::hasTable('bike_documents')) {
            try {
                $complianceAlertsList = (clone $bikeQuery)
                    ->with('currentStore')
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
                    ->values()
                    ->take(12)
                    ->all();

                $complianceAlertsCount = max(
                    count($complianceAlertsList),
                    (clone $bikeQuery)
                        ->where(function ($q): void {
                            $cutoff = now()->addDays(30)->toDateString();
                            $q->whereHas('documents', fn ($docQ) => $docQ
                                ->whereIn('document_type', [
                                    \App\Enums\BikeDocumentType::RC->value,
                                    \App\Enums\BikeDocumentType::INSURANCE->value,
                                    \App\Enums\BikeDocumentType::EMISSION_CERTIFICATE->value,
                                ])
                                ->where(fn ($sub) => $sub->whereNull('expiry_date')->orWhere('expiry_date', '<=', $cutoff))
                            )->orWhereDoesntHave('documents', fn ($docQ) => $docQ->whereIn('document_type', [
                                \App\Enums\BikeDocumentType::INSURANCE->value,
                                \App\Enums\BikeDocumentType::EMISSION_CERTIFICATE->value,
                            ]));
                        })
                        ->count()
                );
            } catch (\Throwable) {
                $complianceAlertsList = [];
                $complianceAlertsCount = 0;
            }
        }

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
