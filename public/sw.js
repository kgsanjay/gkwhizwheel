const STATIC_CACHE = 'whizwheel-static-v3';
const PASS_CACHE = 'whizwheel-passes-v1';
const ALLOWED_CACHES = new Set([STATIC_CACHE, PASS_CACHE]);

const PRECACHE_ASSETS = [
    '/favicon.ico?v=2',
    '/favicon-32x32.png?v=2',
    '/favicon-16x16.png?v=2',
    '/apple-touch-icon.png?v=2',
    '/manifest.webmanifest?v=3',
    '/icons/icon-192x192.png',
    '/icons/icon-512x512.png',
    '/icons/icon-maskable-512x512.png',
];

const NEVER_CACHE_PREFIXES = [
    '/admin',
    '/staff',
    '/api/',
    '/payments',
    '/phonepe',
    '/checkout',
    '/login',
    '/logout',
    '/register',
    '/sanctum',
];

function isNeverCachePath(pathname) {
    return NEVER_CACHE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function isPassOrBookingPath(pathname) {
    return (
        pathname.startsWith('/pass') ||
        pathname.startsWith('/my-bookings') ||
        pathname === '/account' ||
        pathname.startsWith('/account/bookings') ||
        /^\/bookings\/[^/]+\/confirmation/.test(pathname)
    );
}

function isStaticAssetPath(pathname) {
    return (
        pathname.startsWith('/build/') ||
        pathname.startsWith('/images/') ||
        pathname.startsWith('/icons/') ||
        pathname === '/favicon.ico' ||
        pathname === '/favicon-16x16.png' ||
        pathname === '/favicon-32x32.png' ||
        pathname === '/apple-touch-icon.png' ||
        pathname === '/manifest.webmanifest' ||
        /\.(?:js|css|woff2?|ttf|png|jpe?g|webp|svg|ico)$/i.test(pathname)
    );
}

function getPassCacheKey(request) {
    const isInertia = request.headers.get('X-Inertia') === 'true';
    if (!isInertia) {
        return request;
    }
    const url = new URL(request.url);
    url.searchParams.set('__sw_inertia', '1');
    return new Request(url.toString(), { method: 'GET' });
}

async function notifyPassCached(url) {
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clients) {
        client.postMessage({ type: 'WW_PASS_CACHED', url });
    }
}

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches
            .open(STATIC_CACHE)
            .then((cache) => cache.addAll(PRECACHE_ASSETS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((names) =>
                Promise.all(
                    names
                        .filter((name) => !ALLOWED_CACHES.has(name))
                        .map((name) => caches.delete(name))
                )
            )
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const { request } = event;
    if (request.method !== 'GET') {
        return;
    }

    const url = new URL(request.url);
    if (!url.protocol.startsWith('http') || url.origin !== self.location.origin) {
        return;
    }

    // Never intercept Inertia XHR requests or admin, staff, API, auth, PhonePe callback routes
    if (request.headers.get('X-Inertia') === 'true' || isNeverCachePath(url.pathname)) {
        return;
    }

    // QR Ground Pass & Customer Bookings: Network-First with timeout -> PASS_CACHE fallback
    if (isPassOrBookingPath(url.pathname)) {
        const cacheKey = getPassCacheKey(request);

        event.respondWith(
            (async () => {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 4500);

                try {
                    const networkResponse = await fetch(request, { signal: controller.signal });
                    clearTimeout(timeoutId);

                    if (networkResponse && networkResponse.status === 200) {
                        const cache = await caches.open(PASS_CACHE);
                        await cache.put(cacheKey, networkResponse.clone());
                        notifyPassCached(url.pathname).catch(() => {});
                    }

                    return networkResponse;
                } catch {
                    clearTimeout(timeoutId);
                    const cache = await caches.open(PASS_CACHE);
                    const cached = await cache.match(cacheKey);
                    if (cached) {
                        return cached;
                    }
                    return new Response('Offline — Saved pass not found on this device yet.', {
                        status: 503,
                        statusText: 'Service Unavailable',
                        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
                    });
                }
            })()
        );
        return;
    }

    // Static assets (Vite JS/CSS, images, fonts): Cache-First with background update
    if (isStaticAssetPath(url.pathname)) {
        event.respondWith(
            caches.open(STATIC_CACHE).then(async (cache) => {
                const cached = await cache.match(request);
                const networkUpdate = fetch(request)
                    .then((networkResponse) => {
                        if (networkResponse && networkResponse.status === 200) {
                            cache.put(request, networkResponse.clone());
                        }
                        return networkResponse;
                    })
                    .catch(() => null);

                return cached || (await networkUpdate);
            })
        );
    }
});

self.addEventListener('push', (event) => {
    let data = {};
    try {
        data = event.data ? event.data.json() : {};
    } catch {
        data = { title: 'WhizWheel Ops Alert', body: event.data ? event.data.text() : '' };
    }

    const title = data.title || 'WhizWheel Ops Alert';
    const options = {
        body: data.body || 'New operational update.',
        icon: data.icon || '/images/icons/icon-192x192.png',
        badge: data.badge || '/images/icons/icon-192x192.png',
        tag: data.tag || 'whizwheel-ops',
        renotify: true,
        data: {
            url: data.url || '/admin/bookings',
        },
    };

    event.waitUntil(
        Promise.all([
            self.registration.showNotification(title, options),
            typeof navigator !== 'undefined' && typeof navigator.setAppBadge === 'function'
                ? navigator.setAppBadge(Number(data.badge_count || 1)).catch(() => {})
                : Promise.resolve(),
        ])
    );
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const targetUrl = event.notification?.data?.url || '/admin/bookings';

    event.waitUntil(
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
            for (const client of clients) {
                if (client.url.includes('/admin') && 'focus' in client) {
                    client.navigate(targetUrl);
                    return client.focus();
                }
            }
            if (self.clients.openWindow) {
                return self.clients.openWindow(targetUrl);
            }
            return null;
        })
    );
});
