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
    branchLabel = 'Honnavar',
    dailyRateOverride = null,
    isWeekendApplied = false,
    isDark = false,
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
            {/* Studio Image Frame */}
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

                {/* Top-Left Category Badge */}
                <span
                    className={`absolute top-2.5 left-2.5 text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-full shadow-xs ${
                        isDark
                            ? 'bg-slate-900/90 text-slate-200 border border-white/10'
                            : 'bg-white/90 text-slate-700'
                    }`}
                >
                    {categoryLabel}
                </span>

                {/* Top-Right Availability Pill */}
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
                    <span
                        className={`w-1.5 h-1.5 rounded-full ${
                            isAvailable ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}
                    />
                    {isAvailable ? `${availableCount} Available` : 'Sold Out'}
                </span>
            </Link>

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

                    {/* Title Case Spec Pills */}
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                        {[fuelSpec, transmissionSpec, '2 Free Helmets', '₹0 Deposit'].map((spec) => (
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
                            <div className="flex items-baseline gap-1">
                                <span
                                    className={`text-2xl font-black leading-none ${
                                        isDark ? 'text-slate-50' : 'text-slate-900'
                                    }`}
                                >
                                    ₹{dailyRate.toLocaleString('en-IN')}
                                </span>
                                <span
                                    className={`text-xs font-semibold ${
                                        isDark ? 'text-slate-400' : 'text-slate-500'
                                    }`}
                                >
                                    / day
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

                    <Link
                        href={detailUrl}
                        className={`mt-3 w-full h-11 rounded-xl font-bold text-sm flex items-center justify-center no-underline shadow-xs transition ${
                            isDark
                                ? 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                                : 'bg-teal-800 hover:bg-teal-900 text-white'
                        }`}
                    >
                        Book Now →
                    </Link>
                </div>
            </div>
        </div>
    );
}
