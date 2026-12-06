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
    checkoutUrl = null,
    onViewSpecs = null,
    branchLabel = '',
    dailyRateOverride = null,
    tripDays = 1,
    tripTotal = null,
    isDark = false,
    selectedQty = 0,
    onIncrement = null,
    onDecrement = null,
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
            {onViewSpecs ? (
                <button
                    type="button"
                    onClick={() => onViewSpecs(bike)}
                    aria-label={`View specs for ${fullName}`}
                    className={`relative w-28 h-24 rounded-xl shrink-0 flex items-center justify-center p-1.5 overflow-hidden border-0 cursor-pointer ${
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
                        <span className={`w-1.5 h-1.5 rounded-full ${isAvailable ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                        {isAvailable ? (branchLabel ? `${availableCount} at ${branchLabel}` : `${availableCount} Avail`) : 'Sold Out'}
                    </span>
                </button>
            ) : (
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
                        <span className={`w-1.5 h-1.5 rounded-full ${isAvailable ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                        {isAvailable ? (branchLabel ? `${availableCount} at ${branchLabel}` : `${availableCount} Avail`) : 'Sold Out'}
                    </span>
                </Link>
            )}

            {/* Right Info & CTA */}
            <div className="flex-1 min-w-0">
                {onViewSpecs ? (
                    <button
                        type="button"
                        onClick={() => onViewSpecs(bike)}
                        className={`block w-full text-left bg-transparent border-0 p-0 cursor-pointer text-sm font-extrabold truncate ${
                            isDark ? 'text-slate-50' : 'text-slate-900'
                        }`}
                    >
                        {fullName}
                    </button>
                ) : (
                    <Link
                        href={detailUrl}
                        className={`block text-sm font-extrabold truncate no-underline ${
                            isDark ? 'text-slate-50' : 'text-slate-900'
                        }`}
                    >
                        {fullName}
                    </Link>
                )}

                <p
                    className={`text-[11px] font-medium truncate mt-0.5 ${
                        isDark ? 'text-slate-400' : 'text-slate-500'
                    }`}
                >
                    {fuelSpec} · {transmissionSpec} · 1 Free Helmet
                </p>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div>
                        <span
                            className={`text-base font-black leading-none tabular-nums ${
                                isDark ? 'text-slate-50' : 'text-slate-900'
                            }`}
                        >
                            {tripTotal !== null && tripDays >= 1
                                ? `₹${Math.round(Number(tripTotal)).toLocaleString('en-IN')} (${tripDays}d)`
                                : `₹${dailyRate.toLocaleString('en-IN')}/day`}
                        </span>
                        <span
                            className={`block text-[10px] font-medium mt-0.5 ${
                                isDark ? 'text-slate-400' : 'text-slate-500'
                            }`}
                        >
                            {tripTotal !== null && tripDays >= 1
                                ? `₹${dailyRate.toLocaleString('en-IN')}/day · Incl. taxes`
                                : 'Incl. taxes'}
                        </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                        {isAvailable && onIncrement && onDecrement && (
                            selectedQty > 0 ? (
                                <div
                                    className={`h-9 px-1 rounded-lg border flex items-center gap-1 ${
                                        isDark
                                            ? 'bg-slate-800 border-sky-400/50 text-slate-50'
                                            : 'bg-teal-50/80 border-teal-700/30 text-slate-900'
                                    }`}
                                >
                                    <button
                                        type="button"
                                        aria-label={`Remove one ${fullName}`}
                                        onClick={() => onDecrement(bike)}
                                        className={`w-6 h-6 rounded-md font-extrabold text-xs flex items-center justify-center border-0 cursor-pointer ${
                                            isDark ? 'bg-slate-700 text-white' : 'bg-white text-slate-800'
                                        }`}
                                    >
                                        −
                                    </button>
                                    <span className="min-w-[14px] text-center text-xs font-extrabold tabular-nums">
                                        {selectedQty}
                                    </span>
                                    <button
                                        type="button"
                                        aria-label={`Add one ${fullName}`}
                                        disabled={selectedQty >= availableCount}
                                        onClick={() => onIncrement(bike)}
                                        className={`w-6 h-6 rounded-md font-extrabold text-xs flex items-center justify-center border-0 ${
                                            selectedQty >= availableCount
                                                ? 'opacity-40 cursor-not-allowed bg-slate-200 text-slate-500'
                                                : isDark
                                                    ? 'bg-sky-400 text-slate-950 cursor-pointer'
                                                    : 'bg-teal-800 text-white cursor-pointer'
                                        }`}
                                    >
                                        +
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => onIncrement(bike)}
                                    className={`h-9 px-2.5 rounded-lg text-xs font-bold border cursor-pointer ${
                                        isDark
                                            ? 'bg-transparent border-white/15 text-slate-200'
                                            : 'bg-white border-slate-200 text-slate-700'
                                    }`}
                                >
                                    + Add
                                </button>
                            )
                        )}

                        <Link
                            href={checkoutUrl || detailUrl}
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
        </div>
    );
}
