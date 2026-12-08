import React, { useEffect, useRef, useState } from 'react';
import { router } from '@inertiajs/react';

export function usePullToRefresh({ threshold = 72, disabled = false } = {}) {
    const [pullDistance, setPullDistance] = useState(0);
    const [refreshing, setRefreshing] = useState(false);
    const startYRef = useRef(null);
    const pullingRef = useRef(false);

    useEffect(() => {
        if (disabled || typeof window === 'undefined') return;

        const onTouchStart = (e) => {
            if (window.scrollY <= 2 && e.touches.length === 1 && !refreshing) {
                startYRef.current = e.touches[0].clientY;
                pullingRef.current = true;
            }
        };

        const onTouchMove = (e) => {
            if (!pullingRef.current || startYRef.current === null || refreshing) return;
            const delta = e.touches[0].clientY - startYRef.current;
            if (delta > 0 && window.scrollY <= 2) {
                setPullDistance(Math.min(110, Math.round(delta * 0.55)));
            } else {
                setPullDistance(0);
            }
        };

        const onTouchEnd = () => {
            if (!pullingRef.current) return;
            pullingRef.current = false;
            startYRef.current = null;

            setPullDistance((current) => {
                if (current >= threshold && !refreshing) {
                    setRefreshing(true);
                    router.reload({
                        preserveScroll: true,
                        onFinish: () => {
                            setRefreshing(false);
                            setPullDistance(0);
                        },
                    });
                    return threshold;
                }
                return 0;
            });
        };

        window.addEventListener('touchstart', onTouchStart, { passive: true });
        window.addEventListener('touchmove', onTouchMove, { passive: true });
        window.addEventListener('touchend', onTouchEnd, { passive: true });

        return () => {
            window.removeEventListener('touchstart', onTouchStart);
            window.removeEventListener('touchmove', onTouchMove);
            window.removeEventListener('touchend', onTouchEnd);
        };
    }, [disabled, refreshing, threshold]);

    return { pullDistance, refreshing };
}

export function PullToRefreshPill({ pullDistance, refreshing }) {
    if (!refreshing && pullDistance < 16) return null;

    return (
        <div
            aria-live="polite"
            className="fixed top-3 left-1/2 -translate-x-1/2 z-50 md:hidden pointer-events-none"
        >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/90 text-white text-xs font-bold shadow-lg backdrop-blur-md">
                <span
                    className={`w-3.5 h-3.5 rounded-full border-2 border-amber-400 border-t-transparent ${
                        refreshing ? 'animate-spin' : ''
                    }`}
                />
                <span>{refreshing ? 'Refreshing…' : pullDistance >= 72 ? 'Release to refresh' : 'Pull to refresh'}</span>
            </div>
        </div>
    );
}
