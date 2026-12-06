import React from 'react';
import { Link } from '@inertiajs/react';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';

const toTitleCase = (value, fallback) => {
    const raw = (value || fallback || '').toString().trim();
    if (!raw) return fallback || '';
    return raw
        .toLowerCase()
        .replace(/\b\w/g, (char) => char.toUpperCase());
};

export default function BikeFleetCardDesktop({
    bike,
    detailUrl,
    checkoutUrl = null,
    onViewSpecs = null,
    branchLabel = 'Honnavar',
    dailyRateOverride = null,
    tripDays = 1,
    tripTotal = null,
    isWeekendApplied = false,
    isDark = false,
    selectedQty = 0,
    onIncrement = null,
    onDecrement = null,
}) {
    const availableCount = Number(bike.available_count ?? bike.available_now ?? 0);
    const isAvailable = availableCount > 0;
    const weekdayRate = Math.round(Number(bike.weekday_rate || bike.indicative_daily_rate || bike.price_base || 0));
    const dailyRate = Math.round(Number(dailyRateOverride ?? weekdayRate));
    const weekendRate = bike.weekend_rate ? Math.round(Number(bike.weekend_rate)) : null;

    const categoryLabel = (bike.category_name || 'Scooter').toUpperCase();
    const brandLabel = (bike.brand || 'GK Fleet').toUpperCase();
    const fuelSpec = toTitleCase(bike.fuel_type, 'Petrol');
    const transmissionSpec = toTitleCase(bike.transmission, 'Automatic');
    const imageSrc = bike.image_url || '/images/bikes/honda-activa.webp';

    return (
        <div
            className={`group h-full flex flex-col justify-between rounded-2xl overflow-hidden border transition-all duration-200 hover:-translate-y-1 ${
                isDark
                    ? 'bg-[#131D2F] border-white/10 hover:border-sky-400/60 hover:shadow-[0_16px_32px_rgba(0,0,0,0.45)]'
                    : 'bg-white border-slate-200/80 hover:border-teal-700/50 hover:shadow-[0_16px_32px_rgba(15,118,110,0.12)]'
            }`}
        >
            {/* Studio Image Frame (opens View Specs modal if onViewSpecs provided) */}
            {onViewSpecs ? (
                <button
                    type="button"
                    onClick={() => onViewSpecs(bike)}
                    aria-label={`View specs for ${bike.name}`}
                    className={`relative w-full aspect-[16/10] p-2.5 flex items-center justify-center overflow-hidden border-0 cursor-pointer text-left ${
                        isDark
                            ? 'bg-gradient-to-b from-slate-800/80 to-slate-900'
                            : 'bg-gradient-to-b from-slate-50 to-slate-100/80'
                    }`}
                >
                    <img
                        src={imageSrc}
                        alt={`${bike.brand ? `${bike.brand} ` : ''}${bike.name}`}
                        loading="lazy"
                        onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = '/images/bikes/honda-activa.webp';
                        }}
                        className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
                    />
                    <span
                        className={`absolute top-2.5 left-2.5 text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-full shadow-xs ${
                            isDark ? 'bg-slate-900/90 text-slate-200 border border-white/10' : 'bg-white/90 text-slate-700'
                        }`}
                    >
                        {categoryLabel}
                    </span>
                    <span
                        className={`absolute bottom-2 right-2.5 text-[10px] font-bold px-2 py-0.5 rounded-full opacity-90 ${
                            isDark ? 'bg-slate-900/85 text-sky-300 border border-white/10' : 'bg-white/90 text-teal-800 border border-slate-200'
                        }`}
                    >
                        View Specs
                    </span>
                    <span
                        className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs ${
                            isAvailable
                                ? isDark
                                    ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-500/30'
                                    : 'bg-emerald-50/95 text-emerald-700 border border-emerald-200/80'
                                : isDark
                                    ? 'bg-rose-950/90 text-rose-300 border border-rose-500/30'
                                    : 'bg-rose-50/95 text-rose-700 border border-rose-200/80'
                        }`}
                    >
                        <span className={`w-1.5 h-1.5 rounded-full ${isAvailable ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                        {isAvailable ? `${availableCount} available at ${branchLabel}` : 'Sold Out'}
                    </span>
                </button>
            ) : (
                <Link
                    href={detailUrl}
                    className={`relative aspect-[16/10] p-2.5 flex items-center justify-center overflow-hidden no-underline ${
                        isDark
                            ? 'bg-gradient-to-b from-slate-800/80 to-slate-900'
                            : 'bg-gradient-to-b from-slate-50 to-slate-100/80'
                    }`}
                >
                    <img
                        src={imageSrc}
                        alt={`${bike.brand ? `${bike.brand} ` : ''}${bike.name}`}
                        loading="lazy"
                        onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = '/images/bikes/honda-activa.webp';
                        }}
                        className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
                    />
                    <span
                        className={`absolute top-2.5 left-2.5 text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-full shadow-xs ${
                            isDark ? 'bg-slate-900/90 text-slate-200 border border-white/10' : 'bg-white/90 text-slate-700'
                        }`}
                    >
                        {categoryLabel}
                    </span>
                    <span
                        className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs ${
                            isAvailable
                                ? isDark
                                    ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-500/30'
                                    : 'bg-emerald-50/95 text-emerald-700 border border-emerald-200/80'
                                : isDark
                                    ? 'bg-rose-950/90 text-rose-300 border border-rose-500/30'
                                    : 'bg-rose-50/95 text-rose-700 border border-rose-200/80'
                        }`}
                    >
                        <span className={`w-1.5 h-1.5 rounded-full ${isAvailable ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                        {isAvailable ? `${availableCount} available at ${branchLabel}` : 'Sold Out'}
                    </span>
                </Link>
            )}

            {/* Card Body */}
            <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                    {/* Brand Eyebrow + Branch Pin */}
                    <div className="flex items-center justify-between gap-2 mb-1">
                        <span
                            className={`text-[11px] font-bold tracking-wider uppercase ${
                                isDark ? 'text-slate-400' : 'text-slate-400'
                            }`}
                        >
                            {brandLabel}
                        </span>
                        <span
                            className={`inline-flex items-center gap-0.5 text-[11px] font-semibold ${
                                isDark ? 'text-slate-400' : 'text-slate-500'
                            }`}
                        >
                            <LocationOnOutlinedIcon sx={{ fontSize: 13 }} />
                            {branchLabel}
                        </span>
                    </div>

                    {/* Model Title */}
                    {onViewSpecs ? (
                        <button
                            type="button"
                            onClick={() => onViewSpecs(bike)}
                            className={`block w-full text-left bg-transparent border-0 p-0 cursor-pointer text-lg font-extrabold leading-snug truncate transition-colors ${
                                isDark
                                    ? 'text-slate-50 hover:text-sky-400'
                                    : 'text-slate-900 hover:text-teal-800'
                            }`}
                        >
                            {bike.name}
                        </button>
                    ) : (
                        <Link
                            href={detailUrl}
                            className={`block text-lg font-extrabold leading-snug no-underline truncate transition-colors ${
                                isDark
                                    ? 'text-slate-50 hover:text-sky-400'
                                    : 'text-slate-900 hover:text-teal-800'
                            }`}
                        >
                            {bike.name}
                        </Link>
                    )}

                    {/* Title Case Spec Pills */}
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                        {[fuelSpec, transmissionSpec, '1 Free ISI Helmet', '₹0 Deposit'].map((spec) => (
                            <span
                                key={spec}
                                className={`text-[11px] font-medium px-2 py-0.5 rounded-md ${
                                    isDark
                                        ? 'bg-white/5 text-slate-300 border border-white/10'
                                        : 'bg-slate-100 text-slate-600'
                                }`}
                            >
                                {spec}
                            </span>
                        ))}
                    </div>
                </div>

                {/* Price Row & Primary CTA */}
                <div>
                    <div
                        className={`pt-3 mt-3 border-t flex items-baseline justify-between gap-2 ${
                            isDark ? 'border-white/10' : 'border-slate-100'
                        }`}
                    >
                        <div>
                            <div className="flex items-baseline gap-1.5 flex-wrap">
                                <span
                                    className={`text-2xl font-black leading-none tabular-nums ${
                                        isDark ? 'text-slate-50' : 'text-slate-900'
                                    }`}
                                >
                                    ₹{(tripTotal !== null && tripDays >= 1
                                        ? Math.round(Number(tripTotal))
                                        : dailyRate
                                    ).toLocaleString('en-IN')}
                                </span>
                                <span
                                    className={`text-xs font-semibold ${
                                        isDark ? 'text-slate-400' : 'text-slate-500'
                                    }`}
                                >
                                    {tripTotal !== null && tripDays >= 1
                                        ? `for ${tripDays}d · ₹${dailyRate.toLocaleString('en-IN')}/day`
                                        : '/ day'}
                                </span>
                            </div>
                            <span
                                className={`block text-[10px] font-medium mt-0.5 ${
                                    isDark ? 'text-slate-400' : 'text-slate-500'
                                }`}
                            >
                                Incl. all taxes
                            </span>
                        </div>

                        {weekendRate && weekendRate !== weekdayRate && (
                            <span
                                className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border shrink-0 ${
                                    isDark
                                        ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                                        : 'bg-amber-50 text-amber-800 border-amber-200/60'
                                }`}
                            >
                                {isWeekendApplied
                                    ? `Weekday: ₹${weekdayRate.toLocaleString('en-IN')}/day`
                                    : `Weekend: ₹${weekendRate.toLocaleString('en-IN')}/day`}
                            </span>
                        )}
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                        <Link
                            href={checkoutUrl || detailUrl}
                            className={`flex-1 h-11 rounded-xl font-bold text-sm flex items-center justify-center no-underline shadow-xs transition ${
                                isDark
                                    ? 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                                    : 'bg-teal-800 hover:bg-teal-900 text-white'
                            }`}
                        >
                            Book Now →
                        </Link>

                        {isAvailable && onIncrement && onDecrement && (
                            selectedQty > 0 ? (
                                <div
                                    className={`h-11 px-1.5 rounded-xl border flex items-center gap-1.5 shrink-0 ${
                                        isDark
                                            ? 'bg-slate-800/90 border-sky-400/50 text-slate-50'
                                            : 'bg-teal-50/70 border-teal-700/30 text-slate-900'
                                    }`}
                                >
                                    <button
                                        type="button"
                                        aria-label={`Remove one ${bike.name}`}
                                        onClick={() => onDecrement(bike)}
                                        className={`w-7 h-7 rounded-lg font-extrabold text-sm flex items-center justify-center border-0 cursor-pointer transition ${
                                            isDark
                                                ? 'bg-slate-700 hover:bg-slate-600 text-white'
                                                : 'bg-white hover:bg-slate-100 text-slate-800 shadow-xs'
                                        }`}
                                    >
                                        −
                                    </button>
                                    <span className="min-w-[18px] text-center text-xs font-extrabold tabular-nums">
                                        {selectedQty}
                                    </span>
                                    <button
                                        type="button"
                                        aria-label={`Add one ${bike.name}`}
                                        disabled={selectedQty >= availableCount}
                                        onClick={() => onIncrement(bike)}
                                        className={`w-7 h-7 rounded-lg font-extrabold text-sm flex items-center justify-center border-0 transition ${
                                            selectedQty >= availableCount
                                                ? 'opacity-40 cursor-not-allowed bg-slate-200 text-slate-500'
                                                : isDark
                                                    ? 'bg-sky-400 hover:bg-sky-300 text-slate-950 cursor-pointer'
                                                    : 'bg-teal-800 hover:bg-teal-900 text-white cursor-pointer'
                                        }`}
                                    >
                                        +
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => onIncrement(bike)}
                                    className={`h-11 px-3 rounded-xl font-bold text-xs border cursor-pointer shrink-0 transition ${
                                        isDark
                                            ? 'bg-transparent border-white/15 text-slate-200 hover:border-sky-400 hover:text-sky-300'
                                            : 'bg-white border-slate-200 text-slate-700 hover:border-teal-700 hover:text-teal-800'
                                    }`}
                                >
                                    + Add
                                </button>
                            )
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
