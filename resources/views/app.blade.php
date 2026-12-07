<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="csrf-token" content="{{ csrf_token() }}">

        <title inertia>{{ config('app.name', 'GK WhizWheel') }}</title>

        <!-- Self-Hosted Primary UI Font (Zero External DNS/TLS Handshake) & LCP Hero Preload -->
        <link rel="preload" href="/fonts/inter-var-latin.woff2" as="font" type="font/woff2" crossorigin>
        @if (request()->is('/'))
        <link rel="preload" as="image" href="/images/services/two_wheelers.webp">
        @endif
        <style>
            @font-face {
                font-family: 'Inter';
                font-style: normal;
                font-weight: 400 800;
                font-display: swap;
                src: url('/fonts/inter-var-latin.woff2') format('woff2');
            }
        </style>

        <!-- Favicon & App Icons -->
        <link rel="icon" type="image/x-icon" href="/favicon.ico">
        <link rel="icon" type="image/png" sizes="32x32" href="/images/favicon/favicon-32x32.png">
        <link rel="icon" type="image/png" sizes="16x16" href="/images/favicon/favicon-16x16.png">
        <link rel="apple-touch-icon" sizes="180x180" href="/images/favicon/apple-touch-icon.png">
        <meta name="msapplication-TileColor" content="#2563eb">
        <meta name="msapplication-config" content="/images/favicon/browserconfig.xml">

        <!-- PWA & Mobile App Support -->
        <link rel="manifest" href="/manifest.webmanifest">
        <meta name="theme-color" media="(prefers-color-scheme: light)" content="#2563eb">
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0B0F19">
        <meta name="mobile-web-app-capable" content="yes">
        <meta name="apple-mobile-web-app-capable" content="yes">
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
        <meta name="apple-mobile-web-app-title" content="WhizWheel">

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
