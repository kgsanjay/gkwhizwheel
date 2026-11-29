import React from 'react';
import { Link } from '@inertiajs/react';

const toTitleCase = (value, fallback) => {
    const raw = (value || fallback || '').toString().trim();
    if (!raw) return fallback || '';
    return raw
        .toLowerCase()
        .replace(/\b\w/g, (char) => char.toUpperCase());
};

export default function BikeFleetCardMobile({
    bike,
    detailUrl,
    dailyRateOverride = null,
    isDark = false,
}) {
    const availableCount = Number(bike.available_count ?? bike.available_now ?? 0);
    const isAvailable = availableCount > 0;
    const weekdayRate = Math.round(Number(bike.weekday_rate || bike.indicative_daily_rate || bike.price_base || 0));
    const dailyRate = Math.round(Number(dailyRateOverride ?? weekdayRate));

    const brand = (bike.brand || '').trim();
    const name = (bike.name || '').trim();
    const fullName = brand && !name.toLowerCase().startsWith(brand.toLowerCase())
        ? `${brand} ${name}`
        : name;

    const fuelSpec = toTitleCase(bike.fuel_type, 'Petrol');
    const transmissionSpec = toTitleCase(bike.transmission, 'Automatic');
    const imageSrc = bike.image_url || '/images/bikes/honda-activa.webp';

    return (
        <div
            className={`p-3 rounded-2xl border shadow-xs flex gap-3 items-center ${
                isDark
                    ? 'bg-[#131D2F] border-white/10'
                    : 'bg-white border-slate-200/80'
            }`}
        >
            {/* Left Studio Image + Corner Availability Pill */}
            <Link
                href={detailUrl}
                className={`relative w-28 h-24 rounded-xl shrink-0 flex items-center justify-center p-1.5 overflow-hidden no-underline ${
                    isDark ? 'bg-slate-800/80' : 'bg-slate-50'
                }`}
            >
                <img
                    src={imageSrc}
                    alt={fullName}
                    loading="lazy"
                    onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '/images/bikes/honda-activa.webp';
                    }}
                    className="w-full h-full object-contain"
                />
                <span
                    className={`absolute top-1.5 left-1.5 inline-flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full shadow-xs ${
                        isAvailable
                            ? isDark
                                ? 'bg-emerald-950/90 text-emerald-300'
                                : 'bg-emerald-50/95 text-emerald-700'
                            : isDark
                                ? 'bg-rose-950/90 text-rose-300'
                                : 'bg-rose-50/95 text-rose-700'
                    }`}
                >
                    <span
                        className={`w-1.5 h-1.5 rounded-full ${
                            isAvailable ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}
                    />
                    {isAvailable ? `${availableCount} Avail` : 'Sold Out'}
                </span>
            </Link>

            {/* Right Info & CTA */}
            <div className="flex-1 min-w-0">
                <Link
                    href={detailUrl}
                    className={`block text-sm font-extrabold truncate no-underline ${
                        isDark ? 'text-slate-50' : 'text-slate-900'
                    }`}
                >
                    {fullName}
                </Link>

                <p
                    className={`text-[11px] font-medium truncate mt-0.5 ${
                        isDark ? 'text-slate-400' : 'text-slate-500'
                    }`}
                >
                    {fuelSpec} · {transmissionSpec} · 2 Helmets
                </p>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div>
                        <span
                            className={`text-base font-black leading-none ${
                                isDark ? 'text-slate-50' : 'text-slate-900'
                            }`}
                        >
                            ₹{dailyRate.toLocaleString('en-IN')}/day
                        </span>
                        <span
                            className={`block text-[10px] font-medium mt-0.5 ${
                                isDark ? 'text-slate-400' : 'text-slate-500'
                            }`}
                        >
                            Incl. taxes
                        </span>
                    </div>

                    <Link
                        href={detailUrl}
                        className={`h-9 px-3.5 rounded-lg text-xs font-bold inline-flex items-center justify-center no-underline shrink-0 transition ${
                            isDark
                                ? 'bg-sky-400 text-slate-950'
                                : 'bg-teal-800 text-white'
                        }`}
                    >
                        Book →
                    </Link>
                </div>
            </div>
        </div>
    );
}
