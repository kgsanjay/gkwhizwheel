import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Link, router } from '@inertiajs/react';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import CheckIcon from '@mui/icons-material/Check';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import PhoneIcon from '@mui/icons-material/Phone';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import DirectionsIcon from '@mui/icons-material/Directions';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import HouseIcon from '@mui/icons-material/House';
import SailingIcon from '@mui/icons-material/Sailing';
import ScubaDivingIcon from '@mui/icons-material/ScubaDiving';
import HikingIcon from '@mui/icons-material/Hiking';
import CardTravelIcon from '@mui/icons-material/CardTravel';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';

import MobileAppLayout from '../Layouts/MobileAppLayout';
import PageHead from '../Components/SEO/PageHead';
import { useColorMode } from '../theme/ColorModeContext';
import { getIstDate } from '../utils/istDate';
import { getServicePlaceholder } from '../utils/placeholder';

const SERVICE_ICONS = {
    bikes: <TwoWheelerIcon sx={{ fontSize: 16 }} />,
    cabs: <DirectionsCarIcon sx={{ fontSize: 16 }} />,
    homestays: <HouseIcon sx={{ fontSize: 16 }} />,
    rooms: <HouseIcon sx={{ fontSize: 16 }} />,
    boating: <SailingIcon sx={{ fontSize: 16 }} />,
    scuba: <ScubaDivingIcon sx={{ fontSize: 16 }} />,
    guide: <HikingIcon sx={{ fontSize: 16 }} />,
    tours: <CardTravelIcon sx={{ fontSize: 16 }} />,
};

