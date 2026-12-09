<?php

declare(strict_types=1);

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/sitemap.xml', [\App\Http\Controllers\Web\SitemapController::class, 'index'])->name('sitemap');
Route::get('/blog', [\App\Http\Controllers\Web\BlogController::class, 'index'])->name('blog.index');
Route::get('/blog/{slug}', [\App\Http\Controllers\Web\BlogController::class, 'show'])->name('blog.show');

Route::get('/', \App\Http\Controllers\Web\HomeController::class)->name('home');

Route::get('/bike-rentals/branches/{id}/{slug?}', [\App\Http\Controllers\Web\BranchBikeRentalController::class, 'show'])
    ->whereNumber('id')->name('bike-rentals.branches.show');
Route::get('/{branch}/services/bikes/checkout', [\App\Http\Controllers\Web\BikeCheckoutWebController::class, 'show'])
    ->name('branch.bikes.checkout');
Route::get('/{branch}/services/{serviceSlug}', [\App\Http\Controllers\Web\BranchServiceLandingWebController::class, 'show'])
    ->where('branch', '^(?!admin|api|services|blog|explore|account|login|register|logout).*$')
    ->name('branch.service.show');
Route::get('/services/bikes', [\App\Http\Controllers\Web\BikeWebController::class, 'index'])->name('bikes.index');
Route::get('/services/bikes/models/{id}/{slug?}', [\App\Http\Controllers\Web\BikeModelWebController::class, 'show'])
    ->whereNumber('id')->name('services.bikes.models.show');
Route::get('/services/bikes/checkout', [\App\Http\Controllers\Web\BikeCheckoutWebController::class, 'show'])
    ->name('services.bikes.checkout');
Route::get('/services/bikes/{id}', [\App\Http\Controllers\Web\BikeWebController::class, 'show'])->name('services.bikes.show');
Route::redirect('/bikes', '/services/bikes', 301);
Route::redirect('/services/two-wheelers', '/services/bikes', 301);
Route::get('/bikes/{id}', [\App\Http\Controllers\Web\BikeWebController::class, 'show'])->name('bikes.show');

Route::get('/services', [\App\Http\Controllers\Web\BranchServiceLandingWebController::class, 'index'])->name('services');
Route::get('/services/{slug}', function (string $slug) {
    $serviceTypeMap = [
        'two-wheelers' => 'two_wheelers',
        'bikes' => 'two_wheelers',
        'taxi' => 'taxi',
        'cabs' => 'taxi',
        'boating' => 'boating',
        'scuba' => 'scuba',
        'homestay' => 'homestay',
        'homestays' => 'homestay',
        'guide' => 'guide',
        'tours' => 'tours',
    ];
    $mappedType = $serviceTypeMap[$slug] ?? $slug;
    $availableItems = \App\Models\ServiceItem::where('service_type', $mappedType)
        ->whereIn('status', ['available', 'active'])
        ->with(['images' => fn ($q) => $q->orderBy('sort_order')])
        ->orderBy('sort_order')
        ->get();

    if ($slug === 'cabs' || $slug === 'taxi' || $slug === 'taxi-services') {
        return Inertia::render('CabsPage', [
            'slug' => $slug,
            'availableItems' => $availableItems,
        ]);
    }

    if ($slug === 'homestay' || $slug === 'homestays' || $slug === 'stays') {
        return Inertia::render('HomestaysPage', [
            'slug' => $slug,
            'availableItems' => $availableItems,
        ]);
    }

    if ($slug === 'boating' || $slug === 'boat' || $slug === 'boat-cruise' || $slug === 'sharavathi-boating') {
        return Inertia::render('BoatingPage', [
            'slug' => $slug,
            'availableItems' => $availableItems,
        ]);
    }

    if ($slug === 'scuba' || $slug === 'scuba-diving' || $slug === 'netrani' || $slug === 'netrani-scuba') {
        return Inertia::render('ScubaPage', [
            'slug' => $slug,
            'availableItems' => $availableItems,
        ]);
    }

    if ($slug === 'guide' || $slug === 'guides' || $slug === 'tour-guide' || $slug === 'tour-guides' || $slug === 'local-guide') {
        return Inertia::render('GuidePage', [
            'slug' => $slug,
            'availableItems' => $availableItems,
        ]);
    }

    if ($slug === 'tours' || $slug === 'tour' || $slug === 'packages' || $slug === 'package' || $slug === 'tour-packages' || $slug === 'karnataka-tours') {
        return Inertia::render('ToursPage', [
            'slug' => $slug,
            'availableItems' => $availableItems,
        ]);
    }

    return Inertia::render('ServiceDetail', [
        'slug' => $slug,
        'availableItems' => $availableItems,
    ]);
})->name('services.show');

Route::get('/services/{slug}/{id}', function (string $slug, int $id) {
    $serviceTypeMap = [
        'two-wheelers' => 'two_wheelers',
        'bikes' => 'two_wheelers',
        'taxi' => 'taxi',
        'cabs' => 'taxi',
        'boating' => 'boating',
        'scuba' => 'scuba',
        'homestay' => 'homestay',
        'homestays' => 'homestay',
        'guide' => 'guide',
        'tours' => 'tours',
    ];
    $mappedType = $serviceTypeMap[$slug] ?? $slug;
    $item = \App\Models\ServiceItem::where('service_type', $mappedType)
        ->whereIn('status', ['available', 'active'])
        ->findOrFail($id);

    $availableItems = \App\Models\ServiceItem::where('service_type', $mappedType)
        ->whereIn('status', ['available', 'active'])
        ->with(['images' => fn ($q) => $q->orderBy('sort_order')])
        ->orderBy('sort_order')
        ->get();

    return Inertia::render('ServiceDetail', [
        'slug' => $slug,
        'item' => $item,
        'availableItems' => $availableItems,
    ]);
})->name('services.items.show');
Route::post('/services/cabs/enquire', [\App\Http\Controllers\Web\CabEnquiryWebController::class, 'store'])
    ->name('services.cabs.enquire');
Route::post('/services/enquire', [\App\Http\Controllers\Web\ServiceEnquiryWebController::class, 'store'])
    ->middleware(['auth', 'throttle:bookings'])
    ->name('services.enquire');

Route::post('/services/book', [\App\Http\Controllers\Web\CustomerServiceBookingController::class, 'store'])
    ->middleware('throttle:bookings')
    ->name('services.book');
Route::post('/services/quote', [\App\Http\Controllers\Web\CustomerServiceBookingController::class, 'calculateQuote'])
    ->middleware('throttle:coupons')
    ->name('services.quote');
