import React, { useMemo, useState } from 'react';
import { Link } from '@inertiajs/react';
import PhoneIcon from '@mui/icons-material/Phone';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import LocationOnIcon from '@mui/icons-material/LocationOn';

import MobileAppLayout from '../../Layouts/MobileAppLayout';
import PageHead from '../../Components/SEO/PageHead';
import { useColorMode } from '../../theme/ColorModeContext';
import { getServicePlaceholder } from '../../utils/placeholder';
import { withViewTransition } from '../../utils/viewTransition';
import { getBranchCityName } from '../../utils/branchAddress';

function formatPriceLabel(minPrice, rateUnit) {
    if (minPrice === null || minPrice === undefined) {
        return 'Check Availability';
    }
    const unit = String(rateUnit || 'booking').replace(/^per[_\s]+/i, '');
    return `From ₹${Number(minPrice).toLocaleString('en-IN')} / ${unit}`;
}

export default function ServicesIndexMobile({
    branches = [],
    services = [],
    initialBranchSlug = 'all',
}) {
    const { mode } = useColorMode();
    const isDark = mode === 'dark';
    const [selectedBranchSlug, setSelectedBranchSlug] = useState(initialBranchSlug || 'all');

    const selectedBranch = useMemo(
        () => branches.find((b) => b.slug === selectedBranchSlug) || null,
        [branches, selectedBranchSlug]
    );

    const hubCitiesText = useMemo(() => {
        const names = branches.map((b) => getBranchCityName(b)).filter(Boolean);
        if (names.length === 0) return 'Coastal Karnataka';
        if (names.length === 1) return names[0];
        if (names.length === 2) return `${names[0]} & ${names[1]}`;
        return `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;
    }, [branches]);

    const selectedBranchLabel = selectedBranch ? `${getBranchCityName(selectedBranch)} Hub` : 'All Coastal Hubs';

    const filteredServices = useMemo(() => {
        if (selectedBranchSlug === 'all') {
            return services;
        }
        return services.filter((svc) =>
            Array.isArray(svc.enabled_branches) && svc.enabled_branches.some((eb) => eb.slug === selectedBranchSlug)
        );
    }, [services, selectedBranchSlug]);

    const handleSelectBranch = (slug) => {
        withViewTransition(() => {
            setSelectedBranchSlug(slug);
            if (typeof window !== 'undefined') {
                const nextUrl = slug === 'all' ? '/services' : `/services?branch=${encodeURIComponent(slug)}`;
                window.history.replaceState({}, '', nextUrl);
            }
        });
    };

    return (
        <MobileAppLayout fullWidth compactMobileFooter>
            <PageHead
                title={`All Services & Experiences (${hubCitiesText}) | GK WhizWheel`}
                description={`Explore verified bike rentals, AC cabs, stays, boating, scuba diving, and local guides across ${hubCitiesText}.`}
            />

            <div className={isDark ? 'bg-[#0B1120] text-slate-100' : 'bg-slate-50/70 text-slate-900'}>
                {/* Compact Mobile Hero */}
                <section
                    className={`px-3.5 pt-4 pb-3 border-b ${
                        isDark
                            ? 'bg-gradient-to-b from-slate-900 to-[#0B1120] border-white/10'
                            : 'bg-gradient-to-b from-amber-50/60 via-white to-slate-50/60 border-slate-200'
                    }`}
                >
                    <p className={`m-0 text-[10px] font-extrabold uppercase tracking-wider ${isDark ? 'text-sky-400' : 'text-teal-700'}`}>
                        COASTAL KARNATAKA MOBILITY &amp; EXPERIENCES
                    </p>
                    <h1 className="m-0 mt-1 text-[22px] font-black tracking-tight leading-tight balance-text">
                        All Services &amp; Experiences
                    </h1>
                    <p className={`m-0 mt-1 text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                        Live catalog across {hubCitiesText} · Instant QR pass
                    </p>
                </section>

                {/* Sticky Branch Filter Bar */}
                <div
                    className={`sticky top-0 z-20 border-b backdrop-blur-md px-3.5 py-2.5 ${
                        isDark ? 'bg-[#0B1120]/95 border-white/10' : 'bg-white/95 border-slate-200'
                    }`}
                >
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pr-4">
                        <button
                            type="button"
                            onClick={() => handleSelectBranch('all')}
                            className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-extrabold border transition ${
                                selectedBranchSlug === 'all'
                                    ? isDark
                                        ? 'bg-sky-400 text-slate-950 border-sky-400'
                                        : 'bg-teal-800 text-white border-teal-800'
                                    : isDark
                                        ? 'bg-slate-900 text-slate-300 border-white/10'
                                        : 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                        >
                            All Branches ({services.length})
                        </button>

                        {branches.map((branch) => {
                            const cityName = getBranchCityName(branch);
                            const isActive = selectedBranchSlug === branch.slug;
                            const count = services.filter((s) => s.enabled_branches?.some((eb) => eb.slug === branch.slug)).length;
                            return (
                                <button
                                    key={branch.id || branch.slug}
                                    type="button"
                                    onClick={() => handleSelectBranch(branch.slug)}
                                    className={`shrink-0 inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-extrabold border transition ${
                                        isActive
                                            ? isDark
                                                ? 'bg-sky-400 text-slate-950 border-sky-400'
                                                : 'bg-teal-800 text-white border-teal-800'
                                            : isDark
                                                ? 'bg-slate-900 text-slate-300 border-white/10'
                                                : 'bg-slate-100 text-slate-700 border-slate-200'
                                    }`}
                                >
                                    <LocationOnIcon sx={{ fontSize: 13 }} />
                                    <span>{cityName} ({count})</span>
                                </button>
                            );
                        })}
                    </div>
                    <p className={`m-0 mt-2 text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Showing {filteredServices.length} services available in {selectedBranchLabel}
                    </p>
                </div>

                {/* Mobile Service Cards */}
                <section className="px-3.5 py-4 space-y-3.5">
                    {filteredServices.map((svc) => {
                        const enabledBranches = Array.isArray(svc.enabled_branches) ? svc.enabled_branches : [];
                        const activeBranchEntry = selectedBranch
                            ? enabledBranches.find((eb) => eb.slug === selectedBranch.slug)
                            : null;
                        const displayPrice = activeBranchEntry ? activeBranchEntry.min_price : svc.min_price;
                        const displayUnit = activeBranchEntry ? activeBranchEntry.rate_unit : svc.rate_unit;

                        return (
                            <div
                                key={svc.slug}
                                className={`rounded-2xl border overflow-hidden ${
                                    isDark ? 'bg-[#131D2F] border-white/10' : 'bg-white border-slate-200/90 shadow-xs'
                                }`}
                            >
                                <div className="aspect-[16/9] w-full overflow-hidden relative bg-slate-900">
                                    <img
                                        src={svc.cover_image || getServicePlaceholder(svc.slug)}
                                        alt={svc.name}
                                        loading="lazy"
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                            e.currentTarget.onerror = null;
                                            e.currentTarget.src = getServicePlaceholder(svc.slug);
                                        }}
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                                    <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1">
                                        {selectedBranch ? (
                                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white bg-slate-950/70 backdrop-blur-md border border-white/15">
                                                {getBranchCityName(selectedBranch)} Hub
                                            </span>
                                        ) : enabledBranches.length === 1 ? (
                                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold text-amber-200 bg-slate-950/75 backdrop-blur-md border border-amber-400/30">
                                                {enabledBranches[0].city} Only
                                            </span>
                                        ) : (
                                            enabledBranches.map((eb) => (
                                                <span
                                                    key={eb.slug}
                                                    className="px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white bg-slate-950/70 backdrop-blur-md border border-white/15"
                                                >
                                                    {eb.city}
                                                </span>
                                            ))
                                        )}
                                    </div>
                                </div>

                                <div className="p-3.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <h2 className="m-0 text-base font-extrabold truncate">{svc.name}</h2>
                                        <span className={`text-xs font-extrabold shrink-0 ${isDark ? 'text-sky-400' : 'text-teal-700'}`}>
                                            {formatPriceLabel(displayPrice, displayUnit)}
                                        </span>
                                    </div>
                                    <p className={`m-0 mt-1 text-xs line-clamp-2 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                                        {svc.description}
                                    </p>

                                    <div className="mt-3">
                                        {selectedBranch ? (
                                            <Link
                                                href={`/${selectedBranch.slug}/services/${svc.slug}`}
                                                className={`w-full py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center no-underline ${
                                                    isDark ? 'bg-sky-400 text-slate-950' : 'bg-teal-800 text-white'
                                                }`}
                                            >
                                                Explore &amp; Book in {getBranchCityName(selectedBranch)} →
                                            </Link>
                                        ) : enabledBranches.length === 1 ? (
                                            <Link
                                                href={enabledBranches[0].url}
                                                className={`w-full py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center no-underline ${
                                                    isDark ? 'bg-sky-400 text-slate-950' : 'bg-teal-800 text-white'
                                                }`}
                                            >
                                                Explore in {enabledBranches[0].city} →
                                            </Link>
                                        ) : (
                                            <div className="grid grid-cols-2 gap-2">
                                                {enabledBranches.map((eb) => (
                                                    <Link
                                                        key={eb.slug}
                                                        href={eb.url}
                                                        className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center no-underline border ${
                                                            isDark
                                                                ? 'bg-white/5 text-sky-300 border-white/15'
                                                                : 'bg-teal-50 text-teal-900 border-teal-200'
                                                        }`}
                                                    >
                                                        {eb.city} →
                                                    </Link>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}

                    {/* Need Help Choosing Card */}
                    <div
                        className={`mt-4 rounded-2xl border p-4 ${
                            isDark ? 'bg-[#131D2F] border-white/10' : 'bg-white border-slate-200 shadow-xs'
                        }`}
                    >
                        <h3 className="m-0 text-sm font-extrabold">Need Help Choosing?</h3>
                        <p className={`m-0 mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                            Reach our local hub desks directly for custom plans or station pickups.
                        </p>
                        <div className="mt-3 grid grid-cols-2 gap-2">
                            {branches.map((branch) => {
                                const city = getBranchCityName(branch);
                                const phone = branch.phone || '';
                                const wa = (branch.whatsapp_number || branch.whatsapp || phone).replace(/\D/g, '');
                                return (
                                    <React.Fragment key={branch.id || branch.slug}>
                                        {phone && (
                                            <a
                                                href={`tel:${String(phone).replace(/\s+/g, '')}`}
                                                className={`inline-flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl text-xs font-bold border no-underline ${
                                                    isDark ? 'border-white/15 text-slate-200' : 'border-slate-300 text-slate-800'
                                                }`}
                                            >
                                                <PhoneIcon sx={{ fontSize: 14 }} />
                                                <span>Call {city}</span>
                                            </a>
                                        )}
                                        {wa && (
                                            <a
                                                href={`https://wa.me/${wa}`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white no-underline"
                                            >
                                                <WhatsAppIcon sx={{ fontSize: 14 }} />
                                                <span>WhatsApp {city}</span>
                                            </a>
                                        )}
                                    </React.Fragment>
                                );
                            })}
                        </div>
                        <Link
                            href="/"
                            className={`mt-2.5 w-full py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center no-underline ${
                                isDark ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 text-white'
                            }`}
                        >
                            Back to Quick Search →
                        </Link>
                    </div>
                </section>
            </div>
        </MobileAppLayout>
    );
}
