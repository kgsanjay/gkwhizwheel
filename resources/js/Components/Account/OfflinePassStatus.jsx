import React, { useEffect, useState } from 'react';
import CloudDoneOutlinedIcon from '@mui/icons-material/CloudDoneOutlined';
import WifiOffOutlinedIcon from '@mui/icons-material/WifiOffOutlined';

const PASS_CACHE = 'whizwheel-passes-v1';

export default function OfflinePassStatus({ mode = 'badge' }) {
    const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
    const [isCached, setIsCached] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        const checkCache = async () => {
            if (!('caches' in window)) return;
            try {
                const cache = await caches.open(PASS_CACHE);
                const pathname = window.location.pathname;
                const keys = await cache.keys();
                const hit = keys.some((req) => {
                    try {
                        return new URL(req.url).pathname === pathname;
                    } catch {
                        return false;
                    }
                });
                if (hit) setIsCached(true);
            } catch {
                // ignore cache storage restrictions
            }
        };

        checkCache();

        const handleSwMessage = (event) => {
            if (event.data?.type === 'WW_PASS_CACHED' && event.data?.url === window.location.pathname) {
                setIsCached(true);
            }
        };

        navigator.serviceWorker?.addEventListener('message', handleSwMessage);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
            navigator.serviceWorker?.removeEventListener('message', handleSwMessage);
        };
    }, []);

    if (mode === 'banner') {
        if (isOnline) return null;
        return (
            <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-amber-800 dark:text-amber-300">
                <WifiOffOutlinedIcon sx={{ fontSize: 18 }} className="shrink-0 text-amber-600 dark:text-amber-400" />
                <span className="text-xs font-bold leading-snug">
                    Offline Mode — Showing Saved Pass
                </span>
            </div>
        );
    }

    if (!isCached && isOnline) return null;

    return (
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            <CloudDoneOutlinedIcon sx={{ fontSize: 14 }} />
            <span>Available Offline</span>
        </span>
    );
}
