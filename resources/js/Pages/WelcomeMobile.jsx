import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import PhoneIcon from '@mui/icons-material/Phone';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import DirectionsIcon from '@mui/icons-material/Directions';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

import MobileAppLayout from '../Layouts/MobileAppLayout';
import PageHead from '../Components/SEO/PageHead';
import UnifiedServiceSearchMobile from '../Components/Search/UnifiedServiceSearchMobile';
import HeroLedTailLightBackdrop from '../Components/Home/HeroLedTailLightBackdrop';
import ServiceOverviewCardMobile from '../Components/Home/ServiceOverviewCardMobile';
import { useColorMode } from '../theme/ColorModeContext';
import { getIstDate } from '../utils/istDate';
import { getServicePlaceholder } from '../utils/placeholder';
import { withViewTransition } from '../utils/viewTransition';
import { getBranchCityName, formatBranchAddress } from '../utils/branchAddress';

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
    const [brakeFlare, setBrakeFlare] = useState(false);
    const { site_settings: siteSettings = {} } = usePage().props;

    const fallbackBranch = activeBranch || branches?.[0] || {};
    const branchLabel = getBranchCityName(fallbackBranch, 'Our');
    const branchSlug = activeBranch?.slug || branches?.[0]?.slug || '';

    const services = useMemo(() => (
        Array.isArray(branchServices) && branchServices.length > 0
            ? branchServices
            : (Array.isArray(activeBranch?.enabled_services) ? activeBranch.enabled_services : [])
    ), [branchServices, activeBranch]);

    const [activeTab, setActiveTab] = useState(services[0]?.slug || 'bikes');
    const [heroSlideIdx, setHeroSlideIdx] = useState(0);
    const touchStartXRef = useRef(null);

    useEffect(() => {
        if (services.length > 0 && !services.some((s) => s.slug === activeTab)) {
            setActiveTab(services[0].slug);
        }
    }, [services, activeTab]);

    useEffect(() => {
        setHeroSlideIdx(0);
    }, [branchSlug]);

    useEffect(() => {
        if (services.length <= 1) return undefined;
        const timer = setInterval(() => {
            setHeroSlideIdx((prev) => (prev + 1) % services.length);
        }, 4500);
        return () => clearInterval(timer);
    }, [services.length]);

    const today = getIstDate(0);
    const tomorrow = getIstDate(1);
    const dayAfterTomorrow = getIstDate(2);

    const branchPickupPoints = useMemo(
        () => pickupPoints.filter((p) => !activeBranch?.id || Number(p.store_id) === Number(activeBranch.id)),
        [pickupPoints, activeBranch?.id]
    );
    const [pickupPointId, setPickupPointId] = useState(branchPickupPoints[0]?.id || '');
    const [returnPointId, setReturnPointId] = useState(branchPickupPoints[0]?.id || '');
    const [customPickupLocation, setCustomPickupLocation] = useState('');
    const [customPickupMapsUrl, setCustomPickupMapsUrl] = useState('');
    const [customDropLocation, setCustomDropLocation] = useState('');
    const [customDropMapsUrl, setCustomDropMapsUrl] = useState('');
    const [pickupDate, setPickupDate] = useState(filters.start_date || tomorrow);
    const [returnDate, setReturnDate] = useState(filters.end_date || dayAfterTomorrow);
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
    const [openFaqIndex, setOpenFaqIndex] = useState(0);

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
        withViewTransition(() => {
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
        });
    };

    const handleSearchSubmit = () => {
        withViewTransition(() => {
            if (activeTab === 'bikes') {
                const params = {
                    start_date: pickupDate || today,
                    end_date: returnDate && returnDate >= (pickupDate || today) ? returnDate : (pickupDate || today),
                    pickup_time: pickupTime,
                    return_time: returnTime,
                };
                if (pickupPointId) params.pickup_point_id = pickupPointId;
                if (returnPointId) params.return_point_id = returnPointId;
                if (customPickupLocation.trim()) params.custom_pickup_location = customPickupLocation.trim();
                if (customPickupMapsUrl.trim()) params.custom_pickup_maps_url = customPickupMapsUrl.trim();
                if (customDropLocation.trim()) params.custom_drop_location = customDropLocation.trim();
                if (customDropMapsUrl.trim()) params.custom_drop_maps_url = customDropMapsUrl.trim();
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
        });
    };

    const branchPhone = activeBranch?.phone || siteSettings.primary_phone || '';
    const whatsappDigits = (activeBranch?.whatsapp_number || activeBranch?.whatsapp || activeBranch?.phone || siteSettings.whatsapp_number || '').replace(/\D/g, '');
    const branchDisplayHub = `${branchLabel} Hub`;
    const branchAddress = formatBranchAddress(activeBranch, branchLabel);
    const mapsUrl = activeBranch?.google_maps_url
        || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${branchDisplayHub} ${branchAddress}`)}`;
    const hasMapTarget = Boolean(
        (Number.isFinite(Number(activeBranch?.latitude)) && Number(activeBranch?.latitude) !== 0 && Number.isFinite(Number(activeBranch?.longitude)) && Number(activeBranch?.longitude) !== 0)
        || branchAddress
    );
    const mapEmbedQuery = (Number.isFinite(Number(activeBranch?.latitude)) && Number(activeBranch?.latitude) !== 0 && Number.isFinite(Number(activeBranch?.longitude)) && Number(activeBranch?.longitude) !== 0)
        ? `${activeBranch.latitude},${activeBranch.longitude}`
        : `${branchDisplayHub}, ${branchAddress}`;
    const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(mapEmbedQuery)}&z=15&output=embed`;
    const branchEmail = activeBranch?.email || siteSettings.support_email || '';

    const destinations = useMemo(() => {
        if (branchSlug.includes('murudeshwar')) {
            return [
                {
                    name: 'Netrani Island Coral Reef',
                    tag: 'Scuba & Snorkeling',
                    distance: '19 km',
                    desc: 'PADI certified coral reef dives and crystal-clear snorkeling offshore.',
                    image: '/images/services/netrani_scuba_dive.webp',
                },
                {
                    name: 'Murudeshwar Temple & Beach',
                    tag: 'Heritage & Coast',
                    distance: '1 km',
                    desc: 'Iconic 20-storey Raja Gopura, Shiva statue, and sunset promenade.',
                    image: '/images/places/murudeshwar_temple.webp',
                },
                {
                    name: 'Idagunji Mahaganapathi Temple',
                    tag: 'Heritage & Pilgrimage',
                    distance: '12 km',
                    desc: 'Renowned coastal Ganesha temple amidst lush green hills.',
                    image: '/images/places/idagunji_temple.webp',
                },
            ];
        }
        if (branchSlug.includes('honnavar')) {
            return [
                {
                    name: 'Sharavathi Backwater & Mangroves',
                    tag: 'Backwater Cruise',
                    distance: '3 km',
                    desc: 'Serene river island cruises and golden-hour mangrove boardwalk trails.',
                    image: '/images/explore/honnavar/sharavathi-backwater.webp',
                },
                {
                    name: 'Eco Beach (Kasarkod)',
                    tag: 'Blue Flag Beach',
                    distance: '4 km',
                    desc: 'Pristine Blue Flag shoreline where the Sharavathi meets the sea.',
                    image: '/images/explore/honnavar/eco-beach.webp',
                },
                {
                    name: 'Apsarakonda Falls & Beach',
                    tag: 'Nature & Sea',
                    distance: '7 km',
                    desc: 'Coastal waterfall, cliff garden, and peaceful Arabian Sea cove.',
                    image: '/images/explore/honnavar/apsarakonda-falls.webp',
                },
            ];
        }
        return [
            {
                name: `${branchLabel} Coastal Trails`,
                tag: 'Scenic Ride',
                distance: '2 km',
                desc: `Explore beaches and coastal highways starting from ${branchDisplayHub}.`,
                image: '/images/explore/honnavar/eco-beach.webp',
            },
            {
                name: `${branchLabel} Local Highlights`,
                tag: 'Culture & Coast',
                distance: '5 km',
                desc: `Discover iconic temples, forts, and coastal cuisine around ${branchLabel}.`,
                image: '/images/explore/murudeshwar/murudeshwar-temple.webp',
            },
        ];
    }, [branchSlug, branchLabel, branchDisplayHub]);

    const faqs = useMemo(() => [
        {
            q: `Where is ${branchDisplayHub} located & what are the timings?`,
            a: `Located at ${branchAddress || `${branchLabel}, Coastal Karnataka`}, open ${activeBranch?.operating_hours_label || 'Open 24/7'}.`,
        },
        {
            q: 'What documents are required at pickup?',
            a: 'Bring your original physical Driving Licence (1 per rider for group bookings) and a govt ID for 30-second verification at the hub.',
        },
        {
            q: 'Is there any security deposit or hidden tax?',
            a: '₹0 Security Deposit on standard online bookings. All displayed rates include applicable taxes.',
        },
        {
            q: 'Can we book multiple bikes or combine cabs & stays?',
            a: 'Yes! Use the + / - stepper on the Bikes page for group bookings, or book cabs, stays, boating, and scuba directly.',
        },
        {
            q: 'What is the fuel, helmet & cancellation policy?',
            a: 'Includes 1 complimentary ISI helmet (extra pillion helmet available at pickup) and level-to-level fuel. Full refund on cancellations up to 12 hours before pickup.',
        },
    ], [branchDisplayHub, branchAddress, branchLabel, activeBranch?.operating_hours_label]);

    const surfaceBg = isDark ? 'bg-[#131D2F] border-white/10 text-slate-100' : 'bg-white border-slate-200 text-slate-900';

    return (
        <MobileAppLayout fullWidth compactMobileFooter>
            <PageHead
                title={`GK WhizWheel ${branchLabel} | Rentals, Cabs & Coastal Travel`}
                description={`Book verified ${services.map((s) => s.label).join(', ')} in ${branchLabel} with instant QR pass.`}
            />

            {/* COMPACT COASTAL HERO + SHOWCASE CARD + SHARED UNIFIED SERVICE SEARCH */}
            <section className={`relative overflow-hidden px-3.5 pt-3.5 pb-4 border-b ${isDark ? 'bg-[#0B1120] border-white/10' : 'bg-gradient-to-b from-amber-50/60 via-white to-slate-50/40 border-slate-200'}`}>
                <HeroLedTailLightBackdrop isDark={isDark} compact />
                <div className="relative z-10">
                    {/* Top Pill Row */}
                    <div className="flex items-center flex-wrap gap-1.5 mb-2">
                        <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                                isDark
                                    ? 'bg-teal-950/60 text-teal-300 border-teal-500/30'
                                    : 'bg-teal-50 text-teal-800 border-teal-200/80'
                            }`}
                        >
                            {activeBranch?.operating_hours_label || 'Open 24/7'} · {branchDisplayHub}
                        </span>
                    </div>

                    {/* Signature Two-Tone Headline */}
                    <h1 className={`m-0 text-[24px] font-extrabold tracking-tight leading-[1.15] balance-text ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                        Explore Coastal Karnataka
                        <span className={`block mt-0.5 ${isDark ? 'text-teal-400' : 'text-teal-700'}`}>
                            Rides, Stays &amp; Experiences.
                        </span>
                    </h1>

                    {/* Crisp 1-to-2 Line Subtitle */}
                    <p className={`m-0 mt-1.5 mb-3 text-xs leading-relaxed line-clamp-2 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                        Verified bikes, AC cabs, homestays &amp; boating in {branchLabel} — instant QR pass, zero hidden fees.
                    </p>

                    {/* Compact aspect-[16/9] Interactive Service Showcase Card */}
                    {services.length > 0 && (() => {
                        const safeIdx = heroSlideIdx % services.length;
                        const slide = services[safeIdx] || services[0];
                        const slideImage = slide.slug === 'scuba'
                            ? (slide.image_url && !slide.image_url.includes('placeholder') ? slide.image_url : '/images/services/netrani_scuba_dive.webp')
                            : (slide.image_url || slide.cover_image || getServicePlaceholder(slide.slug));
                        const slideRate = slide.min_price
                            ? `From ₹${Number(slide.min_price).toLocaleString('en-IN')} / ${String(slide.price_unit || 'booking').replace(/^per[_\s]+/i, '')}`
                            : 'Instant Booking';

                        return (
                            <div
                                className={`mb-3.5 aspect-[16/9] rounded-2xl overflow-hidden relative shadow-sm border ${
                                    isDark ? 'border-white/10 bg-slate-900' : 'border-slate-200/80 bg-slate-900'
                                }`}
                                onTouchStart={(e) => {
                                    touchStartXRef.current = e.touches?.[0]?.clientX ?? null;
                                }}
                                onTouchEnd={(e) => {
                                    const startX = touchStartXRef.current;
                                    const endX = e.changedTouches?.[0]?.clientX ?? null;
                                    touchStartXRef.current = null;
                                    if (startX === null || endX === null || services.length <= 1) return;
                                    const delta = endX - startX;
                                    if (delta < -40) {
                                        setHeroSlideIdx((prev) => (prev + 1) % services.length);
                                    } else if (delta > 40) {
                                        setHeroSlideIdx((prev) => (prev - 1 + services.length) % services.length);
                                    }
                                }}
                            >
                                <div
                                    aria-hidden="true"
                                    className={`absolute top-0 inset-x-0 z-10 h-[3px] rounded-full ww-led-strip ${brakeFlare ? 'ww-led-brake-flare' : ''}`}
                                />
                                <img
                                    src={slideImage}
                                    alt={slide.label}
                                    fetchPriority="high"
                                    decoding="async"
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                        e.currentTarget.onerror = null;
                                        e.currentTarget.src = getServicePlaceholder(slide.slug);
                                    }}
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/30 to-transparent" />
                                <div className="absolute inset-x-0 bottom-0 p-3.5 flex items-end justify-between gap-2">
                                    <div className="min-w-0">
                                        <p className="m-0 text-base font-extrabold text-white truncate leading-tight">
                                            {slide.label}
                                        </p>
                                        <p className="m-0 mt-0.5 text-[11px] font-bold text-amber-300">
                                            {slideRate}
                                        </p>
                                        {services.length > 1 && (
                                            <div className="flex items-center gap-1.5 mt-2">
                                                {services.map((s, idx) => (
                                                    <button
                                                        key={s.slug}
                                                        type="button"
                                                        aria-label={`Show ${s.label}`}
                                                        onClick={() => setHeroSlideIdx(idx)}
                                                        className={`h-1.5 rounded-full border-0 p-0 cursor-pointer transition-all ${
                                                            idx === safeIdx ? 'w-4 bg-amber-400' : 'w-1.5 bg-white/45'
                                                        }`}
                                                    />
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <Link
                                        href={`/${branchSlug}/services/${slide.slug}`}
                                        onMouseEnter={() => setBrakeFlare(true)}
                                        onMouseLeave={() => setBrakeFlare(false)}
                                        onFocus={() => setBrakeFlare(true)}
                                        onBlur={() => setBrakeFlare(false)}
                                        className="shrink-0 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold no-underline shadow-sm"
                                    >
                                        Book Now →
                                    </Link>
                                </div>
                            </div>
                        );
                    })()}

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
                    customPickupLocation={customPickupLocation}
                    setCustomPickupLocation={setCustomPickupLocation}
                    customPickupMapsUrl={customPickupMapsUrl}
                    setCustomPickupMapsUrl={setCustomPickupMapsUrl}
                    customDropLocation={customDropLocation}
                    setCustomDropLocation={setCustomDropLocation}
                    customDropMapsUrl={customDropMapsUrl}
                    setCustomDropMapsUrl={setCustomDropMapsUrl}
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

                    {/* Single-Row Horizontal Trust Strip */}
                    <div className={`mt-3 flex items-center justify-center gap-2 text-[11px] font-bold whitespace-nowrap overflow-x-auto no-scrollbar ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                        <span>✓ ₹0 Security Deposit</span>
                        <span className="opacity-40">·</span>
                        <span>✓ Instant QR Pass</span>
                        <span className="opacity-40">·</span>
                        <span>✓ Original DL at Hub</span>
                    </div>
                </div>
            </section>

            {/* COMPACT NATIVE-APP CARDS: ALL SERVICES AT ACTIVE BRANCH */}
            <section className={`py-5 border-b ${isDark ? 'bg-[#0B1120] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                <div className="px-3.5 mb-3">
                    <p className={`text-[11px] font-extrabold uppercase tracking-wider ${isDark ? 'text-sky-400' : 'text-teal-700'}`}>
                        Branch Services
                    </p>
                    <h2 className={`text-lg font-extrabold ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                        All Services at {branchDisplayHub}
                    </h2>
                </div>

                <div className="flex flex-col gap-2.5 px-3.5">
                    {services.map((svc) => (
                        <ServiceOverviewCardMobile
                            key={svc.slug}
                            service={svc}
                            branchSlug={branchSlug}
                            isDark={isDark}
                        />
                    ))}
                </div>
            </section>

            {/* 3-STEP TRUST STRIP + EXPLORE + ACTIVE HUB CONTACT CARD */}
            <section className={`py-5 px-3.5 ${isDark ? 'bg-[#0B1120]' : 'bg-white'}`}>
                <div className={`p-3.5 rounded-2xl border mb-4 ${surfaceBg}`}>
                    <p className={`text-[11px] font-extrabold uppercase tracking-wider mb-2.5 ${isDark ? 'text-sky-400' : 'text-teal-700'}`}>
                        From Booking to Ride in 3 Simple Steps
                    </p>
                    <div className="flex flex-col gap-2.5">
                        {[
                            {
                                num: '1',
                                title: '1. Search & Pick Dates',
                                sub: `Choose your pickup point & dates at ${branchDisplayHub}`,
                            },
                            {
                                num: '2',
                                title: '2. Instant QR Pass (₹100 Token · ₹0 Deposit)',
                                sub: 'Confirm online in seconds with zero security deposit',
                            },
                            {
                                num: '3',
                                title: `3. Show Original Driving Licence at ${branchDisplayHub}`,
                                sub: '30-second verification & instant key handover',
                            },
                        ].map((step) => (
                            <div
                                key={step.num}
                                className={`flex items-start gap-2.5 p-2.5 rounded-xl ${isDark ? 'bg-[#0B1120]' : 'bg-slate-50'}`}
                            >
                                <span
                                    className={`w-6 h-6 rounded-full text-xs font-black flex items-center justify-center shrink-0 mt-0.5 ${
                                        isDark ? 'bg-sky-400/20 text-sky-300' : 'bg-teal-100 text-teal-800'
                                    }`}
                                >
                                    {step.num}
                                </span>
                                <div className="min-w-0">
                                    <p className={`m-0 text-xs font-extrabold leading-snug ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                                        {step.title}
                                    </p>
                                    <p className={`m-0 mt-0.5 text-[11px] truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                        {step.sub}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Explore Around Active Branch (Horizontal Snap-Scroll Carousel) */}
                <div className="mb-5">
                    <div className="flex items-center justify-between mb-2.5">
                        <h2 className={`m-0 text-base font-extrabold ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                            Explore Around {branchLabel}
                        </h2>
                        <Link href={`/${branchSlug}/services/bikes`} className={`text-xs font-bold no-underline ${isDark ? 'text-sky-400' : 'text-teal-700'}`}>
                            View All →
                        </Link>
                    </div>
                    <div className="-mx-3.5 px-3.5 flex gap-3.5 overflow-x-auto snap-x snap-mandatory no-scrollbar scroll-pl-3.5">
                        {destinations.map((dest) => (
                            <Link
                                key={dest.name}
                                href={`/${branchSlug}/services/bikes`}
                                className={`w-[72vw] max-w-[272px] shrink-0 snap-start rounded-2xl border shadow-xs overflow-hidden flex flex-col no-underline ${
                                    isDark ? 'bg-[#131D2F] border-white/10 text-slate-100' : 'bg-white border-slate-200/90 text-slate-900'
                                }`}
                            >
                                <div className={`aspect-[4/3] w-full overflow-hidden relative ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                                    <img
                                        src={dest.image}
                                        alt={dest.name}
                                        loading="lazy"
                                        className="object-cover w-full h-full"
                                        onError={(e) => {
                                            e.currentTarget.onerror = null;
                                            e.currentTarget.src = '/images/explore/honnavar/eco-beach.webp';
                                        }}
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent" />
                                    <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[10px] font-bold text-white bg-slate-950/65 backdrop-blur-md border border-white/15">
                                        {dest.distance} away
                                    </span>
                                </div>
                                <div className="p-3.5 flex-1 flex flex-col justify-between">
                                    <div>
                                        <p className={`m-0 text-sm font-extrabold line-clamp-1 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                                            {dest.name}
                                        </p>
                                        <p className={`m-0 mt-1 text-xs line-clamp-2 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                                            {dest.desc}
                                        </p>
                                    </div>
                                    <span className={`inline-block mt-2.5 text-xs font-bold ${isDark ? 'text-sky-400' : 'text-teal-700'}`}>
                                        Plan Ride Here →
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>

                {/* Quick Answers Accordion */}
                <div className="mb-5">
                    <p className={`m-0 text-[10px] font-extrabold uppercase tracking-wider ${isDark ? 'text-sky-400' : 'text-teal-700'}`}>
                        Frequently Asked Questions
                    </p>
                    <h2 className={`m-0 mt-0.5 mb-2.5 text-base font-extrabold ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                        Quick Answers for {branchDisplayHub}
                    </h2>
                    <div className="space-y-2">
                        {faqs.map((faq, idx) => {
                            const isOpen = openFaqIndex === idx;
                            return (
                                <div key={faq.q} className={`rounded-2xl border overflow-hidden ${surfaceBg}`}>
                                    <button
                                        type="button"
                                        onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                                        className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left bg-transparent border-0"
                                    >
                                        <span className={`text-xs font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                                            {faq.q}
                                        </span>
                                        <ExpandMoreIcon
                                            sx={{
                                                fontSize: 18,
                                                color: isDark ? '#94A3B8' : '#64748B',
                                                transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                                                transition: 'transform 0.2s ease',
                                                flexShrink: 0,
                                            }}
                                        />
                                    </button>
                                    {isOpen && (
                                        <div className={`px-3.5 pb-3 text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                            {faq.a}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Active Hub Contact Card */}
                <div className={`rounded-2xl border overflow-hidden ${surfaceBg}`}>
                    {hasMapTarget && (
                        <div className="w-full aspect-square bg-slate-100 border-b border-slate-200/60 dark:border-white/10">
                            <iframe
                                title={`${branchDisplayHub} Location Map`}
                                src={mapEmbedUrl}
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                                className="w-full h-full border-0"
                                allowFullScreen
                            />
                        </div>
                    )}
                    <div className="p-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-500/15 text-emerald-600 border border-emerald-500/25">
                            ACTIVE HUB · {(activeBranch?.operating_hours_label || 'OPEN 24/7').toUpperCase()}
                        </span>
                        {branches.length > 1 && (
                            <div className="mt-2.5 flex flex-wrap gap-1.5">
                                {branches.map((b) => {
                                    const isCurrent = b.slug === branchSlug;
                                    return (
                                        <button
                                            key={b.id || b.slug}
                                            type="button"
                                            onClick={() => handleBranchSwitch(b)}
                                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                                                isCurrent
                                                    ? (isDark ? 'bg-sky-400 text-slate-950 border-sky-400' : 'bg-slate-900 text-white border-slate-900')
                                                    : (isDark ? 'bg-white/5 text-slate-300 border-white/15' : 'bg-slate-50 text-slate-700 border-slate-200')
                                            }`}
                                        >
                                            {getBranchCityName(b)} Hub
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                        <h3 className={`text-base font-extrabold mt-2.5 mb-0 ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                            G.K. WhizWheel — {branchDisplayHub}
                        </h3>
                        <p className={`text-xs mt-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                            {branchAddress || `${branchLabel}, Coastal Karnataka`}
                        </p>
                        {(branchEmail || branchPhone) && (
                            <p className={`text-[11px] mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                {[branchEmail, branchPhone].filter(Boolean).join(' · ')}
                            </p>
                        )}
                        <div className="mt-3 grid grid-cols-3 gap-2">
                            {branchPhone && (
                                <a
                                    href={`tel:${branchPhone.replace(/\s+/g, '')}`}
                                    className={`inline-flex items-center justify-center gap-1 px-2 py-2.5 rounded-xl text-xs font-bold border no-underline ${isDark ? 'border-white/15 text-slate-100' : 'border-slate-300 text-slate-800'}`}
                                >
                                    <PhoneIcon sx={{ fontSize: 15 }} />
                                    <span>Call</span>
                                </a>
                            )}
                            {whatsappDigits && (
                                <a
                                    href={`https://wa.me/${whatsappDigits}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center justify-center gap-1 px-2 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white no-underline"
                                >
                                    <WhatsAppIcon sx={{ fontSize: 15 }} />
                                    <span>WhatsApp</span>
                                </a>
                            )}
                            <a
                                href={mapsUrl}
                                target="_blank"
                                rel="noreferrer"
                                className={`inline-flex items-center justify-center gap-1 px-2 py-2.5 rounded-xl text-xs font-bold border no-underline ${isDark ? 'border-white/15 text-slate-100' : 'border-slate-300 text-slate-800'}`}
                            >
                                <DirectionsIcon sx={{ fontSize: 15 }} />
                                <span>Directions ↗</span>
                            </a>
                        </div>
                    </div>
                </div>
            </section>
        </MobileAppLayout>
    );
}