Route::get('/services/bookings/{bookingNumber}/confirmation', [\App\Http\Controllers\Web\CustomerServiceBookingController::class, 'confirmation'])->name('services.booking.confirmation');
Route::get('/services/booking/confirmation/{bookingNumber}', fn (string $bookingNumber) => redirect()->route('services.booking.confirmation', $bookingNumber));
Route::post('/services/bookings/{bookingNumber}/initiate-payment', [\App\Http\Controllers\Web\CustomerServiceBookingController::class, 'initiatePayment'])
    ->middleware('throttle:payments')
    ->name('services.booking.initiate-payment');
Route::post('/services/bookings/{bookingNumber}/verify-payment', [\App\Http\Controllers\Web\CustomerServiceBookingController::class, 'verifyPayment'])
    ->middleware('throttle:payments')
    ->name('services.booking.verify-payment');
Route::get('/services/bookings/{bookingNumber}/voucher', [\App\Http\Controllers\Web\CustomerServiceBookingController::class, 'downloadVoucher'])->name('services.booking.voucher');
Route::get('/services/bookings/{bookingNumber}/print', [\App\Http\Controllers\Web\CustomerServiceBookingController::class, 'printVoucher'])->name('services.booking.print');
Route::get('/services/bookings/{bookingNumber}/qr', [\App\Http\Controllers\Web\CustomerServiceBookingController::class, 'qrCode'])->name('services.booking.qr');
Route::get('/about', fn () => Inertia::render('About'))->name('about');
Route::get('/about-us', fn () => Inertia::render('About'));
Route::get('/explore', fn () => Inertia::render('ExplorePage', ['initialTown' => 'all']))->name('explore');
Route::get('/explore/{town}', function (string $town) {
    return Inertia::render('ExplorePage', ['initialTown' => $town]);
})->whereIn('town', ['honnavar', 'kumta', 'bhatkal', 'gokarna'])->name('explore.town');
Route::get('/explore/{town}/{place}', function (string $town, string $place) {
    $validPlaces = [
        'honnavar' => ['sharavathi-backwater', 'mangrove-boardwalk', 'eco-beach', 'joy-n-joy-waterpark', 'apsarakonda', 'samshi-hanging-bridge'],
        'kumta' => ['mirjan-fort', 'vannalli-beach', 'nirvana-beach'],
        'bhatkal' => ['murudeshwar-temple', 'lighthouse-bhatkal', 'netrani-island'],
        'gokarna' => ['om-beach', 'kudle-beach', 'mahabaleshwar-temple', 'yana-caves'],
    ];

    abort_unless(in_array($place, $validPlaces[$town] ?? [], true), 404);

    return Inertia::render('ExplorePlaceDetail', [
        'town' => $town,
        'slug' => $place,
    ]);
})->whereIn('town', ['honnavar', 'kumta', 'bhatkal', 'gokarna'])->name('explore.place');
Route::get('/explore-honnavar', fn () => Inertia::render('ExplorePage', ['initialTown' => 'honnavar']));
Route::get('/how-it-works', fn () => Inertia::render('HowItWorks'))->name('how-it-works');
Route::get('/contact', fn () => Inertia::render('Contact'))->name('contact');
Route::post('/contact', [\App\Http\Controllers\Web\ContactWebController::class, 'store'])
    ->middleware('throttle:contact')
    ->name('contact.store');
Route::get('/terms', fn () => Inertia::render('Terms'))->name('terms');
Route::get('/terms-and-conditions', fn () => Inertia::render('Terms'))->name('terms-and-conditions');
Route::get('/rental-terms', fn () => Inertia::render('Terms'));
Route::get('/privacy', fn () => Inertia::render('Privacy'))->name('privacy');
Route::get('/privacy-policy', fn () => Inertia::render('Privacy'))->name('privacy-policy');
Route::get('/refund-policy', fn () => Inertia::render('Legal/RefundPolicy'))->name('refund-policy');
Route::get('/refund', fn () => Inertia::render('Legal/RefundPolicy'));
Route::get('/rider-safety-kyc', fn () => Inertia::render('Legal/RiderSafetyKyc'))->name('rider-safety-kyc');
Route::get('/cookie-policy', fn () => Inertia::render('Legal/CookiePolicy'))->name('cookie-policy');

Route::get('/track-booking', [\App\Http\Controllers\Web\TrackBookingController::class, 'index'])->name('track-booking');
Route::post('/track-booking', [\App\Http\Controllers\Web\TrackBookingController::class, 'lookup'])
    ->middleware('throttle:10,1')
    ->name('track-booking.lookup');

Route::get('/bookings/{id}/confirmation', [\App\Http\Controllers\Web\BookingWebController::class, 'confirmation'])->name('bookings.confirmation');
Route::get('/bookings/{id}', fn (int $id) => redirect()->route('bookings.confirmation', $id))->whereNumber('id');
Route::get('/bookings/{id}/voucher', [\App\Http\Controllers\Web\BookingWebController::class, 'downloadVoucher'])->name('bookings.voucher');
Route::get('/bookings/{reference}/receipt', [\App\Http\Controllers\Web\BookingWebController::class, 'receipt'])->name('bookings.receipt');
Route::get('/bookings/{id}/billing-statement', [\App\Http\Controllers\Web\BookingWebController::class, 'downloadBillingStatement'])
    ->middleware('auth')->whereNumber('id')->name('bookings.billing-statement');
Route::get('/bookings/{id}/print', [\App\Http\Controllers\Web\BookingWebController::class, 'printVoucher'])->name('bookings.print');
Route::get('/bookings/{id}/qr', [\App\Http\Controllers\Web\BookingWebController::class, 'qrCode'])->name('bookings.qr');
Route::post('/dev/bookings/{id}/simulate-payment', [\App\Http\Controllers\Web\BookingWebController::class, 'simulateTestPayment'])->name('dev.bookings.simulate-payment');
Route::match(['get', 'post'], '/payment/phonepe/callback', [\App\Http\Controllers\Web\BookingWebController::class, 'handlePhonePeCallback'])
    ->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class])
    ->name('payment.phonepe.callback');

