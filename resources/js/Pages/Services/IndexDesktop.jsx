import React, { useMemo, useState } from 'react';
import { Link } from '@inertiajs/react';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import HouseIcon from '@mui/icons-material/House';
import SailingIcon from '@mui/icons-material/Sailing';
import ScubaDivingIcon from '@mui/icons-material/ScubaDiving';
import HikingIcon from '@mui/icons-material/Hiking';
import CardTravelIcon from '@mui/icons-material/CardTravel';
import PhoneIcon from '@mui/icons-material/Phone';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import LocationOnIcon from '@mui/icons-material/LocationOn';

import AppLayout from '../../Layouts/AppLayout';
import PageHead from '../../Components/SEO/PageHead';
import { useColorMode } from '../../theme/ColorModeContext';
import { getServicePlaceholder } from '../../utils/placeholder';
import { withViewTransition } from '../../utils/viewTransition';
import { getBranchCityName } from '../../utils/branchAddress';

const SERVICE_ICONS = {
    bikes: <TwoWheelerIcon sx={{ fontSize: 18 }} />,
    cabs: <DirectionsCarIcon sx={{ fontSize: 18 }} />,
    homestays: <HouseIcon sx={{ fontSize: 18 }} />,
    rooms: <HouseIcon sx={{ fontSize: 18 }} />,
    boating: <SailingIcon sx={{ fontSize: 18 }} />,
    scuba: <ScubaDivingIcon sx={{ fontSize: 18 }} />,
    guide: <HikingIcon sx={{ fontSize: 18 }} />,
    tours: <CardTravelIcon sx={{ fontSize: 18 }} />,
};

function formatPriceLabel(minPrice, rateUnit) {
    if (minPrice === null || minPrice === undefined) {
        return 'Check Availability';
    }
    const unit = String(rateUnit || 'booking').replace(/^per[_\s]+/i, '');
    return `From ₹${Number(minPrice).toLocaleString('en-IN')} / ${unit}`;
}

