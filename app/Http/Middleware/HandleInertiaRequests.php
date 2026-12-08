<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $publicBranches = fn () => \Illuminate\Support\Facades\Cache::remember('public_branches_v1', 300, static fn (): array => \App\Models\Store::query()
            ->where('status', \App\Enums\StoreStatus::ACTIVE)
            ->orderBy('id')
            ->get()
            ->map(fn (\App\Models\Store $store): array => self::formatBranch($store))
            ->values()
            ->all());

        return [
            ...parent::share($request),
            'site_settings' => fn () => \App\Models\SiteSetting::getAllSettings(),
            'public_branches' => $publicBranches,
            'activeBranch' => fn () => self::resolveActiveBranch($request),
            'active_promo' => fn () => \Illuminate\Support\Facades\Cache::remember('active_promo_v1', 300, static fn () => self::resolveActivePromo()),
            'auth' => [
                'user' => ($webUser = \Illuminate\Support\Facades\Auth::guard('web')->user() ?? ($request->is('admin*') ? \Illuminate\Support\Facades\Auth::guard('admin')->user() : null)) ? $this->formatUser($webUser) : null,
                'admin' => ($adminUser = \Illuminate\Support\Facades\Auth::guard('admin')->user()) ? $this->formatUser($adminUser) : null,
                'quick_auth' => $adminUser ? [
                    'has_mpin' => $adminUser->mpin_hash !== null,
                    'mpin_set_at' => $adminUser->mpin_set_at?->toIso8601String(),
                    'biometric_devices' => $adminUser->webauthnCredentials()
                        ->orderByDesc('id')
                        ->get(['id', 'device_name', 'last_used_at', 'created_at']),
                ] : null,
            ],
            'sidebar_counts' => fn () => ($user = \Illuminate\Support\Facades\Auth::guard('admin')->user() ?? $request->user()) && $user->isStaffOrAdmin() ? [
                'bikes' => [
                    'total' => \App\Models\Booking::whereIn('status', [
                        \App\Enums\BookingStatus::PENDING_PAYMENT,
                        \App\Enums\BookingStatus::CONFIRMED,
                    ])->count(),
                    'pickups' => \App\Models\Booking::where('status', \App\Enums\BookingStatus::CONFIRMED)->count(),
                    'returns' => \App\Models\Booking::where('status', \App\Enums\BookingStatus::HANDED_OVER)->count(),
                    'today_attention' => \App\Models\Booking::where(function ($q): void {
                        $today = now()->toDateString();
                        $q->where('status', \App\Enums\BookingStatus::PENDING_PAYMENT)
                            ->orWhere(fn ($sub) => $sub->where('status', \App\Enums\BookingStatus::CONFIRMED)->whereDate('start_date', '<=', $today))
                            ->orWhere(fn ($sub) => $sub->where('status', \App\Enums\BookingStatus::HANDED_OVER)->whereDate('end_date', '<=', $today));
                    })->count(),
                ],
                'enquiries' => \App\Models\ServiceEnquiry::whereIn('status', ['requested', 'reviewing'])->count(),
                'services' => \App\Models\ServiceBooking::select('service_type', \Illuminate\Support\Facades\DB::raw('count(*) as count'))
                    ->whereIn('status', ['confirmed', 'pending'])
                    ->groupBy('service_type')
                    ->pluck('count', 'service_type')
                    ->toArray(),
                'services_total' => \App\Models\ServiceBooking::whereIn('status', ['confirmed', 'pending'])->count(),
                'staff' => \App\Models\User::whereIn('role', [
                    \App\Enums\UserRole::ADMIN,
                    \App\Enums\UserRole::STORE_MANAGER,
                    \App\Enums\UserRole::MANAGER,
                    \App\Enums\UserRole::STAFF,
                ])->count(),
            ] : null,
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
            'csrf_token' => csrf_token(),
        ];
    }

    /**
     * Format a user instance for shared Inertia auth props.
     *
     * @param  \App\Models\User|null  $user
     * @return array<string, mixed>|null
     */
    protected function formatUser(?\App\Models\User $user): ?array
    {
        if ($user === null) {
            return null;
        }

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'role' => $user->role?->value ?? (string) $user->role,
            'assigned_services' => $user->assignedServicesList(),
            'assigned_stores' => $user->stores()
                ->where('stores.status', \App\Enums\StoreStatus::ACTIVE->value)
                ->get()
                ->map(fn ($s): array => [
                    'id' => $s->id,
                    'name' => $s->name,
                    'city' => $s->city,
                    'slug' => $s->slug,
                ])->values()->all(),
            'can_access_all_stores' => $user->canAccessAllStores(),
            'has_two_factor_enabled' => $user->hasTwoFactorEnabled(),
            'requires_two_factor' => $user->requiresTwoFactor(),
            'vapid_public_key' => config('services.webpush.public_key'),
            'has_push_subscription' => $user->isStaffOrAdmin()
                ? \App\Models\StaffPushSubscription::where('user_id', $user->id)->exists()
                : false,
        ];
    }

    /**
     * Resolve the active branch from route, query, session, or default (Honnavar).
     *
     * @return array<string, mixed>|null
     */
    public static function resolveActiveBranch(Request $request): ?array
    {
        $stores = \Illuminate\Support\Facades\Cache::remember('active_stores_v1', 60, fn () => \App\Models\Store::query()
            ->where('status', \App\Enums\StoreStatus::ACTIVE)
            ->orderBy('id')
            ->get());

        if ($stores->isEmpty()) {
            return null;
        }

        $routeBranch = $request->route('branch');
        $queryBranch = $request->query('branch');
        $firstSegment = $request->segment(1);
        $sessionBranch = $request->hasSession()
            ? ($request->session()->get('selected_branch_slug') ?? $request->session()->get('active_branch'))
            : null;

        $findStore = function (?string $candidate) use ($stores): ?\App\Models\Store {
            if (! is_string($candidate) || trim($candidate) === '') {
                return null;
            }
            $needle = strtolower(trim($candidate));

            return $stores->first(function (\App\Models\Store $s) use ($needle): bool {
                $citySlug = \Illuminate\Support\Str::slug($s->city ?: $s->name);
                $nameSlug = \Illuminate\Support\Str::slug($s->name);

                return $citySlug === $needle
                    || $nameSlug === $needle
                    || strtolower((string) $s->slug) === $needle
                    || strtolower((string) $s->city) === $needle;
            });
        };

        $explicitStore = $findStore(is_string($routeBranch) ? $routeBranch : null)
            ?? $findStore(is_string($queryBranch) ? $queryBranch : null)
            ?? $findStore(is_string($firstSegment) ? $firstSegment : null);

        $store = $explicitStore
            ?? $findStore(is_string($sessionBranch) ? $sessionBranch : null)
            ?? $stores->first(fn (\App\Models\Store $s): bool => str_contains(strtolower((string) ($s->city ?: $s->name)), 'honnavar'))
            ?? $stores->first();

        if (! $store) {
            return null;
        }

        $formatted = self::formatBranch($store);

        if ($explicitStore && $request->hasSession()) {
            $request->session()->put('selected_branch_slug', $formatted['slug']);
            $request->session()->put('active_branch', $formatted['slug']);
        }

        return $formatted;
    }

    /**
     * Resolve the top active, non-expired public coupon from the coupons table.
     *
     * @return array<string, mixed>|null
     */
    public static function resolveActivePromo(): ?array
    {
        $today = now()->toDateString();

        $coupon = \App\Models\Coupon::query()
            ->where('is_active', true)
            ->where(function ($query) use ($today): void {
                $query->whereNull('valid_from')
                    ->orWhereDate('valid_from', '<=', $today);
            })
            ->where(function ($query) use ($today): void {
                $query->whereNull('valid_until')
                    ->orWhereDate('valid_until', '>=', $today);
            })
            ->orderByRaw('CASE WHEN store_id IS NULL THEN 0 ELSE 1 END')
            ->latest('id')
            ->first();

        if (! $coupon) {
            return null;
        }

        $type = $coupon->discount_type instanceof \App\Enums\DiscountType
            ? $coupon->discount_type
            : \App\Enums\DiscountType::tryFrom((string) $coupon->discount_type);

        $isPercent = $type === \App\Enums\DiscountType::PERCENTAGE;
        $amount = (int) round((float) $coupon->value);

        return [
            'id' => $coupon->id,
            'code' => $coupon->code,
            'discount_type' => $type?->value ?? (string) $coupon->discount_type,
            'value' => (float) $coupon->value,
            'discount_label' => $isPercent ? "{$amount}% OFF" : "₹{$amount} OFF",
            'description' => $isPercent
                ? "Save {$amount}% on your coastal booking at checkout."
                : "Flat ₹{$amount} instant savings on your coastal booking.",
            'valid_until' => $coupon->valid_until?->toDateString(),
        ];
    }

    /**
     * Format a Store into the shared branch payload with dynamic enabled_services.
     *
     * @return array<string, mixed>
     */
    public static function formatBranch(\App\Models\Store $store): array
    {
        $slug = \Illuminate\Support\Str::slug($store->city ?: $store->name);
        $whatsappDigits = preg_replace('/\D/', '', (string) ($store->whatsapp ?: $store->phone));
        if (strlen($whatsappDigits) === 10) {
            $whatsappDigits = '91' . $whatsappDigits;
        }
        $enabledServices = self::resolveEnabledServicesForStore($store, $slug);

        return [
            'id' => $store->id,
            'name' => $store->name,
            'public_name' => $store->public_name ?? $store->name,
            'address_line' => $store->address_line,
            'city' => $store->city,
            'state' => $store->state,
            'pincode' => $store->pincode,
            'phone' => $store->phone,
            'whatsapp' => $whatsappDigits,
            'whatsapp_number' => $whatsappDigits,
            'email' => $store->email ?: (\App\Models\SiteSetting::get('support_email') ?: null),
            'operating_hours_label' => $store->operating_hours_label ?: (\App\Models\SiteSetting::get('operating_hours_label') ?: 'Open 24/7'),
            'latitude' => $store->latitude,
            'longitude' => $store->longitude,
            'google_maps_url' => $store->google_maps_url,
            'maps_url' => $store->google_maps_url,
            'slug' => $slug,
            'accepting_online_bookings' => $store->accepting_online_bookings ?? true,
            'booking_pause_notice' => $store->booking_pause_notice,
            'services' => is_array($store->services) ? $store->services : [],
            'enabled_services' => $enabledServices,
        ];
    }

    /**
     * Build the ordered list of enabled services for a specific Store with no hardcoded fallback.
     *
     * @return array<int, array<string, string>>
     */
    public static function resolveEnabledServicesForStore(\App\Models\Store $store, string $branchSlug): array
    {
        $rawServices = $store->services;
        if (! is_array($rawServices) || $rawServices === []) {
            return [];
        }

        // Normalize both list format (['two_wheelers', 'taxi']) and map format (['two_wheelers' => true])
        $enabledKeys = [];
        if (array_is_list($rawServices)) {
            foreach ($rawServices as $key) {
                if (is_string($key) && $key !== '') {
                    $enabledKeys[strtolower(trim($key))] = true;
                }
            }
        } else {
            foreach ($rawServices as $key => $enabled) {
                if (is_string($key) && (bool) $enabled) {
                    $enabledKeys[strtolower(trim($key))] = true;
                }
            }
        }

        $catalog = [
            [
                'keys' => ['two_wheelers', 'bikes', 'bike'],
                'slug' => 'bikes',
                'label' => 'Bike Rentals',
                'icon' => 'bikes',
            ],
            [
                'keys' => ['taxi', 'cabs', 'cab'],
                'slug' => 'cabs',
                'label' => 'Cabs & Taxis',
                'icon' => 'cabs',
            ],
            [
                'keys' => ['homestay', 'homestays'],
                'slug' => 'homestays',
                'label' => 'Homestays',
                'icon' => 'homestays',
            ],
            [
                'keys' => ['rooms', 'room'],
                'slug' => 'rooms',
                'label' => 'Rooms',
                'icon' => 'rooms',
            ],
            [
                'keys' => ['boating', 'boat'],
                'slug' => 'boating',
                'label' => 'Backwater Boating',
                'icon' => 'boating',
            ],
            [
                'keys' => ['scuba'],
                'slug' => 'scuba',
                'label' => 'Scuba Diving',
                'icon' => 'scuba',
            ],
            [
                'keys' => ['guide', 'guides'],
                'slug' => 'guide',
                'label' => 'Local Guides',
                'icon' => 'guide',
            ],
            [
                'keys' => ['tours', 'tour'],
                'slug' => 'tours',
                'label' => 'Tour Packages',
                'icon' => 'tours',
            ],
        ];

        $result = [];
        foreach ($catalog as $entry) {
            $matched = false;
            foreach ($entry['keys'] as $candidateKey) {
                if (isset($enabledKeys[$candidateKey])) {
                    $matched = true;
                    break;
                }
            }
            if ($matched) {
                $result[] = [
                    'slug' => $entry['slug'],
                    'label' => $entry['label'],
                    'shortTitle' => $entry['label'],
                    'icon' => $entry['icon'],
                    'url' => "/{$branchSlug}/services/{$entry['slug']}",
                ];
            }
        }

        return $result;
    }
}
