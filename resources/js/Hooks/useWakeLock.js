import { useEffect, useRef } from 'react';

/**
 * Acquire and maintain a Screen Wake Lock while `active` is true,
 * automatically re-acquiring when returning to the foreground and releasing on cleanup.
 */
export function useWakeLock(active = true) {
    const sentinelRef = useRef(null);

    useEffect(() => {
        if (!active || typeof window === 'undefined' || typeof document === 'undefined') {
            return;
        }
        if (!('wakeLock' in navigator) || typeof navigator.wakeLock?.request !== 'function') {
            return;
        }

        let cancelled = false;

        const requestLock = async () => {
            if (cancelled || document.visibilityState !== 'visible') return;
            try {
                if (sentinelRef.current && !sentinelRef.current.released) {
                    return;
                }
                const sentinel = await navigator.wakeLock.request('screen');
                if (cancelled) {
                    sentinel.release().catch(() => {});
                    return;
                }
                sentinelRef.current = sentinel;
            } catch {
                // Ignore NotAllowedError or unsupported wakeLock states
            }
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                requestLock();
            }
        };

        requestLock();
        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            cancelled = true;
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            if (sentinelRef.current) {
                sentinelRef.current.release().catch(() => {});
                sentinelRef.current = null;
            }
        };
    }, [active]);
}
