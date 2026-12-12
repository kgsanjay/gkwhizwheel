<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
        <meta name="csrf-token" content="{{ csrf_token() }}">

        <title inertia>{{ config('app.name', 'GK WhizWheel') }}</title>

        <!-- Async Google Fonts (Outfit Display + Plus Jakarta Sans UI/Body) & LCP Hero/Logo Preload -->
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
        <noscript><link href="https://fonts.googleapis.com/css2?family=Outfit:wght@700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet"></noscript>
        <link rel="preload" as="image" href="/images/logo.webp" fetchpriority="high">
        @if (request()->is('/'))
        <link rel="preload" as="image" href="/images/services/two_wheelers.webp" fetchpriority="high">
        @endif

        <!-- Favicon & App Icons -->
        <link rel="icon" type="image/x-icon" href="/favicon.ico?v=2">
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=2">
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png?v=2">
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2">
        <meta name="msapplication-TileColor" content="#2563eb">
        <meta name="msapplication-config" content="/images/favicon/browserconfig.xml">

        <!-- PWA & Mobile App Support (OPS Manifest strictly on Admin/Staff routes or sessions) -->
        @php
            $opsAdminUser = auth('admin')->user();
            $opsWebUser = auth('web')->user();
            $isOpsAuthenticated = ($opsAdminUser && method_exists($opsAdminUser, 'isStaffOrAdmin') && $opsAdminUser->isStaffOrAdmin())
                || ($opsWebUser && method_exists($opsWebUser, 'isStaffOrAdmin') && $opsWebUser->isStaffOrAdmin());
            $shouldLoadOpsManifest = request()->is('admin', 'admin/*', 'staff', 'staff/*') || $isOpsAuthenticated;
        @endphp
        @if ($shouldLoadOpsManifest)
            <link rel="manifest" href="/manifest.webmanifest?v=3">
            <meta name="mobile-web-app-capable" content="yes">
            <meta name="apple-mobile-web-app-capable" content="yes">
            <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
            <meta name="apple-mobile-web-app-title" content="WhizWheel OPS">
        @endif
        <meta name="theme-color" content="#0F172A">
        <meta name="theme-color" media="(prefers-color-scheme: light)" content="#0F172A">
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0B0F19">

        <!-- Pre-paint Theme Sync (CSP Nonced) -->
        <script nonce="{{ app()->bound('csp-nonce') ? app('csp-nonce') : '' }}">
            (function () {
                try {
                    var saved = localStorage.getItem('whizwheel_color_mode');
                    var mode = (saved === 'light' || saved === 'dark') ? saved : 'dark';
                    var root = document.documentElement;
                    root.classList.toggle('dark', mode === 'dark');
                    root.dataset.theme = mode;
                    root.style.colorScheme = mode;
                } catch (e) {}
            })();
        </script>

        <!-- Scripts and Styles -->
        @php
            $gaMeasurementId = env('VITE_GA_MEASUREMENT_ID');
            $googleAdsId = env('VITE_GOOGLE_ADS_ID');
            $primaryGtagId = $gaMeasurementId ?: $googleAdsId;
            $cspNonce = app()->bound('csp-nonce') ? app('csp-nonce') : '';
            $localBusinessGraph = [
                '@context' => 'https://schema.org',
                '@graph' => array_values(array_filter([
                    [
                        '@type' => ['AutoRental', 'LodgingBusiness'],
                        '@id' => 'https://whizwheels.in/#honnavar-hub',
                        'name' => 'G K Whizwheels Rental Bike — Honnavar Hub',
                        'url' => 'https://whizwheels.in/honnavar/services/bikes',
                        'telephone' => '+91-8660989586',
                        'priceRange' => '₹₹',
                        'address' => [
                            '@type' => 'PostalAddress',
                            'streetAddress' => 'Sharavathi Circle',
                            'addressLocality' => 'Honnavar',
                            'addressRegion' => 'Karnataka',
                            'postalCode' => '581334',
                            'addressCountry' => 'IN',
                        ],
                    ],
                    [
                        '@type' => ['AutoRental', 'LodgingBusiness'],
                        '@id' => 'https://whizwheels.in/#murudeshwar-hub',
                        'name' => 'G K Whizwheels Rental Bike — Murudeshwar Hub',
                        'url' => 'https://whizwheels.in/murudeshwar/services/bikes',
                        'telephone' => '+91-7892094155',
                        'priceRange' => '₹₹',
                        'address' => [
                            '@type' => 'PostalAddress',
                            'streetAddress' => 'G K Whizwheels Rental Bike Store, Murudeshwar',
                            'addressLocality' => 'Murudeshwar',
                            'addressRegion' => 'Karnataka',
                            'postalCode' => '581350',
                            'addressCountry' => 'IN',
                        ],
                    ],
                    request()->is('/', 'honnavar', 'murudeshwar') ? [
                        '@type' => 'FAQPage',
                        'mainEntity' => [
                            [
                                '@type' => 'Question',
                                'name' => 'Is there any security deposit for renting a scooter or bike at G K Whizwheels Rental Bike?',
                                'acceptedAnswer' => [
                                    '@type' => 'Answer',
                                    'text' => 'No. G K Whizwheels Rental Bike offers ₹0 security deposit with 1 complimentary ISI helmet included. You lock your ride online with a ₹100 advance.',
                                ],
                            ],
                            [
                                '@type' => 'Question',
                                'name' => 'What documents are required at pickup in Honnavar or Murudeshwar?',
                                'acceptedAnswer' => [
                                    '@type' => 'Answer',
                                    'text' => 'Riders must present an original valid Driving Licence (MCWG/MCWOG or IDP) and a valid Government Photo ID along with their QR Ground Pass.',
                                ],
                            ],
                            [
                                '@type' => 'Question',
                                'name' => 'Are listed prices inclusive of GST?',
                                'acceptedAnswer' => [
                                    '@type' => 'Answer',
                                    'text' => 'Yes. All displayed vehicle and service tariffs are inclusive of GST (SAC 997311) with zero hidden surcharges.',
                                ],
                            ],
                        ],
                    ] : null,
                ])),
            ];
        @endphp

        @if ($primaryGtagId)
            <script async src="https://www.googletagmanager.com/gtag/js?id={{ $primaryGtagId }}" nonce="{{ $cspNonce }}"></script>
            <script nonce="{{ $cspNonce }}">
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                @if ($gaMeasurementId)
                    gtag('config', @json($gaMeasurementId));
                @endif
                @if ($googleAdsId)
                    gtag('config', @json($googleAdsId));
                @endif
            </script>
        @endif

        <script type="application/ld+json" nonce="{{ $cspNonce }}">{!! json_encode($localBusinessGraph, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) !!}</script>

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.jsx'])
        @inertiaHead
    </head>
    <body class="font-sans antialiased" style="margin: 0; padding: 0;">
        @inertia
    </body>
</html>