export default function WelcomeMobile({
    activeBranch = null,
    branches = [],
    branchServices = [],
    featuredBikes = [],
    featuredOtherServices = [],
    pickupPoints = [],
    filters = {},
}) {
    const { mode } = useColorMode();
    const isDark = mode === 'dark';

    const branchLabel = activeBranch?.city || activeBranch?.name || 'Honnavar';
    const branchSlug = activeBranch?.slug || 'honnavar';

    const services = useMemo(() => (
        Array.isArray(branchServices) && branchServices.length > 0
            ? branchServices
            : (Array.isArray(activeBranch?.enabled_services) ? activeBranch.enabled_services : [])
    ), [branchServices, activeBranch]);

    const [activeTab, setActiveTab] = useState(services[0]?.slug || 'bikes');
    useEffect(() => {
        if (services.length > 0 && !services.some((s) => s.slug === activeTab)) {
            setActiveTab(services[0].slug);
        }
    }, [services, activeTab]);

    const today = getIstDate(0);
    const tomorrow = getIstDate(1);

    const branchPickupPoints = useMemo(
        () => pickupPoints.filter((p) => !activeBranch?.id || Number(p.store_id) === Number(activeBranch.id)),
        [pickupPoints, activeBranch?.id]
    );
    const [pickupPointId, setPickupPointId] = useState(branchPickupPoints[0]?.id || '');
    const [pickupDate, setPickupDate] = useState(filters.start_date || today);
    const [returnDate, setReturnDate] = useState(filters.end_date || tomorrow);
    const [pickupTime, setPickupTime] = useState(filters.pickup_time || '09:00');
    const [returnTime, setReturnTime] = useState(filters.return_time || '08:00');

    useEffect(() => {
        setPickupPointId(branchPickupPoints[0]?.id || '');
    }, [branchPickupPoints]);

    const [cabTripType, setCabTripType] = useState('local');
    const [cabDrop, setCabDrop] = useState('');
    const [cabDate, setCabDate] = useState(today);
    const [serviceDate, setServiceDate] = useState(today);
    const [guests, setGuests] = useState('2');

    // Anchored bottom-opening dropdown state
    const [openDropdown, setOpenDropdown] = useState(null);
    const dropdownRef = useRef(null);

    useEffect(() => {
        if (!openDropdown) return undefined;
        const onPointerDown = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setOpenDropdown(null);
            }
        };
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setOpenDropdown(null);
        };
        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('touchstart', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('touchstart', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [openDropdown]);

    const handleBranchSwitch = (targetBranch) => {
        if (!targetBranch || targetBranch.slug === branchSlug) return;
        setOpenDropdown(null);
        router.get('/', {
            branch: targetBranch.slug,
            start_date: pickupDate || today,
            end_date: returnDate || tomorrow,
            pickup_time: pickupTime,
            return_time: returnTime,
        }, {
            preserveScroll: true,
            preserveState: true,
            only: ['activeBranch', 'branches', 'branchServices', 'featuredBikes', 'featuredOtherServices', 'filters'],
        });
    };

    const handleCheckAvailability = () => {
        if (activeTab === 'bikes') {
            router.get('/', {
                branch: branchSlug,
                start_date: pickupDate || today,
                end_date: returnDate >= pickupDate ? returnDate : pickupDate,
                pickup_time: pickupTime,
                return_time: returnTime,
            }, {
                preserveScroll: true,
                preserveState: true,
                only: ['featuredBikes', 'featuredOtherServices', 'activeBranch', 'branchServices', 'filters'],
                onSuccess: () => {
                    document.getElementById('mobile-live-fleet')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                },
            });
            return;
        }
        document.getElementById('mobile-live-fleet')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const selectedPickupPoint = branchPickupPoints.find((p) => String(p.id) === String(pickupPointId)) || branchPickupPoints[0];
    const whatsappDigits = (activeBranch?.whatsapp_number || activeBranch?.whatsapp || activeBranch?.phone || '918660989586').replace(/\D/g, '');
    const mapsUrl = activeBranch?.google_maps_url
        || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${activeBranch?.name || branchLabel} ${activeBranch?.address_line || ''}`)}`;

    const cabTripOptions = [
        { value: 'local', label: 'Local / Point-to-Point' },
        { value: 'transfer', label: 'Railway / Airport Transfer' },
        { value: 'outstation', label: 'Outstation' },
    ];

    const matchingServiceItems = useMemo(() => {
        if (activeTab === 'bikes') return [];
        const targetSlug = activeTab === 'rooms' ? 'homestays' : activeTab;
        return featuredOtherServices.filter((item) => item.service_slug === targetSlug);
    }, [activeTab, featuredOtherServices]);

    const buildBikeUrl = (bike) => {
        const params = new URLSearchParams({
            pickup_store_id: String(activeBranch?.id || ''),
            return_store_id: String(activeBranch?.id || ''),
            start_date: pickupDate || today,
            end_date: returnDate >= pickupDate ? returnDate : pickupDate,
            pickup_time: pickupTime,
            return_time: returnTime,
        });
        if (pickupPointId) params.set('pickup_point_id', String(pickupPointId));
        return `/services/bikes/models/${bike.id}/${bike.slug}?${params.toString()}`;
    };

    const surfaceBg = isDark ? 'bg-[#131D2F] border-white/10 text-slate-100' : 'bg-white border-slate-200 text-slate-900';
    const inputStyle = {
        backgroundColor: isDark ? '#0B1120' : '#F8FAFC',
        borderColor: isDark ? 'rgba(255,255,255,0.14)' : '#CBD5E1',
        color: isDark ? '#F8FAFC' : '#0F172A',
    };

    return (
        <MobileAppLayout fullWidth compactMobileFooter>
            <PageHead
                title={`GK WhizWheel ${branchLabel} | Rentals, Cabs & Coastal Travel`}
                description={`Book verified ${services.map((s) => s.label).join(', ')} in ${branchLabel} with instant QR pass.`}
            />

            {/* COMPACT HERO + SEARCH BAR WITH EXPLICIT BRANCH SELECTOR */}
            <section className={`px-3.5 pt-3 pb-4 border-b ${isDark ? 'bg-[#0B1120] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                <h1 className={`text-[21px] font-extrabold tracking-tight leading-snug ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                    Explore {branchLabel} on Your Terms
                </h1>
                <p className={`text-xs mt-1 ${isDark ? 'text-emerald-400' : 'text-emerald-700'} font-semibold`}>
                    ✓ Instant QR Pass · ✓ Original DL at Hub · ✓ Incl. All Taxes
                </p>

                {services.length > 0 && (
                    <div ref={dropdownRef} className={`mt-3 p-3.5 rounded-2xl border shadow-sm ${surfaceBg}`}>
                        {/* Service Tabs (1:1 with activeBranch.enabled_services) */}
                        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2.5 mb-2.5 border-b border-slate-200/60">
                            {services.map((svc) => {
                                const selected = activeTab === svc.slug;
                                return (
                                    <button
                                        key={svc.slug}
                                        type="button"
                                        onClick={() => {
                                            setActiveTab(svc.slug);
                                            setOpenDropdown(null);
                                        }}
                                        className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                                            selected
                                                ? 'bg-amber-400 text-slate-950 border-amber-400'
                                                : (isDark ? 'bg-[#0B1120] text-slate-300 border-white/10' : 'bg-slate-50 text-slate-700 border-slate-200')
                                        }`}
                                    >
                                        {SERVICE_ICONS[svc.slug]}
                                        <span>{svc.label}</span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Field 1: Explicit Branch Selector */}
                        <div className="relative w-full mb-2.5">
                            <label className={`block text-[11px] font-bold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                Branch
                            </label>
                            <button
                                type="button"
                                onClick={() => setOpenDropdown(openDropdown === 'branch' ? null : 'branch')}
                                className="w-full h-11 px-3 rounded-xl border text-base font-medium flex items-center justify-between gap-2 text-left"
                                style={inputStyle}
                            >
                                <span className="truncate flex items-center gap-1.5">
                                    <LocationOnIcon sx={{ fontSize: 17, color: '#F59E0B' }} />
                                    {activeBranch?.name || `${branchLabel} Hub`}
                                </span>
                                <ExpandMoreIcon sx={{ fontSize: 18, transform: openDropdown === 'branch' ? 'rotate(180deg)' : 'none' }} />
                            </button>
                            {openDropdown === 'branch' && (
                                <div className={`absolute top-full left-0 right-0 mt-1.5 z-50 rounded-xl border shadow-xl ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
                                    {branches.map((b) => (
                                        <button
                                            key={b.id || b.slug}
                                            type="button"
                                            onClick={() => handleBranchSwitch(b)}
                                            className={`w-full min-h-[44px] px-3 py-2 flex items-center justify-between text-left text-sm border-b last:border-b-0 ${isDark ? 'border-slate-800 text-slate-100' : 'border-slate-100 text-slate-900'}`}
                                        >
                                            <span>{b.name || `${b.city} Hub`}</span>
                                            {b.slug === branchSlug && <CheckIcon sx={{ fontSize: 16, color: '#0F766E' }} />}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {activeTab === 'bikes' ? (
                            <div className="flex flex-col gap-2.5">
                                <div className="relative w-full">
                                    <label className={`block text-[11px] font-bold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                        Pickup Hub / Point
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setOpenDropdown(openDropdown === 'pickup' ? null : 'pickup')}
                                        className="w-full h-11 px-3 rounded-xl border text-base font-medium flex items-center justify-between gap-2 text-left"
                                        style={inputStyle}
                                    >
                                        <span className="truncate">{selectedPickupPoint?.name || activeBranch?.name || `${branchLabel} Hub`}</span>
                                        <ExpandMoreIcon sx={{ fontSize: 18, transform: openDropdown === 'pickup' ? 'rotate(180deg)' : 'none' }} />
                                    </button>
                                    {openDropdown === 'pickup' && branchPickupPoints.length > 0 && (
                                        <div className={`absolute top-full left-0 right-0 mt-1.5 z-50 max-h-56 overflow-y-auto rounded-xl border shadow-xl ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
                                            {branchPickupPoints.map((pt) => (
                                                <button
                                                    key={pt.id}
                                                    type="button"
                                                    onClick={() => {
                                                        setPickupPointId(pt.id);
                                                        setOpenDropdown(null);
                                                    }}
                                                    className={`w-full min-h-[44px] px-3 py-2 flex items-center justify-between text-left text-sm border-b last:border-b-0 ${isDark ? 'border-slate-800 text-slate-100' : 'border-slate-100 text-slate-900'}`}
                                                >
                                                    <span className="truncate">{pt.name}</span>
                                                    {String(pt.id) === String(pickupPointId) && <CheckIcon sx={{ fontSize: 16, color: '#0F766E' }} />}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <div className="min-w-0">
                                        <label className={`block text-[11px] font-bold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                            Pickup Date
                                        </label>
                                        <input
                                            type="date"
                                            value={pickupDate}
                                            min={today}
                                            onChange={(e) => setPickupDate(e.target.value || today)}
                                            className="w-full h-11 px-2.5 rounded-xl border text-base font-medium outline-none"
                                            style={inputStyle}
                                        />
                                    </div>
                                    <div className="min-w-0">
                                        <label className={`block text-[11px] font-bold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                            Pickup Time
                                        </label>
                                        <input
                                            type="time"
                                            value={pickupTime}
                                            onChange={(e) => setPickupTime(e.target.value)}
                                            className="w-full h-11 px-2.5 rounded-xl border text-base font-medium outline-none"
                                            style={inputStyle}
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <div className="min-w-0">
                                        <label className={`block text-[11px] font-bold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                            Return Date
                                        </label>
                                        <input
                                            type="date"
                                            value={returnDate}
                                            min={pickupDate || today}
                                            onChange={(e) => setReturnDate(e.target.value || pickupDate)}
                                            className="w-full h-11 px-2.5 rounded-xl border text-base font-medium outline-none"
                                            style={inputStyle}
                                        />
                                    </div>
                                    <div className="min-w-0">
                                        <label className={`block text-[11px] font-bold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                            Return Time
                                        </label>
                                        <input
                                            type="time"
                                            value={returnTime}
                                            onChange={(e) => setReturnTime(e.target.value)}
                                            className="w-full h-11 px-2.5 rounded-xl border text-base font-medium outline-none"
                                            style={inputStyle}
                                        />
                                    </div>
                                </div>
                            </div>
                        ) : activeTab === 'cabs' ? (
                            <div className="flex flex-col gap-2.5">
                                <div className="relative w-full">
                                    <label className={`block text-[11px] font-bold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                        Trip Type
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setOpenDropdown(openDropdown === 'cabTrip' ? null : 'cabTrip')}
                                        className="w-full h-11 px-3 rounded-xl border text-base font-medium flex items-center justify-between gap-2 text-left"
                                        style={inputStyle}
                                    >
                                        <span className="truncate">{cabTripOptions.find((o) => o.value === cabTripType)?.label}</span>
                                        <ExpandMoreIcon sx={{ fontSize: 18, transform: openDropdown === 'cabTrip' ? 'rotate(180deg)' : 'none' }} />
                                    </button>
                                    {openDropdown === 'cabTrip' && (
                                        <div className={`absolute top-full left-0 right-0 mt-1.5 z-50 rounded-xl border shadow-xl ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
                                            {cabTripOptions.map((opt) => (
                                                <button
                                                    key={opt.value}
                                                    type="button"
                                                    onClick={() => {
                                                        setCabTripType(opt.value);
                                                        setOpenDropdown(null);
                                                    }}
                                                    className={`w-full min-h-[44px] px-3 py-2 flex items-center justify-between text-left text-sm border-b last:border-b-0 ${isDark ? 'border-slate-800 text-slate-100' : 'border-slate-100 text-slate-900'}`}
                                                >
                                                    <span>{opt.label}</span>
                                                    {opt.value === cabTripType && <CheckIcon sx={{ fontSize: 16, color: '#0F766E' }} />}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <input
                                    type="text"
                                    value={cabDrop}
                                    onChange={(e) => setCabDrop(e.target.value)}
                                    placeholder="Drop destination (e.g. Gokarna, Airport)"
                                    className="w-full h-11 px-3 rounded-xl border text-base font-medium outline-none"
                                    style={inputStyle}
                                />

                                <input
                                    type="date"
                                    value={cabDate}
                                    min={today}
                                    onChange={(e) => setCabDate(e.target.value || today)}
                                    className="w-full h-11 px-3 rounded-xl border text-base font-medium outline-none"
                                    style={inputStyle}
                                />
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-2">
                                <div className="min-w-0">
                                    <label className={`block text-[11px] font-bold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                        Preferred Date
                                    </label>
                                    <input
                                        type="date"
                                        value={serviceDate}
                                        min={today}
                                        onChange={(e) => setServiceDate(e.target.value || today)}
                                        className="w-full h-11 px-2.5 rounded-xl border text-base font-medium outline-none"
                                        style={inputStyle}
                                    />
                                </div>
                                <div className="min-w-0">
                                    <label className={`block text-[11px] font-bold mb-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                        Guests
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="20"
                                        value={guests}
                                        onChange={(e) => setGuests(e.target.value)}
                                        className="w-full h-11 px-3 rounded-xl border text-base font-medium outline-none"
                                        style={inputStyle}
                                    />
                                </div>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={handleCheckAvailability}
                            className="mt-3 w-full h-11 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-1.5"
                        >
                            <span>{activeTab === 'bikes' ? 'Check Availability' : `View ${services.find((s) => s.slug === activeTab)?.label || 'Options'}`}</span>
                            <ArrowForwardIcon sx={{ fontSize: 17 }} />
                        </button>
                    </div>
                )}
            </section>

            {/* UNIFIED LIVE FLEET / SERVICE RESULTS */}
            <section id="mobile-live-fleet" className={`py-5 px-3.5 border-b ${isDark ? 'bg-[#0D1527] border-white/10' : 'bg-white border-slate-200'}`}>
                <div className="mb-3 flex items-center justify-between">
                    <div>
                        <p className={`text-[11px] font-extrabold uppercase tracking-wider ${isDark ? 'text-sky-400' : 'text-teal-700'}`}>
                            {activeTab === 'bikes' ? 'Live Fleet Availability' : `Live ${services.find((s) => s.slug === activeTab)?.label || 'Options'}`}
                        </p>
                        <h2 className={`text-lg font-extrabold ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                            {activeTab === 'bikes' ? `Bikes at ${activeBranch?.name || branchLabel}` : `${services.find((s) => s.slug === activeTab)?.label || 'Services'} in ${branchLabel}`}
                        </h2>
                    </div>
                    <Link
                        href={`/${branchSlug}/services/${activeTab}`}
                        className={`text-xs font-bold no-underline ${isDark ? 'text-sky-400' : 'text-teal-700'}`}
                    >
                        View All →
                    </Link>
                </div>

                {activeTab === 'bikes' ? (
                    <div className="flex flex-col gap-2.5">
                        {featuredBikes.map((bike) => {
                            const isAvailable = (bike.available_count || 0) > 0;
                            const rate = Math.round(bike.weekday_rate || bike.indicative_daily_rate || 0);
                            return (
                                <div key={`m-bike-${bike.id}`} className={`p-3 rounded-2xl border flex items-center gap-3 ${surfaceBg}`}>
                                    <img
                                        src={bike.image_url || '/images/bikes/honda-activa.webp'}
                                        alt={`${bike.brand} ${bike.name}`}
                                        loading="lazy"
                                        className="w-24 h-24 rounded-xl object-cover shrink-0"
                                    />
                                    <div className="flex-1 min-w-0">
                                        <span className={`inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-full ${isAvailable ? 'bg-emerald-500/15 text-emerald-600' : 'bg-rose-500/15 text-rose-500'}`}>
                                            {isAvailable ? `${bike.available_count} Available` : 'Check Dates'}
                                        </span>
                                        <h3 className={`text-sm font-extrabold truncate mt-1 ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                                            {bike.name}
                                        </h3>
                                        <p className={`text-[10px] font-semibold ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                                            2 Free Helmets · 0 Deposit
                                        </p>
                                        <div className="mt-1.5 flex items-center justify-between gap-2">
                                            <div>
                                                <span className={`text-sm font-black ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                                                    ₹{rate.toLocaleString('en-IN')}/d
                                                </span>
                                                <span className={`block text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                                    Incl. all taxes
                                                </span>
                                            </div>
                                            <Link
                                                href={buildBikeUrl(bike)}
                                                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold no-underline ${isDark ? 'bg-sky-400 text-slate-950' : 'bg-teal-700 text-white'}`}
                                            >
                                                Book This Bike
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="flex flex-col gap-2.5">
                        {matchingServiceItems.map((item) => (
                            <div key={`m-svc-${item.id}`} className={`p-3 rounded-2xl border flex items-center gap-3 ${surfaceBg}`}>
                                <img
                                    src={item.image_url || getServicePlaceholder(item.service_slug)}
                                    alt={item.name}
                                    loading="lazy"
                                    className="w-24 h-20 rounded-xl object-cover shrink-0"
                                />
                                <div className="flex-1 min-w-0">
                                    <p className={`text-[10px] font-bold uppercase ${isDark ? 'text-sky-400' : 'text-teal-700'}`}>
                                        {item.category || item.service_slug} · Available Now
                                    </p>
                                    <h3 className={`text-sm font-extrabold truncate ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                                        {item.name}
                                    </h3>
                                    <div className="mt-1.5 flex items-center justify-between gap-2">
                                        <div>
                                            <span className={`text-sm font-black ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                                                ₹{Number(item.price_base || 0).toLocaleString('en-IN')}
                                            </span>
                                            <span className={`block text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                                {item.price_unit} · Incl. all taxes
                                            </span>
                                        </div>
                                        <Link
                                            href={`/services/${item.service_slug}/${item.id}?store_id=${activeBranch?.id || ''}`}
                                            className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold no-underline ${isDark ? 'bg-sky-400 text-slate-950' : 'bg-teal-700 text-white'}`}
                                        >
                                            Book Now
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* HORIZONTAL SNAP-SCROLL: ALL SERVICES AT ACTIVE BRANCH */}
            <section className={`py-5 border-b ${isDark ? 'bg-[#0B1120] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                <div className="px-3.5 mb-3">
                    <p className={`text-[11px] font-extrabold uppercase tracking-wider ${isDark ? 'text-sky-400' : 'text-teal-700'}`}>
                        Branch Services
                    </p>
                    <h2 className={`text-lg font-extrabold ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                        All Services at {activeBranch?.name || branchLabel}
                    </h2>
                </div>

                <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 px-3.5 no-scrollbar">
                    {services.map((svc) => (
                        <Link
                            key={svc.slug}
                            href={svc.url}
                            className={`w-[220px] shrink-0 snap-start rounded-2xl border overflow-hidden no-underline flex flex-col justify-between ${surfaceBg}`}
                        >
                            <div>
                                <img
                                    src={svc.image_url || getServicePlaceholder(svc.slug)}
                                    alt={svc.label}
                                    loading="lazy"
                                    className="w-full h-28 object-cover"
                                    onError={(e) => {
                                        e.currentTarget.onerror = null;
                                        e.currentTarget.src = getServicePlaceholder(svc.slug);
                                    }}
                                />
                                <div className="p-3">
                                    <h3 className={`text-sm font-extrabold ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                                        {svc.label}
                                    </h3>
                                    <p className={`text-[11px] mt-1 line-clamp-2 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                                        {svc.description}
                                    </p>
                                </div>
                            </div>
                            <div className={`px-3 py-2 border-t flex items-center justify-between ${isDark ? 'border-white/10' : 'border-slate-100'}`}>
                                <span className={`text-xs font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                                    {svc.min_price ? `From ₹${Number(svc.min_price).toLocaleString('en-IN')}` : 'Available'}
                                </span>
                                <span className={`text-xs font-bold ${isDark ? 'text-sky-400' : 'text-teal-700'}`}>
                                    Explore →
                                </span>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>

            {/* 3-STEP TRUST STRIP + ACTIVE HUB CONTACT CARD */}
            <section className={`py-5 px-3.5 ${isDark ? 'bg-[#0B1120]' : 'bg-white'}`}>
                <div className={`p-3.5 rounded-2xl border mb-4 ${surfaceBg}`}>
                    <p className={`text-[11px] font-extrabold uppercase tracking-wider mb-2 ${isDark ? 'text-sky-400' : 'text-teal-700'}`}>
                        30-Second Hub Handover
                    </p>
                    <div className="grid grid-cols-3 gap-2 text-center">
                        <div className={`p-2 rounded-xl ${isDark ? 'bg-[#0B1120]' : 'bg-slate-50'}`}>
                            <p className={`text-xs font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>1. Book</p>
                            <p className={`text-[10px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Online in 30s</p>
                        </div>
                        <div className={`p-2 rounded-xl ${isDark ? 'bg-[#0B1120]' : 'bg-slate-50'}`}>
                            <p className={`text-xs font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>2. QR Pass</p>
                            <p className={`text-[10px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Instant ticket</p>
                        </div>
                        <div className={`p-2 rounded-xl ${isDark ? 'bg-[#0B1120]' : 'bg-slate-50'}`}>
                            <p className={`text-xs font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>3. Show DL</p>
                            <p className={`text-[10px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Original at hub</p>
                        </div>
                    </div>
                </div>

                {/* Active Hub Contact Card */}
                <div className={`p-4 rounded-2xl border ${surfaceBg}`}>
                    <p className={`text-[11px] font-extrabold uppercase tracking-wider ${isDark ? 'text-sky-400' : 'text-teal-700'}`}>
                        Active Operational Hub
                    </p>
                    <h3 className={`text-base font-extrabold mt-0.5 ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                        {activeBranch?.name || `${branchLabel} Hub`}
                    </h3>
                    <p className={`text-xs mt-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                        {[activeBranch?.address_line, activeBranch?.city, activeBranch?.state, activeBranch?.pincode].filter(Boolean).join(', ')}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                        <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold border no-underline ${isDark ? 'border-white/15 text-slate-100' : 'border-slate-300 text-slate-800'}`}
                        >
                            <DirectionsIcon sx={{ fontSize: 15 }} />
                            <span>Directions ↗</span>
                        </a>
                        <a
                            href={`tel:${activeBranch?.phone || '+918660989586'}`}
                            className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold border no-underline ${isDark ? 'border-white/15 text-slate-100' : 'border-slate-300 text-slate-800'}`}
                        >
                            <PhoneIcon sx={{ fontSize: 15 }} />
                            <span>Call</span>
                        </a>
                        <a
                            href={`https://wa.me/${whatsappDigits}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white no-underline"
                        >
                            <WhatsAppIcon sx={{ fontSize: 15 }} />
                            <span>WhatsApp</span>
                        </a>
                    </div>
                </div>
            </section>
        </MobileAppLayout>
    );
}
