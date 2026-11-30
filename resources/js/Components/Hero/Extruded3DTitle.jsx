import React, { useEffect, useRef, useState } from 'react';

const DEPTH_LAYERS = [1, 2, 3, 4, 5, 6, 7];

export default function Extruded3DTitle({
    children,
    as = 'h1',
    isDark = false,
    className = '',
    style = {},
}) {
    const containerRef = useRef(null);
    const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
    const [reducedMotion, setReducedMotion] = useState(false);

    useEffect(() => {
        if (typeof window !== 'undefined' && window.matchMedia) {
            setReducedMotion(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        }
    }, []);

    const handleMouseMove = (e) => {
        if (reducedMotion || typeof window === 'undefined' || window.innerWidth < 768) return;
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return;
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        setTilt({
            rx: Number((-ny * 7).toFixed(2)),
            ry: Number((nx * 9).toFixed(2)),
        });
    };

    const handleMouseLeave = () => {
        setTilt({ rx: 0, ry: 0 });
    };

    const Tag = as;

    return (
        <div
            ref={containerRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={{ perspective: '1200px' }}
            className="relative"
        >
            <div
                style={{
                    transform: reducedMotion ? 'none' : `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                    transformStyle: 'preserve-3d',
                    transition: 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className="relative"
            >
                {/* Layered translateZ depth shadows */}
                {!reducedMotion && DEPTH_LAYERS.map((layer) => (
                    <span
                        key={layer}
                        aria-hidden="true"
                        className={`select-none pointer-events-none absolute inset-0 ${className}`}
                        style={{
                            ...style,
                            transform: `translate3d(${layer * 0.75}px, ${layer * 0.9}px, -${layer * 2}px)`,
                            color: isDark
                                ? `rgba(15, 23, 42, ${Math.max(0.18, 0.68 - layer * 0.07)})`
                                : `rgba(148, 163, 184, ${Math.max(0.12, 0.44 - layer * 0.045)})`,
                            WebkitTextFillColor: isDark
                                ? `rgba(15, 23, 42, ${Math.max(0.18, 0.68 - layer * 0.07)})`
                                : `rgba(148, 163, 184, ${Math.max(0.12, 0.44 - layer * 0.045)})`,
                            zIndex: 0,
                        }}
                    >
                        {children}
                    </span>
                ))}

                {/* Foreground crisp display headline */}
                <Tag
                    className={`relative z-10 ${className}`}
                    style={{
                        ...style,
                        transform: reducedMotion ? 'none' : 'translateZ(12px)',
                    }}
                >
                    {children}
                </Tag>
            </div>
        </div>
    );
}
