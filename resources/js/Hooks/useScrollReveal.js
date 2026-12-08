import { useEffect, useRef, useState } from 'react';

/**
 * Lightweight IntersectionObserver hook (once: true) for subtle card/section fade-lift.
 * Respects prefers-reduced-motion automatically.
 */
export function useScrollReveal(delayMs = 0) {
    const ref = useRef(null);
    const [isVisible, setIsVisible] = useState(() => {
        if (typeof window === 'undefined') return true;
        return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false;
    });

    useEffect(() => {
        if (isVisible) return;
        const el = ref.current;
        if (!el || typeof IntersectionObserver === 'undefined') {
            setIsVisible(true);
            return;
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.08, rootMargin: '0px 0px -32px 0px' }
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, [isVisible]);

    const revealClass = isVisible
        ? 'opacity-100 translate-y-0 transition-all duration-[350ms] ease-out'
        : 'opacity-0 translate-y-4 transition-all duration-[350ms] ease-out';

    const revealStyle = delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined;

    return { ref, isVisible, revealClass, revealStyle };
}