Route::get('/account', [\App\Http\Controllers\Web\CustomerAccountWebController::class, 'index'])->name('account.index');
Route::get('/my-bookings', fn () => redirect()->route('account.index'));
Route::get('/account/bookings', fn () => redirect()->route('account.index'))->name('account.bookings.index');
Route::get('/account/bookings/{id}', [\App\Http\Controllers\Web\CustomerAccountWebController::class, 'show'])->name('account.bookings.show');
Route::post('/account/bookings/{id}/pay', [\App\Http\Controllers\Web\CustomerAccountWebController::class, 'payBooking'])->middleware('auth')->name('account.bookings.pay');
Route::post('/account/bookings/{id}/cancel', [\App\Http\Controllers\Web\CustomerAccountWebController::class, 'cancelBooking'])->middleware('auth')->name('account.bookings.cancel');
Route::post('/account/bookings/{id}/extend', [\App\Http\Controllers\Web\CustomerAccountWebController::class, 'extendBooking'])->middleware('auth')->name('account.bookings.extend');
Route::post('/account/bookings/{id}/review', [\App\Http\Controllers\Web\CustomerAccountWebController::class, 'reviewBooking'])->middleware('auth')->name('account.bookings.review');
Route::post('/account/profile', [\App\Http\Controllers\Web\CustomerAccountWebController::class, 'updateProfile'])->middleware(['auth', 'throttle:auth'])->name('account.profile.update');
Route::get('/account/kyc', [\App\Http\Controllers\Web\CustomerAccountWebController::class, 'kyc'])->name('account.kyc');
Route::post('/account/kyc/upload', [\App\Http\Controllers\Api\V1\Customer\CustomerKycController::class, 'store'])->middleware(['auth', 'throttle:uploads'])->name('account.kyc.upload');
Route::get('/account/kyc/{id}/download', [\App\Http\Controllers\Api\V1\Customer\CustomerKycController::class, 'download'])->middleware('auth')->name('account.kyc.download');

// Authentication
Route::get('/login', [\App\Http\Controllers\Web\Admin\AdminAuthController::class, 'create'])->name('login');
Route::post('/login', [\App\Http\Controllers\Web\Admin\AdminAuthController::class, 'storeCustomer'])->middleware('throttle:auth')->name('login.store');
Route::post('/login/otp/request', [\App\Http\Controllers\Web\Admin\AdminAuthController::class, 'requestCustomerOtp'])->middleware('throttle:auth')->name('login.otp.request');
Route::post('/login/otp/verify', [\App\Http\Controllers\Web\Admin\AdminAuthController::class, 'verifyCustomerOtp'])->middleware('throttle:auth')->name('login.otp.verify');
Route::get('/signup', [\App\Http\Controllers\Web\Admin\AdminAuthController::class, 'createRegister'])->name('register');
Route::get('/register', [\App\Http\Controllers\Web\Admin\AdminAuthController::class, 'createRegister']);
Route::post('/register', [\App\Http\Controllers\Web\Admin\AdminAuthController::class, 'storeRegister'])->middleware('throttle:auth')->name('register.store');
Route::get('/auth/google', [\App\Http\Controllers\Web\Auth\GoogleAuthController::class, 'redirectToGoogle'])->middleware('throttle:auth')->name('auth.google');
Route::get('/auth/google/callback', [\App\Http\Controllers\Web\Auth\GoogleAuthController::class, 'handleGoogleCallback'])->middleware('throttle:auth')->name('auth.google.callback');
Route::get('/admin/login', [\App\Http\Controllers\Web\Admin\AdminAuthController::class, 'create'])->name('admin.login');
Route::post('/admin/login', [\App\Http\Controllers\Web\Admin\AdminAuthController::class, 'storeAdmin'])->middleware('throttle:auth')->name('admin.login.store');
Route::post('/admin/quick-auth/mpin-login', [\App\Http\Controllers\Web\Admin\AdminQuickAuthController::class, 'mpinLogin'])->middleware('throttle:5,1')->name('admin.quick-auth.mpin-login');
Route::post('/admin/quick-auth/webauthn/login-options', [\App\Http\Controllers\Web\Admin\AdminQuickAuthController::class, 'webauthnLoginOptions'])->middleware('throttle:10,1')->name('admin.quick-auth.webauthn.login-options');
Route::post('/admin/quick-auth/webauthn/login', [\App\Http\Controllers\Web\Admin\AdminQuickAuthController::class, 'webauthnLogin'])->middleware('throttle:5,1')->name('admin.quick-auth.webauthn.login');
Route::post('/admin/quick-auth/forget-device', [\App\Http\Controllers\Web\Admin\AdminQuickAuthController::class, 'forgetDevice'])->name('admin.quick-auth.forget-device');
Route::post('/logout', [\App\Http\Controllers\Web\Admin\AdminAuthController::class, 'destroy'])->name('logout');
Route::post('/customer/switch-account', [\App\Http\Controllers\Web\Admin\AdminAuthController::class, 'switchCustomerAccount'])->name('customer.switch-account');
Route::post('/admin/logout', [\App\Http\Controllers\Web\Admin\AdminAuthController::class, 'destroy'])->name('admin.logout');

// Two-Factor Authentication (TOTP)
Route::get('/admin/2fa/challenge', [\App\Http\Controllers\Web\Admin\AdminAuthController::class, 'twoFactorChallenge'])->name('admin.2fa.challenge');
Route::post('/admin/2fa/challenge', [\App\Http\Controllers\Web\Admin\AdminAuthController::class, 'twoFactorAuthenticate'])->middleware('throttle:auth')->name('admin.2fa.verify');
Route::get('/admin/2fa/setup', [\App\Http\Controllers\Web\Admin\AdminAuthController::class, 'twoFactorSetup'])->name('admin.2fa.setup');
Route::post('/admin/2fa/confirm', [\App\Http\Controllers\Web\Admin\AdminAuthController::class, 'twoFactorConfirm'])->middleware('throttle:auth')->name('admin.2fa.confirm');
Route::get('/admin/2fa/recovery-codes', [\App\Http\Controllers\Web\Admin\AdminAuthController::class, 'twoFactorRecoveryCodes'])->middleware('auth:admin')->name('admin.2fa.recovery-codes');
Route::post('/admin/2fa/disable', [\App\Http\Controllers\Web\Admin\AdminAuthController::class, 'twoFactorDisable'])->middleware('auth:admin')->name('admin.2fa.disable');

Route::middleware(['admin.timeout', 'admin.auth', 'auth:admin'])->prefix('staff')->group(function (): void {
    Route::get('/scan', [\App\Http\Controllers\Web\Admin\StaffQrScanController::class, 'index'])->name('staff.scan.index');
    Route::get('/scan/{booking_reference}', [\App\Http\Controllers\Web\Admin\StaffQrScanController::class, 'show'])->name('staff.scan');
    Route::post('/scan/{booking_reference}/handover', [\App\Http\Controllers\Web\Admin\StaffQrScanController::class, 'handover'])->name('staff.scan.handover');
    Route::post('/scan/{booking_reference}/return', [\App\Http\Controllers\Web\Admin\StaffQrScanController::class, 'completeReturn'])->name('staff.scan.return');
    Route::post('/bookings/{booking}/initiate-phonepe-balance', [\App\Http\Controllers\Web\Admin\StaffQrScanController::class, 'initiatePhonepeBalance'])->name('staff.bookings.initiate-phonepe-balance');
    Route::get('/bookings/{booking}/payment-status', [\App\Http\Controllers\Web\Admin\StaffQrScanController::class, 'paymentStatus'])->name('staff.bookings.payment-status');
    Route::post('/bookings/{booking}/confirm-cash-balance', [\App\Http\Controllers\Web\Admin\StaffQrScanController::class, 'confirmCashBalance'])->name('staff.bookings.confirm-cash-balance');
    Route::get('/walk-in-options', [\App\Http\Controllers\Web\Admin\WalkInBookingController::class, 'options'])->name('staff.walk-in.options');
    Route::post('/walk-in', [\App\Http\Controllers\Web\Admin\WalkInBookingController::class, 'store'])->name('staff.walk-in.store');
});

