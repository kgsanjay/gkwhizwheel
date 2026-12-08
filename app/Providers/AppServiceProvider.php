<?php

declare(strict_types=1);

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        \Illuminate\Support\Facades\Gate::policy(\App\Models\Bike::class, \App\Policies\BikePolicy::class);
        \Illuminate\Support\Facades\Gate::policy(\App\Models\PricingRule::class, \App\Policies\PricingRulePolicy::class);
        \Illuminate\Support\Facades\Gate::policy(\App\Models\Coupon::class, \App\Policies\CouponPolicy::class);
        \Illuminate\Support\Facades\Gate::policy(\App\Models\Store::class, \App\Policies\StorePolicy::class);

        \Illuminate\Support\Facades\Event::listen(
            \Illuminate\Notifications\Events\NotificationSent::class,
            [\App\Listeners\LogNotificationAttempt::class, 'handleSent']
        );
        \Illuminate\Support\Facades\Event::listen(
            \Illuminate\Notifications\Events\NotificationFailed::class,
            [\App\Listeners\LogNotificationAttempt::class, 'handleFailed']
        );

        // Security: rate limiters for auth, otp, contact, coupons, bookings, payments, uploads, and reviews
        \Illuminate\Support\Facades\RateLimiter::for('auth', function (\Illuminate\Http\Request $request) {
            return \Illuminate\Cache\RateLimiting\Limit::perMinute(10)->by($request->ip() ?: 'global');
        });

        \Illuminate\Support\Facades\RateLimiter::for('otp', function (\Illuminate\Http\Request $request) {
            $email = strtolower(trim((string) $request->input('email', '')));
            $key = $email !== '' ? $email : ($request->ip() ?: 'global');

            return \Illuminate\Cache\RateLimiting\Limit::perMinute(10)
                ->by($key)
                ->response(function (\Illuminate\Http\Request $req, array $headers) use ($email) {
                    \App\Models\SecurityLog::record(
                        eventType: 'otp_rate_limit',
                        identifier: $email !== '' ? $email : $req->ip(),
                        details: ['path' => $req->path()]
                    );

                    return response()->json([
                        'success' => false,
                        'message' => 'Too many OTP requests. Please wait a minute and try again.',
                    ], 429, $headers);
                });
        });

        \Illuminate\Support\Facades\RateLimiter::for('contact', function (\Illuminate\Http\Request $request) {
            return \Illuminate\Cache\RateLimiting\Limit::perMinute(5)->by($request->ip() ?: 'global');
        });

        \Illuminate\Support\Facades\RateLimiter::for('vitals', function (\Illuminate\Http\Request $request) {
            return \Illuminate\Cache\RateLimiting\Limit::perMinute(60)->by($request->ip() ?: 'global');
        });

        // Slow SQL Query Profiler (> 150ms) active in production/staging (or when explicitly enabled)
        if ($this->app->environment(['production', 'staging']) || config('app.log_slow_queries', false)) {
            \Illuminate\Support\Facades\DB::listen(function (\Illuminate\Database\Events\QueryExecuted $query): void {
                if ($query->time <= 150 || str_contains($query->sql, 'slow_query_logs')) {
                    return;
                }

                static $hasTable = null;
                try {
                    $hasTable ??= \Illuminate\Support\Facades\Schema::hasTable('slow_query_logs');
                    if (! $hasTable) {
                        return;
                    }

                    $route = app()->runningInConsole()
                        ? 'console'
                        : (request()->route()?->getName() ?: request()->path());

                    \App\Models\SlowQueryLog::create([
                        'sql' => mb_substr($query->sql, 0, 2000),
                        'time_ms' => round($query->time, 2),
                        'route' => mb_substr((string) $route, 0, 255),
                        'created_at' => now(),
                    ]);
                } catch (\Throwable) {
                    // Never break application queries if slow query logging fails
                }
            });
        }

        // Automatic Admin Audit Trail for critical pricing, status, refund, and branch changes
        $registerAudit = function (string $modelClass, string $actionPrefix, array $watchedFields): void {
            $modelClass::updated(function ($model) use ($actionPrefix, $watchedFields): void {
                if (! request()->user()?->isStaffOrAdmin()) {
                    return;
                }
                $dirty = array_intersect_key($model->getChanges(), array_flip($watchedFields));
                if ($dirty === []) {
                    return;
                }
                $before = [];
                foreach (array_keys($dirty) as $key) {
                    $before[$key] = $model->getOriginal($key);
                }
                \App\Models\AdminAuditLog::record(
                    action: "{$actionPrefix}.updated",
                    subject: $model,
                    before: $before,
                    after: $dirty
                );
            });
        };

        $registerAudit(\App\Models\Bike::class, 'bike.pricing_or_status', ['base_daily_rate_override', 'deposit_amount_override', 'gst_rate', 'status']);
        $registerAudit(\App\Models\ServiceItem::class, 'service_item.rate_or_status', ['price_base', 'price_unit', 'status']);
        $registerAudit(\App\Models\Booking::class, 'booking.lifecycle', ['status', 'total_amount', 'refund_amount']);
        $registerAudit(\App\Models\ServiceBooking::class, 'service_booking.lifecycle', ['status', 'total_amount', 'advance_paid']);
        $registerAudit(\App\Models\Store::class, 'branch.status_or_pause', ['status', 'accepting_online_bookings', 'booking_pause_notice']);

        \Illuminate\Support\Facades\RateLimiter::for('coupons', function (\Illuminate\Http\Request $request) {
            return \Illuminate\Cache\RateLimiting\Limit::perMinute(20)->by($request->user()?->id ? (string) $request->user()->id : ($request->ip() ?: 'global'));
        });

        \Illuminate\Support\Facades\RateLimiter::for('bookings', function (\Illuminate\Http\Request $request) {
            if ($request->hasHeader('X-App-Platform') || in_array($request->header('X-Client-Type'), ['customer_app', 'staff_app'], true)) {
                $isStaff = $request->header('X-Client-Type') === 'staff_app';
                $limit = $isStaff ? 180 : 120;
                $platform = strtolower((string) ($request->header('X-App-Platform') ?: 'mobile'));
                $userKey = $request->user()?->id ? 'user:' . $request->user()->id : 'ip:' . ($request->ip() ?: 'global');
                return \Illuminate\Cache\RateLimiting\Limit::perMinute($limit)->by("mobile-api:{$platform}:{$userKey}");
            }

            return \Illuminate\Cache\RateLimiting\Limit::perMinute(60)->by($request->user()?->id ? (string) $request->user()->id : ($request->ip() ?: 'global'));
        });

        \Illuminate\Support\Facades\RateLimiter::for('payments', function (\Illuminate\Http\Request $request) {
            return \Illuminate\Cache\RateLimiting\Limit::perMinute(30)->by($request->user()?->id ? (string) $request->user()->id : ($request->ip() ?: 'global'));
        });

        \Illuminate\Support\Facades\RateLimiter::for('uploads', function (\Illuminate\Http\Request $request) {
            return \Illuminate\Cache\RateLimiting\Limit::perMinute(15)->by($request->user()?->id ? (string) $request->user()->id : ($request->ip() ?: 'global'));
        });

        \Illuminate\Support\Facades\RateLimiter::for('reviews', function (\Illuminate\Http\Request $request) {
            return \Illuminate\Cache\RateLimiting\Limit::perMinute(5)->by($request->user()?->id ? (string) $request->user()->id : ($request->ip() ?: 'global'));
        });

        // Security: rate limiter specifically for mobile apps (Block F: Customer Mobile, Block G: Staff Operations)
        \Illuminate\Support\Facades\RateLimiter::for('mobile-api', function (\Illuminate\Http\Request $request) {
            $clientType = $request->header('X-Client-Type');
            $user = $request->user();
            $role = $user?->role instanceof \BackedEnum ? $user->role->value : (string) ($user?->role ?? '');

            $isStaff = $clientType === 'staff_app'
                || in_array($role, ['staff', 'store_manager', 'super_admin'], true)
                || $request->is('api/v1/staff*');

            $isCustomer = $clientType === 'customer_app'
                || $role === 'customer'
                || $request->is('api/v1/customer*')
                || $request->is('api/v1/bookings*');

            // Sized appropriately for mobile traffic:
            // Block G (Staff Ops): 180 rpm (3 req/sec) for barcode scanning, customer intake & batch sync
            // Block F (Customer App): 120 rpm (2 req/sec) for customer browsing, bookings & payment polling
            // Guest / Unauthenticated: 60 rpm
            if ($isStaff && $user !== null) {
                $limit = 180;
            } elseif ($isCustomer && $user !== null) {
                $limit = 120;
            } else {
                $limit = 60;
            }

            $platform = strtolower((string) ($request->header('X-App-Platform') ?: 'mobile'));
            $appVersion = (string) ($request->header('X-App-Version') ?: '1.0.0');
            $identifier = $user?->id ? 'user:' . $user->id : 'ip:' . ($request->ip() ?: 'global');
            $key = "mobile-api:{$platform}:{$identifier}";

            // Versioning / Deprecation safety check
            $minVersion = $isStaff
                ? (string) config('app.staff_app_min_version', '1.0.0')
                : (string) config('app.customer_app_min_version', '1.0.0');

            $isDeprecated = version_compare($appVersion, $minVersion, '<');

            return \Illuminate\Cache\RateLimiting\Limit::perMinute($limit)
                ->by($key)
                ->response(function (\Illuminate\Http\Request $request, array $headers) use ($appVersion, $minVersion, $isDeprecated) {
                    $responseHeaders = $headers;
                    if ($isDeprecated) {
                        $responseHeaders['X-API-Deprecated'] = 'true';
                        $responseHeaders['X-API-Minimum-Version'] = $minVersion;
                    }

                    return response()->json([
                        'success' => false,
                        'message' => 'Too many mobile API requests. Please slow down and try again later.',
                        'errors' => [
                            'code' => 'MOBILE_RATE_LIMIT_EXCEEDED',
                            'retry_after' => (int) ($headers['Retry-After'] ?? 60),
                            'client_version' => $appVersion,
                            'min_supported_version' => $minVersion,
                            'is_deprecated_client' => $isDeprecated,
                        ],
                    ], 429, $responseHeaders);
                });
        });

        // Wire CSP nonce with Vite scripts
        if (class_exists(\Illuminate\Support\Facades\Vite::class)) {
            $this->app->resolving('csp-nonce', function (string $nonce): void {
                \Illuminate\Support\Facades\Vite::useCspNonce($nonce);
            });
        }
    }
}
