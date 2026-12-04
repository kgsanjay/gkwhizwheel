<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="csrf-token" content="{{ csrf_token() }}">

        <title inertia>{{ config('app.name', 'GK WhizWheel') }}</title>

        <!-- Google Fonts Preconnect -->
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>

        <!-- Preload Primary Web Font (Inter Variable Latin woff2) -->
        <link rel="preload" href="https://fonts.gstatic.com/s/inter/v20/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7W0Q5nw.woff2" as="font" type="font/woff2" crossorigin>

        <!-- Google Fonts: Inter & Roboto (Optimized: removed unused weight 300) -->
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Roboto:wght@400;500;700&display=swap" rel="stylesheet">

        <!-- Favicon & App Icons -->
        <link rel="icon" type="image/x-icon" href="/favicon.ico">
        <link rel="icon" type="image/png" sizes="32x32" href="/images/favicon/favicon-32x32.png">
        <link rel="icon" type="image/png" sizes="16x16" href="/images/favicon/favicon-16x16.png">
        <link rel="apple-touch-icon" sizes="180x180" href="/images/favicon/apple-touch-icon.png">
        <link rel="manifest" href="/images/favicon/site.webmanifest">
        <meta name="msapplication-TileColor" content="#0B0F19">
        <meta name="msapplication-config" content="/images/favicon/browserconfig.xml">

        <!-- PWA & Mobile App Support -->
        <link rel="manifest" href="/manifest.json">
        <meta name="theme-color" content="#0B0F19">
        <meta name="mobile-web-app-capable" content="yes">
        <meta name="apple-mobile-web-app-capable" content="yes">
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
        <meta name="apple-mobile-web-app-title" content="WhizWheel Ops">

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
        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.jsx'])
        @inertiaHead
    </head>
    <body class="font-sans antialiased" style="margin: 0; padding: 0;">
        @inertia
    </body>
</html>