export default function ServicesIndexDesktop({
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
        <AppLayout fullWidth noFooterMargin>
            <PageHead
                title={`All Services & Experiences (${hubCitiesText}) | GK WhizWheel`}
                description={`Explore verified bike rentals, AC cabs, stays, boating, scuba diving, and local guides across ${hubCitiesText}.`}
            />

            <div className={isDark ? 'bg-[#0B1120] text-slate-100' : 'bg-slate-50/70 text-slate-900'}>
                {/* Compact Hero */}
                <section
                    className={`border-b py-10 px-6 ${
                        isDark
                            ? 'bg-gradient-to-b from-slate-900 to-[#0B1120] border-white/10'
                            : 'bg-gradient-to-b from-amber-50/60 via-white to-slate-50/60 border-slate-200'
                    }`}
                >
                    <div className="max-w-[1440px] mx-auto flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
                        <div>
                            <p className={`m-0 text-xs font-extrabold uppercase tracking-widest ${isDark ? 'text-sky-400' : 'text-teal-700'}`}>
                                COASTAL KARNATAKA MOBILITY &amp; EXPERIENCES
                            </p>
                            <h1 className="m-0 mt-2 text-3xl lg:text-4xl font-black tracking-tight balance-text">
                                All Services &amp; Experiences
                            </h1>
                            <p className={`m-0 mt-2 text-sm lg:text-base max-w-2xl ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                Live branch-scoped catalog across {hubCitiesText}. Instant QR pass, verified local hubs, and transparent DB pricing.
                            </p>
                        </div>

                        <div className={`text-xs font-bold px-3.5 py-2 rounded-xl border ${isDark ? 'bg-slate-900 border-white/10 text-slate-300' : 'bg-white border-slate-200 text-slate-600'}`}>
                            Showing <span className={isDark ? 'text-sky-400 font-extrabold' : 'text-teal-800 font-extrabold'}>{filteredServices.length}</span> services available in <span className="font-extrabold">{selectedBranchLabel}</span>
                        </div>
                    </div>
                </section>

                {/* Sticky Branch Filter Bar */}
                <div
                    className={`sticky top-[68px] z-20 border-b backdrop-blur-md px-6 py-3 ${
                        isDark ? 'bg-[#0B1120]/90 border-white/10' : 'bg-white/90 border-slate-200'
                    }`}
                >
                    <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4">
                        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                            <button
                                type="button"
                                onClick={() => handleSelectBranch('all')}
                                className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-extrabold border transition cursor-pointer ${
                                    selectedBranchSlug === 'all'
                                        ? isDark
                                            ? 'bg-sky-400 text-slate-950 border-sky-400'
                                            : 'bg-teal-800 text-white border-teal-800'
                                        : isDark
                                            ? 'bg-slate-900 text-slate-300 border-white/10 hover:border-white/25'
                                            : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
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
                                        className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-extrabold border transition cursor-pointer ${
                                            isActive
                                                ? isDark
                                                    ? 'bg-sky-400 text-slate-950 border-sky-400'
                                                    : 'bg-teal-800 text-white border-teal-800'
                                                : isDark
                                                    ? 'bg-slate-900 text-slate-300 border-white/10 hover:border-white/25'
                                                    : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                                        }`}
                                    >
                                        <LocationOnIcon sx={{ fontSize: 14 }} />
                                        <span>{cityName} ({count})</span>
                                    </button>
                                );
                            })}
                        </div>

                        <Link
                            href="/"
                            className={`shrink-0 text-xs font-bold no-underline ${isDark ? 'text-sky-400 hover:underline' : 'text-teal-700 hover:underline'}`}
                        >
                            Back to Quick Search →
                        </Link>
                    </div>
                </div>

                {/* Service Cards Grid */}
                <section className="max-w-[1440px] mx-auto px-6 py-10">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
                                    className={`group flex flex-col rounded-2xl border overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg ${
                                        isDark ? 'bg-[#131D2F] border-white/10' : 'bg-white border-slate-200/90 shadow-xs'
                                    }`}
                                >
                                    <div className="aspect-[16/10] w-full overflow-hidden relative bg-slate-900">
                                        <img
                                            src={svc.cover_image || getServicePlaceholder(svc.slug)}
                                            alt={svc.name}
                                            loading="lazy"
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                            onError={(e) => {
                                                e.currentTarget.onerror = null;
                                                e.currentTarget.src = getServicePlaceholder(svc.slug);
                                            }}
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                                        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                                            {selectedBranch ? (
                                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold text-white bg-slate-950/70 backdrop-blur-md border border-white/15">
                                                    {getBranchCityName(selectedBranch)} Hub
                                                </span>
                                            ) : enabledBranches.length === 1 ? (
                                                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold text-amber-200 bg-slate-950/75 backdrop-blur-md border border-amber-400/30">
                                                    {enabledBranches[0].city} Only
                                                </span>
                                            ) : (
                                                enabledBranches.map((eb) => (
                                                    <span
                                                        key={eb.slug}
                                                        className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold text-white bg-slate-950/70 backdrop-blur-md border border-white/15"
                                                    >
                                                        {eb.city}
                                                    </span>
                                                ))
                                            )}
                                        </div>
                                    </div>

                                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                                        <div>
                                            <div className="flex items-center gap-2.5 mb-2">
                                                <span
                                                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                                                        isDark ? 'bg-teal-500/15 text-teal-300' : 'bg-teal-50 text-teal-700'
                                                    }`}
                                                >
                                                    {SERVICE_ICONS[svc.slug] || <CardTravelIcon sx={{ fontSize: 18 }} />}
                                                </span>
                                                <h2 className="m-0 text-lg font-extrabold tracking-tight">
                                                    {svc.name}
                                                </h2>
                                            </div>
                                            <p className={`m-0 text-sm leading-relaxed line-clamp-2 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                                                {svc.description}
                                            </p>
                                        </div>

                                        <div className={`pt-3.5 border-t ${isDark ? 'border-white/10' : 'border-slate-100'}`}>
                                            <div className="flex items-center justify-between gap-2 mb-3">
                                                <span className={`text-sm font-black ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                                                    {formatPriceLabel(displayPrice, displayUnit)}
                                                </span>
                                            </div>

                                            {selectedBranch ? (
                                                <Link
                                                    href={`/${selectedBranch.slug}/services/${svc.slug}`}
                                                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center no-underline transition ${
                                                        isDark
                                                            ? 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                                                            : 'bg-teal-800 hover:bg-teal-900 text-white'
                                                    }`}
                                                >
                                                    Explore &amp; Book in {getBranchCityName(selectedBranch)} →
                                                </Link>
                                            ) : enabledBranches.length === 1 ? (
                                                <Link
                                                    href={enabledBranches[0].url}
                                                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center no-underline transition ${
                                                        isDark
                                                            ? 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                                                            : 'bg-teal-800 hover:bg-teal-900 text-white'
                                                    }`}
                                                >
                                                    Explore in {enabledBranches[0].city} →
                                                </Link>
                                            ) : (
                                                <div className="flex flex-wrap gap-2">
                                                    {enabledBranches.map((eb) => (
                                                        <Link
                                                            key={eb.slug}
                                                            href={eb.url}
                                                            className={`flex-1 min-w-[110px] py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center no-underline border transition ${
                                                                isDark
                                                                    ? 'bg-white/5 hover:bg-white/10 text-sky-300 border-white/15'
                                                                    : 'bg-teal-50 hover:bg-teal-100 text-teal-900 border-teal-200'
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
                    </div>

                    {/* Bottom Hub Help & Quick Search Strip */}
                    <div
                        className={`mt-12 rounded-2xl border p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 ${
                            isDark ? 'bg-[#131D2F] border-white/10' : 'bg-white border-slate-200 shadow-xs'
                        }`}
                    >
                        <div>
                            <h3 className="m-0 text-lg font-extrabold">Need Help Choosing?</h3>
                            <p className={`m-0 mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                                Speak directly with our local coastal hub teams for custom itineraries, group rides, or station pickups.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            {branches.map((branch) => {
                                const city = getBranchCityName(branch);
                                const phone = branch.phone || '';
                                const wa = (branch.whatsapp_number || branch.whatsapp || phone).replace(/\D/g, '');
                                return (
                                    <React.Fragment key={branch.id || branch.slug}>
                                        {phone && (
                                            <a
                                                href={`tel:${String(phone).replace(/\s+/g, '')}`}
                                                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border no-underline ${
                                                    isDark ? 'border-white/15 text-slate-200 hover:bg-white/5' : 'border-slate-300 text-slate-800 hover:bg-slate-50'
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
                                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white no-underline"
                                            >
                                                <WhatsAppIcon sx={{ fontSize: 14 }} />
                                                <span>WhatsApp {city}</span>
                                            </a>
                                        )}
                                    </React.Fragment>
                                );
                            })}

                            <Link
                                href="/"
                                className={`inline-flex items-center px-4 py-2 rounded-xl text-xs font-extrabold no-underline ${
                                    isDark ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 text-white'
                                }`}
                            >
                                Back to Quick Search →
                            </Link>
                        </div>
                    </div>
                </section>
            </div>
        </AppLayout>
    );
}
