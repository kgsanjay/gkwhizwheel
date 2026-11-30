import React, { Suspense, useEffect, useRef, useState } from 'react';
import useIsMobile from '../../Hooks/useIsMobile';

const LazyHero3DScene = React.lazy(() => import('./Hero3DScene'));

class WebGLErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    render() {
        if (this.state.hasError) {
            return this.props.fallback || null;
        }
        return this.props.children;
    }
}

export default function Hero3DCanvas({ isDark = false, className = '' }) {
    const isMobile = useIsMobile();
    const containerRef = useRef(null);
    const [inView, setInView] = useState(true);
    const [mounted, setMounted] = useState(false);
    const [reducedMotion, setReducedMotion] = useState(false);

    useEffect(() => {
        setMounted(true);
        if (typeof window !== 'undefined' && window.matchMedia) {
            setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        }
    }, []);

    useEffect(() => {
        const el = containerRef.current;
        if (!el || typeof IntersectionObserver === 'undefined') return undefined;

        const observer = new IntersectionObserver(
            ([entry]) => {
                setInView(Boolean(entry?.isIntersecting));
            },
            { threshold: 0.05 }
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const gradientFallback = (
        <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
                background: isDark
                    ? 'radial-gradient(60% 60% at 80% 35%, rgba(56, 189, 248, 0.14) 0%, rgba(245, 158, 11, 0.08) 45%, transparent 75%)'
                    : 'radial-gradient(60% 60% at 80% 35%, rgba(14, 165, 233, 0.12) 0%, rgba(245, 158, 11, 0.08) 45%, transparent 75%)',
            }}
        />
    );

    return (
        <div
            ref={containerRef}
            aria-hidden="true"
            className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`}
        >
            {gradientFallback}
            {mounted && (
                <WebGLErrorBoundary fallback={null}>
                    <Suspense fallback={null}>
                        <LazyHero3DScene
                            isMobile={isMobile}
                            isDark={isDark}
                            inView={inView}
                            reducedMotion={reducedMotion}
                        />
                    </Suspense>
                </WebGLErrorBoundary>
            )}
        </div>
    );
}
