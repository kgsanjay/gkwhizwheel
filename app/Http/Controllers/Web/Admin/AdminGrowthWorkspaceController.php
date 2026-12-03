<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\Review;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminGrowthWorkspaceController extends Controller
{
    /**
     * Consolidated Customers & Promos workspace (/admin/growth).
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user?->isSuperAdmin() || $user?->isAdmin(), 403);

        $search = trim((string) $request->query('search', ''));

        $customersQuery = User::query()
            ->where('role', UserRole::CUSTOMER)
            ->withCount('bookings')
            ->with(['kycDocuments' => fn ($q) => $q->latest('id')]);

        if ($search !== '') {
            $term = "%{$search}%";
            $customersQuery->where(function ($q) use ($term): void {
                $q->where('name', 'like', $term)
                    ->orWhere('email', 'like', $term)
                    ->orWhere('phone', 'like', $term);
            });
        }

        $customers = $customersQuery
            ->orderByDesc('id')
            ->limit(100)
            ->get()
            ->map(function (User $c): array {
                $latestKyc = $c->kycDocuments->first();

                return [
                    'id' => $c->id,
                    'name' => $c->name,
                    'email' => $c->email,
                    'phone' => $c->phone,
                    'bookings_count' => (int) $c->bookings_count,
                    'kyc_status' => $latestKyc?->verification_status?->value ?? ($latestKyc?->verification_status ?? 'unverified'),
                    'latest_kyc_id' => $latestKyc?->id,
                    'created_at' => $c->created_at?->toDateString(),
                ];
            });

        $reviews = Review::query()
            ->with(['user:id,name,email', 'bike:id,brand,model_name,registration_number'])
            ->orderByDesc('id')
            ->limit(100)
            ->get()
            ->map(fn (Review $r): array => [
                'id' => $r->id,
                'rating' => $r->rating,
                'comment' => $r->comment,
                'is_visible' => (bool) $r->is_visible,
                'customer_name' => $r->user?->name ?? 'Customer',
                'bike_name' => $r->bike ? trim("{$r->bike->brand} {$r->bike->model_name}") : 'Bike',
                'bike_registration' => $r->bike?->registration_number,
                'created_at' => $r->created_at?->toDateString(),
            ]);

        $couponsProps = app(AdminCouponWebController::class)->getIndexProps($request);

        return Inertia::render('Admin/Growth/Workspace', [
            'active_tab' => (string) $request->query('tab', 'customers'),
            'filters' => [
                'search' => $search,
            ],
            'customers' => $customers,
            'coupons_props' => $couponsProps,
            'reviews' => $reviews,
        ]);
    }
}
