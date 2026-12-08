import './bootstrap';
import '../css/app.css';

import { createInertiaApp, router } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { ColorModeProvider } from './theme/ColorModeContext';
import queryClient from './api/queryClient';

const appName = import.meta.env.VITE_APP_NAME || 'GK WhizWheel';

createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    defaults: {
        visitOptions: () => ({
            viewTransition: typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        }),
        prefetch: {
            cacheFor: '30s',
        },
    },
    resolve: (name) =>
        resolvePageComponent(
            `./Pages/${name}.jsx`,
            import.meta.glob('./Pages/**/*.jsx')
        ),
    setup({ el, App, props }) {
        const root = createRoot(el);

        root.render(
            <QueryClientProvider client={queryClient}>
                <ColorModeProvider>
                    <App {...props} />
                </ColorModeProvider>
            </QueryClientProvider>
        );
    },
    progress: {
        delay: 250,
        color: '#F59E0B',
        includeCSS: true,
        showSpinner: false,
    },
});

if (typeof window !== 'undefined') {
    window.__wwDeferredInstallPrompt = null;
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        window.__wwDeferredInstallPrompt = e;
        window.dispatchEvent(new CustomEvent('ww-pwa-prompt-ready'));
    });
    window.addEventListener('appinstalled', () => {
        window.__wwDeferredInstallPrompt = null;
        window.dispatchEvent(new CustomEvent('ww-pwa-installed'));
    });

    // Capture Google Ads & UTM attribution into sessionStorage for checkout persistence
    try {
        const params = new URLSearchParams(window.location.search);
        const utm = {};
        ['utm_source', 'utm_medium', 'utm_campaign', 'gclid'].forEach((k) => {
            const v = params.get(k);
            if (v) utm[k] = v.slice(0, 150);
        });
        if (Object.keys(utm).length > 0) {
            window.sessionStorage.setItem('ww_attribution', JSON.stringify(utm));
        }
        window.__getWhizAttribution = () => {
            try {
                return JSON.parse(window.sessionStorage.getItem('ww_attribution') || '{}');
            } catch {
                return {};
            }
        };
        if (window.axios) {
            window.axios.interceptors.request.use((config) => {
                if (config.method === 'post' && typeof config.url === 'string' && config.url.includes('bookings') && config.data && typeof config.data === 'object' && !(config.data instanceof FormData)) {
                    config.data = { ...window.__getWhizAttribution(), ...config.data };
                }
                return config;
            });
        }
    } catch {}

    // Global JS & PWA Crash Collector (rate-limited & deduplicated)
    const reportedErrors = new Set();
    let errorReportCount = 0;
    const reportClientError = (message, stack) => {
        if (!message || errorReportCount >= 5) return;
        const msg = String(message).slice(0, 500);
        if (msg.includes('ResizeObserver loop')) return;
        const key = `${msg}|${window.location.pathname}`;
        if (reportedErrors.has(key)) return;
        reportedErrors.add(key);
        errorReportCount += 1;

        fetch('/api/v1/system/client-errors', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            keepalive: true,
            body: JSON.stringify({
                message: msg,
                stack: stack ? String(stack).slice(0, 5000) : null,
                url: window.location.href.slice(0, 500),
            }),
        }).catch(() => {});
    };

    window.addEventListener('error', (event) => {
        reportClientError(event.message || 'Uncaught window error', event.error?.stack || `${event.filename || ''}:${event.lineno || ''}`);
    });
    window.addEventListener('unhandledrejection', (event) => {
        const reason = event.reason;
        const msg = reason?.message || (typeof reason === 'string' ? reason : 'Unhandled promise rejection');
        reportClientError(msg, reason?.stack || null);
    });

    // Global Real-User Web Vitals Beacon (Customer, Admin & Staff + Inertia SPA transitions)
    if ('PerformanceObserver' in window) {
        const normalizeVitalsPath = (rawPath) => {
            let p = String(rawPath || '/').split('?')[0].replace(/\/+$/, '') || '/';
            if (p.startsWith('/staff/scan/')) return '/staff/scan';
            return p.slice(0, 255);
        };
        const getDeviceType = () => (window.innerWidth < 768 ? 'mobile' : window.innerWidth < 1024 ? 'tablet' : 'desktop');

        let currentPath = normalizeVitalsPath(window.location.pathname);
        let lcp = null;
        let cls = 0;
        let inp = null;
        let ttfb = null;
        let sent = false;
        let navStartedAt = null;

        try {
            const nav = performance.getEntriesByType('navigation')[0];
            if (nav && nav.responseStart > 0) ttfb = Math.round(nav.responseStart);
        } catch {}

        const observe = (type, cb, opts = {}) => {
            try {
                if (PerformanceObserver.supportedEntryTypes?.includes(type)) {
                    const po = new PerformanceObserver((list) => list.getEntries().forEach(cb));
                    po.observe({ type, buffered: true, ...opts });
                }
            } catch {}
        };
        observe('largest-contentful-paint', (e) => { lcp = Math.round(e.startTime); });
        observe('layout-shift', (e) => { if (!e.hadRecentInput) cls = Math.round((cls + e.value) * 10000) / 10000; });
        observe('event', (e) => { if (e.duration && (inp === null || e.duration > inp)) inp = Math.round(e.duration); }, { durationThreshold: 40 });

        const flushVitals = () => {
            if (sent || (lcp === null && ttfb === null)) return;
            sent = true;
            const payload = JSON.stringify({
                path: currentPath,
                device_type: getDeviceType(),
                viewport: `${window.innerWidth}x${window.innerHeight}`,
                effective_type: navigator.connection?.effectiveType || null,
                lcp_ms: lcp,
                inp_ms: inp,
                cls,
                ttfb_ms: ttfb,
            });
            try {
                if (navigator.sendBeacon) {
                    navigator.sendBeacon('/api/v1/vitals', new Blob([payload], { type: 'application/json' }));
                } else {
                    fetch('/api/v1/vitals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: payload, keepalive: true }).catch(() => {});
                }
            } catch {}
        };

        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') flushVitals();
        });
        window.addEventListener('pagehide', flushVitals);
        router.on('start', () => { navStartedAt = performance.now(); });
        router.on('navigate', (event) => {
            flushVitals();
            currentPath = normalizeVitalsPath(event.detail?.page?.url || window.location.pathname);
            lcp = null;
            cls = 0;
            inp = null;
            ttfb = navStartedAt !== null ? Math.round(performance.now() - navStartedAt) : null;
            sent = false;
            navStartedAt = null;
        });
    }
}

if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {
            // Service worker registration ignored in unsupported environments
        });
    });
}
