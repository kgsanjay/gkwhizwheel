import React, { useState, useMemo, useEffect } from 'react';
import { Link, router } from '@inertiajs/react';
import PhoneIcon from '@mui/icons-material/Phone';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import DirectionsIcon from '@mui/icons-material/Directions';

import MobileAppLayout from '../Layouts/MobileAppLayout';
import PageHead from '../Components/SEO/PageHead';
import UnifiedServiceSearchMobile from '../Components/Search/UnifiedServiceSearchMobile';
import { useColorMode } from '../theme/ColorModeContext';
import { getIstDate } from '../utils/istDate';
import { getServicePlaceholder } from '../utils/placeholder';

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

    const branchLabel = activeBranch?.city || activeBranch?.name || branches?.[0]?.city || branches?.[0]?.name || 'Our Hub';
    const branchSlug = activeBranch?.slug || branches?.[0]?.slug || '';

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
    const [returnPointId, setReturnPointId] = useState(branchPickupPoints[0]?.id || '');
    const [pickupDate, setPickupDate] = useState(filters.start_date || today);
    const [returnDate, setReturnDate] = useState(filters.end_date || tomorrow);
    const [pickupTime, setPickupTime] = useState(filters.pickup_time || '09:00');
    const [returnTime, setReturnTime] = useState(filters.return_time || '08:00');

    useEffect(() => {
        setPickupPointId(branchPickupPoints[0]?.id || '');
        setReturnPointId(branchPickupPoints[0]?.id || '');
    }, [branchPickupPoints]);

    const [cabTripType, setCabTripType] = useState('local');
    const [cabPickupLocation, setCabPickupLocation] = useState(`${branchLabel} Hub`);
    const [cabDropLocation, setCabDropLocation] = useState('');
    const [cabPickupDate, setCabPickupDate] = useState(today);
    const [cabPickupTime, setCabPickupTime] = useState('09:00');

    useEffect(() => {
        setCabPickupLocation(`${branchLabel} Hub`);
    }, [branchLabel]);

    const [serviceDate, setServiceDate] = useState(today);
    const [serviceEndDate, setServiceEndDate] = useState(tomorrow);
    const [guests, setGuests] = useState('2');
    const [stayType, setStayType] = useState('all');
    const [timeSlot, setTimeSlot] = useState('morning');
    const [searchQuery, setSearchQuery] = useState('');

    const handlePickupDateChange = (nextDate) => {
        if (!nextDate) return;
        const clamped = nextDate < today ? today : nextDate;
        setPickupDate(clamped);
        if (!returnDate || returnDate < clamped) {
            setReturnDate(clamped);
        }
    };

    const handleReturnDateChange = (nextDate) => {
        if (!nextDate) return;
        const minReturn = pickupDate || today;
        setReturnDate(nextDate < minReturn ? minReturn : nextDate);
    };

    const rentalDuration = useMemo(() => {
        const start = new Date(`${pickupDate}T${pickupTime}`);
        const end = new Date(`${returnDate}T${returnTime}`);
        const diffMs = end - start;
        if (diffMs <= 0) return { label: '1 Day (Min)' };
        const hours = Math.ceil(diffMs / 3600000);
        const days = Math.max(1, Math.ceil(hours / 24));
        return { label: `${days} Day${days > 1 ? 's' : ''} (${hours}h)` };
    }, [pickupDate, returnDate, pickupTime, returnTime]);

    const totalLocationFee = useMemo(() => {
        const p = branchPickupPoints.find((pt) => String(pt.id) === String(pickupPointId));
        const r = branchPickupPoints.find((pt) => String(pt.id) === String(returnPointId));
        return Number(p?.delivery_fee || p?.pickup_fee || 0) + Number(r?.return_fee || 0);
    }, [branchPickupPoints, pickupPointId, returnPointId]);

    const handleBranchSwitch = (targetBranch) => {
        if (!targetBranch || targetBranch.slug === branchSlug) return;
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

    const handleSearchSubmit = () => {
        if (activeTab === 'bikes') {
            const params = {
                start_date: pickupDate || today,
                end_date: returnDate && returnDate >= (pickupDate || today) ? returnDate : (pickupDate || today),
                pickup_time: pickupTime,
                return_time: returnTime,
            };
            if (pickupPointId) params.pickup_point_id = pickupPointId;
            if (returnPointId) params.return_point_id = returnPointId;
            router.get(`/${branchSlug}/services/bikes`, params);
            return;
        }
        if (activeTab === 'cabs') {
            const params = {
                trip_type: cabTripType,
                pickup: cabPickupLocation || `${branchLabel} Hub`,
                start_date: cabPickupDate || today,
                date: cabPickupDate || today,
                pickup_time: cabPickupTime,
                time: cabPickupTime,
            };
            if (cabDropLocation) params.drop = cabDropLocation;
            router.get(`/${branchSlug}/services/cabs`, params);
            return;
        }
        if (activeTab === 'homestays' || activeTab === 'rooms') {
            router.get(`/${branchSlug}/services/${activeTab}`, {
                start_date: serviceDate || today,
                end_date: serviceEndDate || serviceDate || today,
                check_in: serviceDate || today,
                check_out: serviceEndDate || serviceDate || today,
                guests: guests || '2',
                room_type: stayType || 'all',
                stay_type: stayType || 'all',
            });
            return;
        }
        router.get(`/${branchSlug}/services/${activeTab}`, {
            start_date: serviceDate || today,
            date: serviceDate || today,
            time_slot: timeSlot || 'morning',
            slot: timeSlot || 'morning',
            guests: guests || '2',
        });
    };

    const whatsappDigits = (activeBranch?.whatsapp_number || activeBranch?.whatsapp || activeBranch?.phone || '918660989586').replace(/\D/g, '');
    const mapsUrl = activeBranch?.google_maps_url
        || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${activeBranch?.name || branchLabel} ${activeBranch?.address_line || ''}`)}`;

    const destinations = useMemo(() => {
        if (branchSlug.includes('murudeshwar')) {
            return [
                {
                    name: 'Netrani Island Coral Reef',
                    tag: 'Scuba & Snorkeling',
                    distance: '19 km offshore',
                    image: '/images/services/netrani_scuba_dive.webp',
                    href: `/${branchSlug}/services/scuba`,
                },
                {
                    name: 'Murudeshwar Temple & Beach',
                    tag: 'Heritage & Coast',
                    distance: '1 km from Hub',
                    image: '/images/explore/murudeshwar/murudeshwar-temple.webp',
                    href: '/explore/murudeshwar',
                },
            ];
        }
        if (branchSlug.includes('honnavar')) {
            return [
                {
                    name: 'Sharavathi Backwater & Mangroves',
                    tag: 'Backwater Cruise',
                    distance: '3 km from Hub',
                    image: '/images/explore/honnavar/sharavathi-backwater.webp',
                    href: `/${branchSlug}/services/boating`,
                },
                {
                    name: 'Eco Beach (Kasarkod)',
                    tag: 'Blue Flag Beach',
                    distance: '4 km from Hub',
                    image: '/images/explore/honnavar/eco-beach.webp',
                    href: '/explore/honnavar/eco-beach',
                },
            ];
        }
        return [
            {
                name: `${branchLabel} Coastal Trails`,
                tag: 'Scenic Ride',
                distance: 'Near Hub',
                image: '/images/explore/honnavar/eco-beach.webp',
                href: branchSlug ? `/${branchSlug}/services/bikes` : '/services/bikes',
            },
            {
                name: `${branchLabel} Local Highlights`,
                tag: 'Culture & Coast',
                distance: 'Local Spots',
                image: '/images/explore/murudeshwar/murudeshwar-temple.webp',
                href: '/explore',
            },
        ];
    }, [branchSlug, branchLabel]);

    const surfaceBg = isDark ? 'bg-[#131D2F] border-white/10 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

    return (
        <MobileAppLayout fullWidth compactMobileFooter>
            <PageHead
                title={`GK WhizWheel ${branchLabel} | Rentals, Cabs & Coastal Travel`}
                description={`Book verified ${services.map((s) => s.label).join(', ')} in ${branchLabel} with instant QR pass.`}
            />

            {/* COMPACT COASTAL HERO + SHARED UNIFIED SERVICE SEARCH */}
            <section className={`px-3.5 pt-3.5 pb-4 border-b ${isDark ? 'bg-[#0B1120] border-white/10' : 'bg-gradient-to-b from-amber-50/60 via-white to-slate-50/40 border-slate-200'}`}>
                <div>
                    <p className={`m-0 text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-teal-400' : 'text-teal-700'}`}>
                        {branchLabel} Hub · {activeBranch?.operating_hours_label || 'Open 24/7'}
                    </p>
                    <h1 className={`mt-1 mb-0 text-[21px] font-extrabold tracking-tight leading-snug ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                        Explore {branchLabel} on Your Terms
                    </h1>
                    <p className={`text-xs mt-1 mb-3 ${isDark ? 'text-slate-300' : 'text-slate-600'} font-medium`}>
                        ✓ Instant QR Pass · ✓ Original DL at Hub · ✓ Incl. All Taxes
                    </p>

                    <UnifiedServiceSearchMobile
                    activeBranch={activeBranch}
                    branches={branches}
                    activeServiceSlug={activeTab}
                    onSelectService={(slug) => setActiveTab(slug)}
                    onSelectBranch={handleBranchSwitch}
                    showServiceTabs={true}
                    showBranchSelector={true}
                    pickupPoints={branchPickupPoints}
                    selectedPickupPointId={pickupPointId}
                    setSelectedPickupPointId={setPickupPointId}
                    selectedReturnPointId={returnPointId}
                    setSelectedReturnPointId={setReturnPointId}
                    pickupDate={pickupDate}
                    onPickupDateChange={handlePickupDateChange}
                    returnDate={returnDate}
                    onReturnDateChange={handleReturnDateChange}
                    pickupTime={pickupTime}
                    setPickupTime={setPickupTime}
                    returnTime={returnTime}
                    setReturnTime={setReturnTime}
                    rentalDuration={rentalDuration}
                    totalLocationFee={totalLocationFee}
                    cabTripType={cabTripType}
                    setCabTripType={setCabTripType}
                    cabPickupLocation={cabPickupLocation}
                    setCabPickupLocation={setCabPickupLocation}
                    cabDropLocation={cabDropLocation}
                    setCabDropLocation={setCabDropLocation}
                    cabPickupDate={cabPickupDate}
                    setCabPickupDate={setCabPickupDate}
                    cabPickupTime={cabPickupTime}
                    setCabPickupTime={setCabPickupTime}
                    serviceDate={serviceDate}
                    setServiceDate={setServiceDate}
                    serviceEndDate={serviceEndDate}
                    setServiceEndDate={setServiceEndDate}
                    guests={guests}
                    setGuests={setGuests}
                    stayType={stayType}
                    setStayType={setStayType}
                    timeSlot={timeSlot}
                    setTimeSlot={setTimeSlot}
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    onSubmit={handleSearchSubmit}
                />
                </div>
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
                            href={`/${branchSlug}/services/${svc.slug}`}
                            className={`w-[235px] shrink-0 snap-start rounded-2xl border overflow-hidden no-underline flex flex-col justify-between ${surfaceBg}`}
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
                            <div className={`px-3 py-2 border-t flex items-center justify-between gap-2 ${isDark ? 'border-white/10' : 'border-slate-100'}`}>
                                <span className={`text-xs font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                                    {svc.min_price ? `From ₹${Number(svc.min_price).toLocaleString('en-IN')}` : 'Available'}
                                </span>
                                <span className={`text-[11px] font-bold ${isDark ? 'text-sky-400' : 'text-teal-700'}`}>
                                    Check Rates →
                                </span>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>

            {/* 3-STEP TRUST STRIP + EXPLORE + ACTIVE HUB CONTACT CARD */}
            <section className={`py-5 px-3.5 ${isDark ? 'bg-[#0B1120]' : 'bg-white'}`}>
                <div className={`p-3.5 rounded-2xl border mb-4 ${surfaceBg}`}>
                    <p className={`text-[11px] font-extrabold uppercase tracking-wider mb-2 ${isDark ? 'text-sky-400' : 'text-teal-700'}`}>
                        From Booking to Ride in 3 Simple Steps
                    </p>
                    <div className="grid grid-cols-3 gap-2 text-center">
                        <div className={`p-2 rounded-xl ${isDark ? 'bg-[#0B1120]' : 'bg-slate-50'}`}>
                            <p className={`text-xs font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>1. Search</p>
                            <p className={`text-[10px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Pick dates</p>
                        </div>
                        <div className={`p-2 rounded-xl ${isDark ? 'bg-[#0B1120]' : 'bg-slate-50'}`}>
                            <p className={`text-xs font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>2. QR Pass</p>
                            <p className={`text-[10px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>₹100 token · ₹0 dep</p>
                        </div>
                        <div className={`p-2 rounded-xl ${isDark ? 'bg-[#0B1120]' : 'bg-slate-50'}`}>
                            <p className={`text-xs font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>3. Show DL</p>
                            <p className={`text-[10px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>At {branchLabel} Hub</p>
                        </div>
                    </div>
                </div>

                {/* Explore Around Active Branch */}
                <div className="mb-4">
                    <h2 className={`text-base font-extrabold mb-2.5 ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                        Explore Around {branchLabel}
                    </h2>
                    <div className="grid grid-cols-2 gap-2.5">
                        {destinations.map((dest) => (
                            <Link
                                key={dest.name}
                                href={dest.href}
                                className={`rounded-2xl border overflow-hidden no-underline ${surfaceBg}`}
                            >
                                <img src={dest.image} alt={dest.name} loading="lazy" className="w-full h-24 object-cover" />
                                <div className="p-2.5">
                                    <p className="text-[10px] font-bold text-amber-500">{dest.tag}</p>
                                    <p className={`text-xs font-extrabold mt-0.5 line-clamp-1 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                                        {dest.name}
                                    </p>
                                    <p className={`text-[10px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{dest.distance}</p>
                                </div>
                            </Link>
                        ))}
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