// Admin & Staff Portal Shell
Route::middleware(['admin.timeout', 'admin.auth', 'auth:admin'])->prefix('admin')->group(function (): void {
    Route::get('/', [\App\Http\Controllers\Web\Admin\AdminDashboardController::class, 'index'])->name('admin.index');
    Route::get('/dashboard', [\App\Http\Controllers\Web\Admin\AdminDashboardController::class, 'index'])->name('admin.dashboard');
    Route::get('/scan', fn () => redirect()->route('staff.scan.index'))->name('admin.scan');
    Route::get('/walk-in-options', [\App\Http\Controllers\Web\Admin\WalkInBookingController::class, 'options'])->name('admin.walk-in.options');
    Route::post('/bookings/walk-in', [\App\Http\Controllers\Web\Admin\WalkInBookingController::class, 'store'])->name('admin.bookings.walk-in');
    Route::get('/relocations', function (\Illuminate\Http\Request $request) {
        if ($request->expectsJson()) {
            return app(\App\Http\Controllers\Web\Admin\BikeRelocationController::class)->index($request);
        }

        return redirect()->route('admin.bikes.index', array_filter([
            'tab' => 'relocations',
            'store_id' => $request->query('store_id'),
        ]), 301);
    })->name('admin.relocations.index');
    Route::post('/relocations/{id}/confirm-receipt', [\App\Http\Controllers\Web\Admin\BikeRelocationController::class, 'confirmReceipt'])
        ->middleware('role:super_admin')->name('admin.relocations.confirm-receipt');
    Route::post('/relocations/{id}/dismiss', [\App\Http\Controllers\Web\Admin\BikeRelocationController::class, 'dismiss'])
        ->middleware('role:super_admin')->name('admin.relocations.dismiss');
    Route::post('/relocations/{id}/status', [\App\Http\Controllers\Web\Admin\BikeRelocationController::class, 'updateStatus'])
        ->name('admin.relocations.update-status');
    Route::get('/dispatch', fn (\Illuminate\Http\Request $request) => redirect()->route('admin.bookings.index', array_filter([
        'view' => 'timeline',
        'store_id' => $request->query('store_id'),
    ]), 301))->name('admin.dispatch.index');
    Route::get('/operations', fn () => redirect()->route('admin.bookings.index', ['status' => 'confirmed'], 301))->name('admin.operations');
    Route::get('/customers', fn () => redirect()->route('admin.growth.index', ['tab' => 'customers'], 301))->name('admin.customers');

    // Ground Coordinator QR Scanner & Fast Check-In
    Route::get('/check-in', [\App\Http\Controllers\Web\Admin\AdminCheckInWebController::class, 'index'])->name('admin.check-in.index');
    Route::post('/check-in/lookup', [\App\Http\Controllers\Web\Admin\AdminCheckInWebController::class, 'lookup'])->name('admin.check-in.lookup');
    Route::post('/check-in/sync', [\App\Http\Controllers\Web\Admin\AdminCheckInWebController::class, 'sync'])->name('admin.check-in.sync');
    Route::post('/check-in/{type}/{id}/process', [\App\Http\Controllers\Web\Admin\AdminCheckInWebController::class, 'process'])->name('admin.check-in.process');

    // Bike Inventory
    Route::get('/bike-models', function (\Illuminate\Http\Request $request) {
        $user = $request->user();
        abort_unless($user?->isSuperAdmin() || $user?->isAdmin(), 403);

        return redirect()->route('admin.bikes.index', ['tab' => 'models'], 301);
    })->name('admin.bike-models.index');
    Route::post('/bike-models', [\App\Http\Controllers\Web\Admin\AdminBikeModelWebController::class, 'store'])->name('admin.bike-models.store');
    Route::match(['put', 'post'], '/bike-models/{id}', [\App\Http\Controllers\Web\Admin\AdminBikeModelWebController::class, 'update'])->name('admin.bike-models.update');
    Route::match(['patch', 'post'], '/bike-models/{id}/toggle-active', [\App\Http\Controllers\Web\Admin\AdminBikeModelWebController::class, 'toggleActive'])->name('admin.bike-models.toggle-active');
    Route::delete('/bike-models/{id}', [\App\Http\Controllers\Web\Admin\AdminBikeModelWebController::class, 'destroy'])->name('admin.bike-models.destroy');
    Route::post('/bike-models/{id}/branch-prices', [\App\Http\Controllers\Web\Admin\AdminBikeModelWebController::class, 'saveBranchPrice'])->name('admin.bike-models.branch-prices');
    Route::post('/bike-models/{id}/bikes/bulk', [\App\Http\Controllers\Web\Admin\AdminBikeModelWebController::class, 'bulkRegister'])->name('admin.bike-models.bulk-register');
    Route::get('/bikes', [\App\Http\Controllers\Web\Admin\AdminBikeWebController::class, 'index'])->name('admin.bikes.index');
    Route::post('/bikes/bulk-pricing', [\App\Http\Controllers\Web\Admin\AdminBikeWebController::class, 'bulkPricing'])->name('admin.bikes.bulk-pricing');
    Route::post('/bikes/{id}/quick-price', [\App\Http\Controllers\Web\Admin\AdminBikeWebController::class, 'quickPrice'])->name('admin.bikes.quick-price');
    Route::post('/bikes/{id}/toggle-maintenance', [\App\Http\Controllers\Web\Admin\AdminBikeWebController::class, 'toggleMaintenance'])->name('admin.bikes.toggle-maintenance');
    Route::post('/bikes/{id}/upload-document', [\App\Http\Controllers\Web\Admin\AdminBikeWebController::class, 'uploadDocument'])->name('admin.bikes.upload-document');
    Route::get('/bikes/create', function () {
        \Illuminate\Support\Facades\Gate::authorize('create', \App\Models\Bike::class);

        return redirect()->route('admin.bikes.index', ['action' => 'create'], 301);
    })->name('admin.bikes.create');
    Route::post('/bikes', [\App\Http\Controllers\Web\Admin\AdminBikeWebController::class, 'store'])->name('admin.bikes.store');
    Route::get('/bikes/export-sample-csv', [\App\Http\Controllers\Web\Admin\AdminBikeWebController::class, 'exportSampleCsv'])->name('admin.bikes.export-sample-csv');
    Route::post('/bikes/import-csv', [\App\Http\Controllers\Web\Admin\AdminBikeWebController::class, 'importCsv'])->name('admin.bikes.import-csv');
    Route::get('/bikes/{id}/edit', [\App\Http\Controllers\Web\Admin\AdminBikeWebController::class, 'edit'])->name('admin.bikes.edit');
    Route::match(['post', 'put'], '/bikes/{id}', [\App\Http\Controllers\Web\Admin\AdminBikeWebController::class, 'update'])->name('admin.bikes.update');
    Route::delete('/bikes/{id}', [\App\Http\Controllers\Web\Admin\AdminBikeWebController::class, 'destroy'])->name('admin.bikes.destroy');

    // Cab inventory foundation — draft-only registration; approval/dispatch is a later gate.
    Route::get('/cab-inventory/vehicles', [\App\Http\Controllers\Web\Admin\AdminCabInventoryController::class, 'vehicles'])->name('admin.cab-inventory.vehicles.index');
    Route::post('/cab-inventory/vehicles', [\App\Http\Controllers\Web\Admin\AdminCabInventoryController::class, 'storeVehicle'])->name('admin.cab-inventory.vehicles.store');
    Route::get('/cab-inventory/drivers', [\App\Http\Controllers\Web\Admin\AdminCabInventoryController::class, 'drivers'])->name('admin.cab-inventory.drivers.index');
    Route::post('/cab-inventory/drivers', [\App\Http\Controllers\Web\Admin\AdminCabInventoryController::class, 'storeDriver'])->name('admin.cab-inventory.drivers.store');

    // Cab rates are authored as drafts; only independently approved rates
    // can be simulated. No customer-facing payment/booking route is created.
    Route::get('/cab-fares', [\App\Http\Controllers\Web\Admin\AdminCabFareController::class, 'index'])->name('admin.cab-fares.index');
    Route::post('/cab-fares', [\App\Http\Controllers\Web\Admin\AdminCabFareController::class, 'store'])->name('admin.cab-fares.store');
    Route::post('/cab-fares/simulate', [\App\Http\Controllers\Web\Admin\AdminCabFareController::class, 'simulate'])->name('admin.cab-fares.simulate');

    // Branch-scoped cab operations UI (no gateway refunds or customer confirmations).
    Route::post('/cab-disputes/{id}/transition', [\App\Http\Controllers\Web\Admin\AdminCabDisputeController::class, 'transition'])->name('admin.cab-disputes.transition');
    Route::post('/cab-bookings/{bookingId}/disputes', [\App\Http\Controllers\Web\Admin\AdminCabDisputeController::class, 'store'])->name('admin.cab-bookings.disputes.store');
    Route::get('/cabs', [\App\Http\Controllers\Web\Admin\AdminCabsWorkspaceController::class, 'index'])->name('admin.cabs.index');
    Route::get('/cab-operations', fn (\Illuminate\Http\Request $request) => redirect()->route('admin.cabs.index', ['tab' => 'bookings'], 301))->name('admin.cab-operations.index');

    // Verified cab dispatch (no customer instant booking or payment).
    Route::get('/cab-dispatches', [\App\Http\Controllers\Web\Admin\AdminCabDispatchController::class, 'index'])->name('admin.cab-dispatches.index');
    Route::post('/cab-dispatches', [\App\Http\Controllers\Web\Admin\AdminCabDispatchController::class, 'assign'])->name('admin.cab-dispatches.assign');
    Route::post('/cab-dispatches/{id}/start', [\App\Http\Controllers\Web\Admin\AdminCabDispatchController::class, 'start'])->name('admin.cab-dispatches.start');
    Route::post('/cab-dispatches/{id}/complete', [\App\Http\Controllers\Web\Admin\AdminCabDispatchController::class, 'complete'])->name('admin.cab-dispatches.complete');
    Route::get('/cab-bookings/{bookingId}/settlement-preview', [\App\Http\Controllers\Web\Admin\AdminCabSettlementPreviewController::class, 'show'])->name('admin.cab-bookings.settlement-preview.show');
    Route::post('/cab-bookings/{bookingId}/refund-reviews', [\App\Http\Controllers\Web\Admin\AdminCabRefundReviewController::class, 'store'])->name('admin.cab-bookings.refund-reviews.store');
    Route::post('/cab-reschedule-requests/{id}/resolve', [\App\Http\Controllers\Web\Admin\AdminCabRescheduleController::class, 'resolve'])->name('admin.cab-reschedule-requests.resolve');
    Route::post('/cab-dispatches/{id}/reschedule-requests', [\App\Http\Controllers\Web\Admin\AdminCabRescheduleController::class, 'store'])->name('admin.cab-dispatches.reschedule-requests.store');
    Route::post('/cab-dispatches/{id}/cancel', [\App\Http\Controllers\Web\Admin\AdminCabDispatchController::class, 'cancel'])->name('admin.cab-dispatches.cancel');

    // Pricing, Coupons, Stores & Reports (Super Admin and Branch Admin only)
    Route::middleware('role:super_admin,store_manager,admin')->group(function (): void {
        // Consolidated Customers & Promos Workspace
        Route::get('/growth', [\App\Http\Controllers\Web\Admin\AdminGrowthWorkspaceController::class, 'index'])->name('admin.growth.index');

        // Dynamic Pricing Rules
        Route::get('/pricing', fn (\Illuminate\Http\Request $request) => redirect()->route('admin.bikes.index', array_filter([
            'tab' => 'tariffs',
            'rule_type' => $request->query('rule_type'),
        ]), 301))->name('admin.pricing.index');
        Route::post('/pricing', [\App\Http\Controllers\Web\Admin\AdminPricingRuleWebController::class, 'store'])->name('admin.pricing.store');
        Route::post('/pricing/simulate-quote', [\App\Http\Controllers\Web\Admin\AdminPricingRuleWebController::class, 'simulateQuote'])->name('admin.pricing.simulate-quote');
        Route::match(['post', 'put'], '/pricing/{id}', [\App\Http\Controllers\Web\Admin\AdminPricingRuleWebController::class, 'update'])->name('admin.pricing.update');
        Route::post('/pricing/{id}/toggle', [\App\Http\Controllers\Web\Admin\AdminPricingRuleWebController::class, 'toggle'])->name('admin.pricing.toggle');
        Route::delete('/pricing/{id}', [\App\Http\Controllers\Web\Admin\AdminPricingRuleWebController::class, 'destroy'])->name('admin.pricing.destroy');

        // Discount Coupons
        Route::get('/coupons', fn (\Illuminate\Http\Request $request) => redirect()->route('admin.growth.index', array_filter([
            'tab' => 'coupons',
            'code' => $request->query('code'),
        ]), 301))->name('admin.coupons.index');
        Route::post('/coupons', [\App\Http\Controllers\Web\Admin\AdminCouponWebController::class, 'store'])->name('admin.coupons.store');
        Route::match(['post', 'put'], '/coupons/{id}', [\App\Http\Controllers\Web\Admin\AdminCouponWebController::class, 'update'])->name('admin.coupons.update');
        Route::post('/coupons/{id}/toggle', [\App\Http\Controllers\Web\Admin\AdminCouponWebController::class, 'toggle'])->name('admin.coupons.toggle');
        Route::delete('/coupons/{id}', [\App\Http\Controllers\Web\Admin\AdminCouponWebController::class, 'destroy'])->name('admin.coupons.destroy');

        // Stores & Hubs
        Route::get('/stores', fn () => redirect()->route('admin.settings.index', ['tab' => 'branches'], 301))->name('admin.stores.index');
        Route::get('/stores/create', function () {
            \Illuminate\Support\Facades\Gate::authorize('create', \App\Models\Store::class);

            return redirect()->route('admin.settings.index', ['tab' => 'branches', 'action' => 'create'], 301);
        })->name('admin.stores.create');
        Route::post('/stores', [\App\Http\Controllers\Web\Admin\AdminStoreWebController::class, 'store'])->name('admin.stores.store');
        Route::get('/stores/{id}/edit', [\App\Http\Controllers\Web\Admin\AdminStoreWebController::class, 'edit'])->name('admin.stores.edit');
        Route::match(['post', 'put'], '/stores/{id}', [\App\Http\Controllers\Web\Admin\AdminStoreWebController::class, 'update'])->name('admin.stores.update');
        Route::post('/stores/{id}/services', [\App\Http\Controllers\Web\Admin\AdminStoreWebController::class, 'updateServices'])->name('admin.stores.services');
        Route::match(['post', 'patch'], '/stores/{id}/toggle', [\App\Http\Controllers\Web\Admin\AdminStoreWebController::class, 'toggle'])->name('admin.stores.toggle');
        Route::delete('/stores/{id}', [\App\Http\Controllers\Web\Admin\AdminStoreWebController::class, 'destroy'])->name('admin.stores.destroy')->middleware('role:super_admin');

        // Pickup/return points belong to a branch, not an additional store.
        Route::get('/pickup-points', fn () => redirect()->route('admin.settings.index', ['tab' => 'pickup-points'], 301))->name('admin.pickup-points.index');
        Route::post('/pickup-points', [\App\Http\Controllers\Web\Admin\AdminPickupPointWebController::class, 'store'])->name('admin.pickup-points.store');
        Route::post('/pickup-points/{id}', [\App\Http\Controllers\Web\Admin\AdminPickupPointWebController::class, 'update'])->name('admin.pickup-points.update');
        Route::post('/pickup-points/{id}/toggle', [\App\Http\Controllers\Web\Admin\AdminPickupPointWebController::class, 'toggle'])->name('admin.pickup-points.toggle');
        Route::delete('/pickup-points/{id}', [\App\Http\Controllers\Web\Admin\AdminPickupPointWebController::class, 'destroy'])->name('admin.pickup-points.destroy');

        // Reports & Analytics Dashboards
        Route::get('/reports', [\App\Http\Controllers\Web\Admin\AdminReportWebController::class, 'index'])->name('admin.reports.index');
        Route::get('/reports/gst-csv', [\App\Http\Controllers\Web\Admin\AdminReportWebController::class, 'exportGstCsv'])->name('admin.reports.gst-csv');
        Route::get('/compliance-audit', fn () => redirect()->route('admin.logs.index', ['action' => 'handover.compliance_override']))->name('admin.compliance-audit.index');
    });

    // Staff Management, Settings & System Logs (Super Admin and Branch Admin)
    Route::middleware('role:super_admin,store_manager,admin')->group(function (): void {
        Route::get('/settings', [\App\Http\Controllers\Web\Admin\AdminSettingsWebController::class, 'index'])->name('admin.settings.index');
        Route::get('/staff', fn (\Illuminate\Http\Request $request) => redirect()->route('admin.settings.index', array_filter([
            'tab' => 'staff',
            'role' => $request->query('role'),
            'search' => $request->query('search'),
            'store_id' => $request->query('store_id'),
        ]), 301))->name('admin.staff.index');
        Route::post('/staff', [\App\Http\Controllers\Web\Admin\AdminStaffWebController::class, 'store'])->name('admin.staff.store');
        Route::match(['post', 'put'], '/staff/{id}', [\App\Http\Controllers\Web\Admin\AdminStaffWebController::class, 'update'])->name('admin.staff.update');
        Route::post('/staff/{id}/toggle-status', [\App\Http\Controllers\Web\Admin\AdminStaffWebController::class, 'toggleStatus'])->name('admin.staff.toggle-status');
        Route::post('/staff/{id}/assign-stores', [\App\Http\Controllers\Web\Admin\AdminStaffWebController::class, 'assignStores'])->name('admin.staff.assign-stores');
        Route::delete('/staff/{id}', [\App\Http\Controllers\Web\Admin\AdminStaffWebController::class, 'destroy'])->name('admin.staff.destroy');

        // System Logs & Alerts Viewer
        Route::get('/logs', [\App\Http\Controllers\Web\Admin\AdminLogWebController::class, 'index'])->name('admin.logs.index');
        Route::post('/logs/notifications/{id}/resend', [\App\Http\Controllers\Web\Admin\AdminLogWebController::class, 'resendNotification'])->name('admin.logs.notifications.resend');
    });

    // Global Platform Settings & Superadmin System Suite (Super Admin only)
    Route::middleware('role:super_admin')->group(function (): void {
        Route::post('/settings', [\App\Http\Controllers\Web\Admin\AdminSettingsWebController::class, 'update'])->name('admin.settings.update');
        Route::post('/settings/maintenance', [\App\Http\Controllers\Web\Admin\AdminSettingsWebController::class, 'maintenanceAction'])->name('admin.settings.maintenance');
        Route::post('/settings/test-whatsapp', [\App\Http\Controllers\Web\Admin\AdminSettingsWebController::class, 'testWhatsApp'])->name('admin.settings.test-whatsapp');

        Route::get('/system', [\App\Http\Controllers\Admin\SystemHealthController::class, 'index'])->name('admin.system.index');
        Route::post('/system/probes', [\App\Http\Controllers\Admin\SystemHealthController::class, 'runProbes'])->name('admin.system.probes');
        Route::post('/system/heal/heartbeat', [\App\Http\Controllers\Admin\SystemHealthController::class, 'healHeartbeat'])->name('admin.system.heal.heartbeat');
        Route::post('/system/heal/catalog', [\App\Http\Controllers\Admin\SystemHealthController::class, 'healCatalog'])->name('admin.system.heal.catalog');
        Route::post('/system/heal/vapid', [\App\Http\Controllers\Admin\SystemHealthController::class, 'healVapid'])->name('admin.system.heal.vapid');
        Route::post('/system/benchmark', [\App\Http\Controllers\Admin\SystemHealthController::class, 'benchmarkSpeed'])->name('admin.system.benchmark');
        Route::delete('/system/vitals/prune', [\App\Http\Controllers\Admin\SystemHealthController::class, 'pruneVitals'])->name('admin.system.vitals.prune');
        Route::get('/system/logs/download', [\App\Http\Controllers\Admin\SystemHealthController::class, 'downloadLog'])->name('admin.system.logs.download');
        Route::post('/system/logs/clear', [\App\Http\Controllers\Admin\SystemHealthController::class, 'clearLog'])->name('admin.system.logs.clear');
        Route::post('/system/maintenance', [\App\Http\Controllers\Admin\SystemHealthController::class, 'maintenanceAction'])->name('admin.system.maintenance');
        Route::post('/system/branches/{store}/toggle-booking', [\App\Http\Controllers\Admin\SystemHealthController::class, 'toggleBranchBooking'])->name('admin.system.branches.toggle-booking');
        Route::post('/system/backups', [\App\Http\Controllers\Admin\SystemHealthController::class, 'createBackup'])->name('admin.system.backups.create');
        Route::get('/system/backups/download', [\App\Http\Controllers\Admin\SystemHealthController::class, 'downloadBackup'])->name('admin.system.backups.download');
        Route::post('/system/integrations/{log}/reverify-phonepe', [\App\Http\Controllers\Admin\SystemHealthController::class, 'reverifyPhonePe'])->name('admin.system.integrations.reverify-phonepe');
        Route::post('/system/integrations/{log}/retry-whatsapp', [\App\Http\Controllers\Admin\SystemHealthController::class, 'retryWhatsApp'])->name('admin.system.integrations.retry-whatsapp');
        Route::post('/system/sessions/{sessionId}/revoke', [\App\Http\Controllers\Admin\SystemHealthController::class, 'revokeSession'])->name('admin.system.sessions.revoke');
        Route::post('/system/security/{log}/clear-lockout', [\App\Http\Controllers\Admin\SystemHealthController::class, 'clearLockout'])->name('admin.system.security.clear-lockout');
        Route::post('/system/logs/resolve', [\App\Http\Controllers\Admin\SystemHealthController::class, 'resolveLogSignature'])->name('admin.system.logs.resolve');
    });

    // Staff/Admin Self-Service Quick-Unlock (4-Digit MPIN & WebAuthn Biometrics)
    Route::middleware('role:super_admin,store_manager,admin,staff')->group(function (): void {
        Route::post('/quick-auth/mpin', [\App\Http\Controllers\Web\Admin\AdminQuickAuthController::class, 'setMpin'])->name('admin.quick-auth.mpin.set');
        Route::post('/quick-auth/webauthn/register-options', [\App\Http\Controllers\Web\Admin\AdminQuickAuthController::class, 'webauthnRegisterOptions'])->name('admin.quick-auth.webauthn.register-options');
        Route::post('/quick-auth/webauthn/register', [\App\Http\Controllers\Web\Admin\AdminQuickAuthController::class, 'webauthnRegister'])->name('admin.quick-auth.webauthn.register');
        Route::delete('/quick-auth/webauthn/{credential}', [\App\Http\Controllers\Web\Admin\AdminQuickAuthController::class, 'deleteWebauthnCredential'])->name('admin.quick-auth.webauthn.delete');

        Route::post('/push/subscribe', [\App\Http\Controllers\Web\Admin\AdminPushSubscriptionController::class, 'subscribe'])->name('admin.push.subscribe');
        Route::delete('/push/unsubscribe', [\App\Http\Controllers\Web\Admin\AdminPushSubscriptionController::class, 'unsubscribe'])->name('admin.push.unsubscribe');
        Route::post('/push/test', [\App\Http\Controllers\Web\Admin\AdminPushSubscriptionController::class, 'test'])->name('admin.push.test');
    });

    // Consolidated Stays & Experiences Hub
    Route::get('/services-hub', [\App\Http\Controllers\Web\Admin\AdminServicesHubController::class, 'index'])
        ->middleware('role:super_admin,store_manager,admin,staff')->name('admin.services-hub.index');

    // Six non-bike service enquiries are not confirmed or payable bookings.
    Route::get('/service-enquiries', fn () => redirect()->route('admin.services-hub.index', ['tab' => 'bookings'], 301))
        ->middleware('role:super_admin,store_manager,admin,staff')->name('admin.service-enquiries.index');

    Route::post('/service-enquiries/{id}/proposal', [\App\Http\Controllers\Web\Admin\AdminServiceEnquiryWebController::class, 'createProposal'])
        ->middleware('role:super_admin,store_manager,admin')->name('admin.service-enquiries.proposal');
    Route::post('/service-enquiries/{id}/status', [\App\Http\Controllers\Web\Admin\AdminServiceEnquiryWebController::class, 'updateStatus'])
        ->middleware('role:super_admin,store_manager,admin,staff')->name('admin.service-enquiries.status');

    // Customer KYC verification and rejection
    Route::post('/kyc-documents/{id}/verify', [\App\Http\Controllers\Web\Admin\AdminBookingWebController::class, 'verifyKyc'])->name('admin.kyc-documents.verify');
    Route::post('/kyc-documents/{id}/reject', [\App\Http\Controllers\Web\Admin\AdminBookingWebController::class, 'rejectKyc'])->name('admin.kyc-documents.reject');

    // Unified Bookings Calendar & Management
    Route::get('/bookings', [\App\Http\Controllers\Web\Admin\AdminBookingWebController::class, 'index'])->name('admin.bookings.index');
    Route::get('/bookings/{id}/edit', [\App\Http\Controllers\Web\Admin\AdminBookingWebController::class, 'edit'])->name('admin.bookings.edit');
    Route::match(['post', 'put'], '/bookings/{id}', [\App\Http\Controllers\Web\Admin\AdminBookingWebController::class, 'update'])->name('admin.bookings.update');
    Route::get('/bookings/{id}/refund', [\App\Http\Controllers\Web\Admin\AdminBookingWebController::class, 'refundScreen'])->name('admin.bookings.refund');
    Route::post('/bookings/{id}/refund', [\App\Http\Controllers\Web\Admin\AdminBookingWebController::class, 'processRefund'])->name('admin.bookings.process-refund');
    Route::get('/bookings/{id}/voucher', [\App\Http\Controllers\Web\Admin\AdminBookingWebController::class, 'downloadVoucher'])->name('admin.bookings.voucher');
    Route::post('/bookings/{id}/handover', [\App\Http\Controllers\Web\Admin\AdminBookingWebController::class, 'handover'])->name('admin.bookings.handover');
    Route::post('/bookings/{id}/return', [\App\Http\Controllers\Web\Admin\AdminBookingWebController::class, 'processReturn'])->name('admin.bookings.return');


    // Service Categories CRUD (read for staff/admins; mutations restricted to Super Admin)
    Route::prefix('services/categories')->group(function (): void {
        Route::get('/', [\App\Http\Controllers\Web\Admin\AdminServiceCategoryWebController::class, 'index'])->name('admin.services.categories.index');
        Route::middleware('role:super_admin')->group(function (): void {
            Route::post('/', [\App\Http\Controllers\Web\Admin\AdminServiceCategoryWebController::class, 'store'])->name('admin.services.categories.store');
            Route::match(['post', 'put'], '/{id}', [\App\Http\Controllers\Web\Admin\AdminServiceCategoryWebController::class, 'update'])->name('admin.services.categories.update');
            Route::delete('/{id}', [\App\Http\Controllers\Web\Admin\AdminServiceCategoryWebController::class, 'destroy'])->name('admin.services.categories.destroy');
        });
    });
    Route::get('/services/{serviceType}/categories', function (string $serviceType) {
        return redirect()->route('admin.services.categories.index', ['service_type' => $serviceType]);
    })->middleware(['service.access'])->name('admin.services.type.categories.index');

    // Multi-Service Items & Bookings (Online & Offline)
    Route::prefix('services/{serviceType}')->middleware(['service.access'])->group(function (): void {
        Route::get('/items', function (string $serviceType) {
            if ($serviceType === 'two_wheelers') {
                return redirect()->route('admin.bikes.index', [], 301);
            }
            if ($serviceType === 'taxi') {
                return redirect()->route('admin.cabs.index', ['tab' => 'fleet'], 301);
            }

            return redirect()->route('admin.services-hub.index', ['service' => $serviceType, 'tab' => 'packages'], 301);
        })->name('admin.services.items.index');
        Route::get('/items/create', function (string $serviceType) {
            if ($serviceType === 'two_wheelers') {
                return redirect()->route('admin.bikes.index', ['action' => 'create'], 301);
            }
            if ($serviceType === 'taxi') {
                return redirect()->route('admin.cabs.index', ['tab' => 'fleet', 'action' => 'create'], 301);
            }

            return redirect()->route('admin.services-hub.index', ['service' => $serviceType, 'tab' => 'packages', 'action' => 'create'], 301);
        })->name('admin.services.items.create');
        Route::post('/items', [\App\Http\Controllers\Web\Admin\AdminServiceWebController::class, 'storeItem'])->name('admin.services.items.store');
        Route::get('/items/{id}/edit', [\App\Http\Controllers\Web\Admin\AdminServiceWebController::class, 'editItem'])->name('admin.services.items.edit');
        Route::match(['post', 'put'], '/items/{id}', [\App\Http\Controllers\Web\Admin\AdminServiceWebController::class, 'updateItem'])->name('admin.services.items.update');
        Route::delete('/items/{id}', [\App\Http\Controllers\Web\Admin\AdminServiceWebController::class, 'destroyItem'])->name('admin.services.items.destroy');
        Route::get('/items/{itemId}/documents/{documentId}', [\App\Http\Controllers\Web\Admin\AdminServiceWebController::class, 'downloadDocument'])->name('admin.services.items.documents.download');
        Route::delete('/items/{itemId}/documents/{documentId}', [\App\Http\Controllers\Web\Admin\AdminServiceWebController::class, 'destroyDocument'])->name('admin.services.items.documents.destroy');

        Route::get('/bookings', function (string $serviceType) {
            if ($serviceType === 'two_wheelers') {
                return redirect()->route('admin.bookings.index', [], 301);
            }
            if ($serviceType === 'taxi') {
                return redirect()->route('admin.cabs.index', ['tab' => 'bookings'], 301);
            }

            return redirect()->route('admin.services-hub.index', ['service' => $serviceType, 'tab' => 'bookings'], 301);
        })->name('admin.services.bookings.index');
        Route::get('/bookings/create', function (string $serviceType) {
            if ($serviceType === 'two_wheelers') {
                return redirect()->route('admin.bookings.index', ['action' => 'create'], 301);
            }
            if ($serviceType === 'taxi') {
                return redirect()->route('admin.cabs.index', ['tab' => 'bookings', 'action' => 'create'], 301);
            }

            return redirect()->route('admin.services-hub.index', ['service' => $serviceType, 'tab' => 'bookings', 'action' => 'create'], 301);
        })->name('admin.services.bookings.create');
        Route::post('/bookings', [\App\Http\Controllers\Web\Admin\AdminServiceWebController::class, 'storeBooking'])->name('admin.services.bookings.store');
        Route::get('/bookings/{id}', [\App\Http\Controllers\Web\Admin\AdminServiceWebController::class, 'showBooking'])->name('admin.services.bookings.show');
        Route::post('/bookings/{id}/approve', [\App\Http\Controllers\Web\Admin\AdminServiceApprovalController::class, 'approveForService'])->name('admin.services.bookings.approve');
        Route::post('/bookings/{id}/status', [\App\Http\Controllers\Web\Admin\AdminServiceWebController::class, 'updateBookingStatus'])->name('admin.services.bookings.update-status');
        Route::post('/bookings/{id}/payment', [\App\Http\Controllers\Web\Admin\AdminServiceWebController::class, 'recordPayment'])->name('admin.services.bookings.record-payment');
        Route::get('/bookings/{id}/voucher', [\App\Http\Controllers\Web\Admin\AdminServiceWebController::class, 'downloadVoucher'])->name('admin.services.bookings.voucher');
    });
});

Route::post('/webhooks/phonepe', [\App\Http\Controllers\Api\V1\Webhooks\PhonePeWebhookController::class, 'handle'])
    ->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class]);

Route::get('/webhooks/whatsapp', [\App\Http\Controllers\Api\V1\Webhooks\WhatsAppWebhookController::class, 'verify']);

Route::post('/webhooks/whatsapp', [\App\Http\Controllers\Api\V1\Webhooks\WhatsAppWebhookController::class, 'handle'])
    ->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class]);
