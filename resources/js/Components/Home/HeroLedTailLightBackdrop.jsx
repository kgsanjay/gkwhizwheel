import React from 'react';

/**
 * Lightweight GPU-composited curved coastal highway LED tail-light backdrop.
 * Uses strictly transform + opacity keyframes so it incurs zero layout/paint cost.
 */
export default function HeroLedTailLightBackdrop({ isDark = false, compact = false }) {
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden select-none z-0"
        >
            <svg
                viewBox="0 0 1440 420"
                preserveAspectRatio="none"
                className={`w-full h-full ${compact ? 'opacity-55' : isDark ? 'opacity-75' : 'opacity-65'}`}
            >
                <defs>
                    <linearGradient id="ww-led-red-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#EF4444" stopOpacity="0" />
                        <stop offset="35%" stopColor="#EF4444" stopOpacity="0.85" />
                        <stop offset="65%" stopColor="#DC2626" stopOpacity="0.95" />
                        <stop offset="100%" stopColor="#DC2626" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="ww-led-amber-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#F59E0B" stopOpacity="0" />
                        <stop offset="45%" stopColor="#F59E0B" stopOpacity="0.5" />
                        <stop offset="75%" stopColor="#F59E0B" stopOpacity="0.65" />
                        <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
                    </linearGradient>
                    <radialGradient id="ww-led-red-glow" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#EF4444" stopOpacity={isDark ? '0.24' : '0.14'} />
                        <stop offset="60%" stopColor="#DC2626" stopOpacity={isDark ? '0.08' : '0.04'} />
                        <stop offset="100%" stopColor="#DC2626" stopOpacity="0" />
                    </radialGradient>
                </defs>

                {/* Static subtle coastal highway curve */}
                <path
                    d="M -60 310 Q 380 150 760 245 T 1500 135"
                    fill="none"
                    stroke={isDark ? 'rgba(239, 68, 68, 0.14)' : 'rgba(220, 38, 38, 0.08)'}
                    strokeWidth="2"
                />

                {/* Sweeping Crimson-Red LED Tail-Light Streak (8s GPU transform + opacity loop) */}
                <g className="ww-led-trail-red">
                    <ellipse cx="420" cy="220" rx="220" ry="38" fill="url(#ww-led-red-glow)" />
                    <path
                        d="M 180 250 Q 420 175 660 225"
                        fill="none"
                        stroke="url(#ww-led-red-grad)"
                        strokeWidth={compact ? '2.5' : '3.2'}
                        strokeLinecap="round"
                    />
                </g>

                {/* Parallel Soft Amber Indicator Accent */}
                <g className="ww-led-trail-amber">
                    <path
                        d="M 120 278 Q 370 202 610 252"
                        fill="none"
                        stroke="url(#ww-led-amber-grad)"
                        strokeWidth={compact ? '1.5' : '2'}
                        strokeLinecap="round"
                    />
                </g>
            </svg>
        </div>
    );
}
