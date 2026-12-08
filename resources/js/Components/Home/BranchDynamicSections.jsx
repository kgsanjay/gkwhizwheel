import React, { useMemo, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    Box,
    Typography,
    Grid,
    Card,
    CardContent,
    Button,
    Chip,
    Paper,
    Accordion,
    AccordionSummary,
    AccordionDetails,
} from '@mui/material';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import HouseIcon from '@mui/icons-material/House';
import SailingIcon from '@mui/icons-material/Sailing';
import ScubaDivingIcon from '@mui/icons-material/ScubaDiving';
import HikingIcon from '@mui/icons-material/Hiking';
import CardTravelIcon from '@mui/icons-material/CardTravel';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import PhoneIcon from '@mui/icons-material/Phone';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import DirectionsIcon from '@mui/icons-material/Directions';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import BadgeIcon from '@mui/icons-material/Badge';

import { useColorMode } from '../../theme/ColorModeContext';
import ServiceOverviewCardDesktop from './ServiceOverviewCardDesktop';
import { getBranchCityName, formatBranchAddress } from '../../utils/branchAddress';
import { useScrollReveal } from '../../hooks/useScrollReveal';

function RevealBlock({ children, delayMs = 0 }) {
    const { ref, revealClass, revealStyle } = useScrollReveal(delayMs);
    return (
        <div ref={ref} className={revealClass} style={revealStyle}>
            {children}
        </div>
    );
}

const SERVICE_ICONS = {
    bikes: <TwoWheelerIcon fontSize="small" />,
    cabs: <DirectionsCarIcon fontSize="small" />,
    homestays: <HouseIcon fontSize="small" />,
    rooms: <HouseIcon fontSize="small" />,
    boating: <SailingIcon fontSize="small" />,
    scuba: <ScubaDivingIcon fontSize="small" />,
    guide: <HikingIcon fontSize="small" />,
    tours: <CardTravelIcon fontSize="small" />,
};

export default function BranchDynamicSections({
    activeBranch = null,
    branches = [],
    branchServices = [],
    onSelectBranch = null,
}) {
    const { mode } = useColorMode();
    const isDark = mode === 'dark';
    const [openFaqIndex, setOpenFaqIndex] = useState(0);
    const { site_settings: siteSettings = {} } = usePage().props;

    const branchLabel = getBranchCityName(activeBranch, 'Our');
    const branchSlug = activeBranch?.slug || '';
    const branchDisplayHub = `${branchLabel} Hub`;
    const branchPhone = activeBranch?.phone || siteSettings.primary_phone || '';
    const branchWhatsapp = (activeBranch?.whatsapp_number || activeBranch?.whatsapp || branchPhone || siteSettings.whatsapp_number || '').replace(/\D/g, '');
    const branchEmail = activeBranch?.email || siteSettings.support_email || '';

    const services = useMemo(() => (
        Array.isArray(branchServices) && branchServices.length > 0
            ? branchServices
            : (Array.isArray(activeBranch?.enabled_services) ? activeBranch.enabled_services : [])
    ), [branchServices, activeBranch]);

    const destinations = useMemo(() => {
        const isMurudeshwar = branchSlug.includes('murudeshwar');
        if (isMurudeshwar) {
            return [
                {
                    name: 'Netrani Island Coral Reef',
                    tag: 'Scuba & Snorkeling',
                    distance: '19 km',
                    desc: 'Crystal-clear visibility, PADI certified instructors, and vibrant coral reef marine life offshore.',
                    image: '/images/services/netrani_scuba_dive.webp',
                },
                {
                    name: 'Murudeshwar Temple & Beach',
                    tag: 'Heritage & Coast',
                    distance: '1 km',
                    desc: 'Iconic 20-storey Raja Gopura, towering Shiva statue, and golden Arabian Sea sunset promenade.',
                    image: '/images/places/murudeshwar_temple.webp',
                },
                {
                    name: 'Idagunji Mahaganapathi Temple',
                    tag: 'Heritage & Pilgrimage',
                    distance: '12 km',
                    desc: 'Renowned coastal Ganesha temple nestled amidst lush Western Ghats greenery along NH-66.',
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
                    desc: 'Serene river island cruises and golden-hour mangrove boardwalk trails along the estuary.',
                    image: '/images/explore/honnavar/sharavathi-backwater.webp',
                },
                {
                    name: 'Eco Beach (Kasarkod)',
                    tag: 'Blue Flag Beach',
                    distance: '4 km',
                    desc: 'Pristine Blue Flag shoreline right where the Sharavathi River meets the Arabian Sea.',
                    image: '/images/explore/honnavar/eco-beach.webp',
                },
                {
                    name: 'Apsarakonda Falls & Beach',
                    tag: 'Nature & Sea',
                    distance: '7 km',
                    desc: 'Coastal waterfall, landscaped cliff garden, and peaceful Arabian Sea cove near Honnavar.',
                    image: '/images/explore/honnavar/apsarakonda-falls.webp',
                },
            ];
        }
        return [
            {
                name: `${branchLabel} Coastal Trails`,
                tag: 'Scenic Ride',
                distance: '2 km',
                desc: `Explore beaches, cliff viewpoints, and coastal highways starting right from ${branchDisplayHub}.`,
                image: '/images/explore/honnavar/eco-beach.webp',
            },
            {
                name: `${branchLabel} Heritage & Local Spots`,
                tag: 'Culture & Sightseeing',
                distance: '5 km',
                desc: `Discover iconic temples, forts, and authentic coastal cuisine around ${branchLabel}.`,
                image: '/images/explore/murudeshwar/murudeshwar-temple.webp',
            },
            {
                name: 'Coastal Sunset & Beach Loops',
                tag: 'Half-Day Trip',
                distance: '8 km',
                desc: `Self-drive scooters or private AC cabs tailored for relaxed coastal loops around ${branchLabel}.`,
                image: '/images/explore/honnavar/apsarakonda-falls.webp',
            },
        ];
    }, [branchSlug, branchLabel, branchDisplayHub]);

    const branchAddress = formatBranchAddress(activeBranch, branchLabel);
    const faqs = useMemo(() => [
        {
            q: `Where is the ${branchDisplayHub} pickup hub located and what are the timings?`,
            a: `Our ${branchDisplayHub} is located at ${branchAddress || `${branchLabel}, Coastal Karnataka`} and operates ${activeBranch?.operating_hours_label || 'Open 24/7'}. You can also choose railway station or landmark pickup points during booking.`,
        },
        {
            q: 'What documents are required at pickup?',
            a: 'No online document uploads are needed! Simply present your original physical Driving Licence (1 valid licence per rider for group bookings) and a government ID at the hub counter for a 30-second verification.',
        },
        {
            q: 'Is there any security deposit or hidden tax?',
            a: '₹0 Security Deposit on standard online bookings! All displayed rental and activity tariffs are inclusive of applicable taxes with zero hidden charges.',
        },
        {
            q: 'Can we book multiple bikes for a group or combine cabs, stays & activities?',
            a: `Yes! On the ${branchLabel} Bikes page you can use the + / - stepper on each model to book multiple bikes in one checkout. You can also book AC cabs, boating, scuba, homestays, and guides directly from our service pages.`,
        },
        {
            q: 'What is the fuel, helmet, and cancellation policy?',
            a: 'Two-wheelers are handed over with 1 complimentary sanitized ISI helmet on a level-to-level fuel policy (extra pillion helmet available at pickup). Cancel up to 12 hours before pickup for a full refund, or reschedule dates for free subject to availability.',
        },
    ], [branchDisplayHub, branchAddress, branchLabel, activeBranch?.operating_hours_label]);

    const whatsappDigits = (activeBranch?.whatsapp_number || activeBranch?.whatsapp || activeBranch?.phone || siteSettings.whatsapp_number || '').replace(/\D/g, '');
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

    const handleHubPillClick = (branch) => {
        if (!branch || branch.slug === branchSlug) return;
        if (typeof onSelectBranch === 'function') {
            onSelectBranch(branch);
            return;
        }
        router.get('/', { branch: branch.slug }, { preserveScroll: true, preserveState: true });
    };

    const serviceGridClass = (services.length === 4 || services.length >= 7)
        ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6'
        : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6';

    return (
        <>
            {/* SECTION 2: ALL SERVICES AT ACTIVE BRANCH (Service Category Overview Cards) */}
            <Box id="service-offerings" component="section" sx={{ py: 7, px: 4, bgcolor: isDark ? '#0D1527' : '#F8FAFC', borderBottom: 1, borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0' }}>
                <Box sx={{ maxWidth: 1440, mx: 'auto' }}>
                    <Box sx={{ mb: 4 }}>
                        <Typography variant="caption" sx={{ fontWeight: 850, letterSpacing: '0.08em', textTransform: 'uppercase', color: isDark ? '#38BDF8' : '#0F766E' }}>
                            Branch Services
                        </Typography>
                        <Typography variant="h4" component="h2" sx={{ fontWeight: 900, color: isDark ? '#F8FAFC' : '#0F172A', mt: 0.5 }}>
                            All Services at {branchDisplayHub}
                        </Typography>
                    </Box>

                    <div className={serviceGridClass}>
                        {services.map((svc) => (
                            <ServiceOverviewCardDesktop
                                key={svc.slug}
                                service={svc}
                                branchSlug={branchSlug}
                                isDark={isDark}
                            />
                        ))}
                    </div>
                </Box>
            </Box>

            {/* SECTION 3: 3-STEP ZERO-FRICTION PROCESS */}
            <Box component="section" sx={{ py: 7, px: 4, bgcolor: isDark ? '#0B1120' : '#FFFFFF', borderBottom: 1, borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0' }}>
                <Box sx={{ maxWidth: 1440, mx: 'auto' }}>
                    <Box sx={{ textAlign: 'center', mb: 5 }}>
                        <Typography variant="caption" sx={{ fontWeight: 850, letterSpacing: '0.08em', textTransform: 'uppercase', color: isDark ? '#38BDF8' : '#0F766E' }}>
                            Zero-Friction Handover
                        </Typography>
                        <Typography variant="h4" component="h2" sx={{ fontWeight: 900, color: isDark ? '#F8FAFC' : '#0F172A', mt: 0.5 }}>
                            From Booking to Ride in 3 Simple Steps
                        </Typography>
                    </Box>

                    <Grid container spacing={3}>
                        {[
                            {
                                step: '1. Search & Pick Dates',
                                desc: `Choose your branch, pickup point, and dates at ${activeBranch?.name || branchLabel} to check live availability.`,
                                icon: <CheckCircleIcon sx={{ fontSize: 30, color: '#10B981' }} />,
                            },
                            {
                                step: '2. Instant QR Pass (₹100 Token · ₹0 Deposit)',
                                desc: 'Lock your booking in 30 seconds with zero security deposit and receive your digital QR pass immediately.',
                                icon: <QrCode2Icon sx={{ fontSize: 30, color: isDark ? '#38BDF8' : '#0F766E' }} />,
                            },
                            {
                                step: `3. Show Original Driving Licence / ID at ${branchDisplayHub}`,
                                desc: 'No online ID uploads! Just present your original DL or ID at our hub counter for 30-second handover.',
                                icon: <BadgeIcon sx={{ fontSize: 30, color: '#F59E0B' }} />,
                            },
                        ].map((item) => (
                            <Grid key={item.step} size={{ xs: 12, md: 4 }}>
                                <Paper
                                    elevation={0}
                                    sx={{
                                        p: 3,
                                        height: '100%',
                                        borderRadius: 3.5,
                                        bgcolor: isDark ? '#131D2F' : '#F8FAFC',
                                        border: 1,
                                        borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0',
                                    }}
                                >
                                    <Box sx={{ mb: 1.5 }}>{item.icon}</Box>
                                    <Typography variant="h6" sx={{ fontWeight: 850, color: isDark ? '#F8FAFC' : '#0F172A', mb: 0.8 }}>
                                        {item.step}
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: isDark ? '#94A3B8' : '#64748B', lineHeight: 1.6 }}>
                                        {item.desc}
                                    </Typography>
                                </Paper>
                            </Grid>
                        ))}
                    </Grid>
                    <Box sx={{ mt: 4, display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 1.5 }}>
                        {branchPhone && (
                            <Button component="a" href={`tel:${branchPhone}`} variant="outlined" startIcon={<PhoneIcon />} sx={{ textTransform: 'none', fontWeight: 800, borderRadius: 2.5 }}>
                                Call {branchLabel} Desk ({branchPhone})
                            </Button>
                        )}
                        {branchWhatsapp && (
                            <Button component="a" href={`https://wa.me/${branchWhatsapp}`} target="_blank" rel="noreferrer" variant="contained" startIcon={<WhatsAppIcon />} sx={{ textTransform: 'none', fontWeight: 800, borderRadius: 2.5, bgcolor: '#10B981', color: '#FFFFFF', '&:hover': { bgcolor: '#059669' } }}>
                                WhatsApp Desk
                            </Button>
                        )}
                    </Box>
                </Box>
            </Box>

            {/* SECTION 4: EXPLORE AROUND ACTIVE BRANCH + FAQS + DEDICATED CONTACT & HUB MAP */}
            <Box component="section" className="deferred-section" sx={{ py: 7, px: 4, bgcolor: isDark ? '#0D1527' : '#F8FAFC' }}>
                <div className="max-w-[1440px] mx-auto space-y-14">
                    {/* Explore Around Active Branch (aspect-[4/3] Destination Cards) */}
                    <RevealBlock>
                    <div>
                        <div className="flex flex-wrap items-end justify-between gap-4 mb-4 md:mb-6">
                            <div>
                                <p className={`m-0 text-xs font-extrabold uppercase tracking-wider ${isDark ? 'text-sky-400' : 'text-teal-700'}`}>
                                    Coastal Highlights
                                </p>
                                <h2 className={`m-0 mt-1 text-xl md:text-3xl font-black tracking-tight ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                                    Explore Around {branchLabel}
                                </h2>
                            </div>
                            <Link
                                href={`/${branchSlug}/services/bikes`}
                                className={`md:hidden text-xs font-bold no-underline ${isDark ? 'text-sky-400' : 'text-teal-700'}`}
                            >
                                View All →
                            </Link>
                            <Link
                                href={`/${branchSlug}/services/bikes`}
                                className={`hidden md:inline-block text-sm font-bold no-underline ${isDark ? 'text-sky-400 hover:text-sky-300' : 'text-teal-700 hover:text-teal-800'}`}
                            >
                                Rent a Bike to Visit →
                            </Link>
                        </div>

                        {/* Mobile (< 768px): Edge-to-edge Horizontal Snap Carousel */}
                        <div className="md:hidden -mx-4 px-4 flex gap-3.5 overflow-x-auto snap-x snap-mandatory no-scrollbar scroll-pl-4">
                            {destinations.map((dest) => (
                                <Link
                                    key={dest.name}
                                    href={`/${branchSlug}/services/bikes`}
                                    className={`w-[72vw] max-w-[272px] shrink-0 snap-start rounded-2xl border shadow-xs overflow-hidden flex flex-col no-underline ${
                                        isDark ? 'bg-[#131D2F] border-white/10' : 'bg-white border-slate-200/90'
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
                                        <span className="absolute top-2.5 left-2.5 inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold text-white bg-slate-950/65 backdrop-blur-md border border-white/15">
                                            {dest.distance} away
                                        </span>
                                    </div>
                                    <div className="p-3.5 flex-1 flex flex-col justify-between">
                                        <div>
                                            <h3 className={`m-0 text-sm font-extrabold line-clamp-1 ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                                                {dest.name}
                                            </h3>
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

                        {/* Desktop (>= 768px): 3-Column Grid (Untouched) */}
                        <div className="hidden md:grid md:grid-cols-3 gap-6">
                            {destinations.map((dest) => (
                                <Link
                                    key={dest.name}
                                    href={`/${branchSlug}/services/bikes`}
                                    className={`group flex flex-col rounded-2xl border overflow-hidden no-underline transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg ${
                                        isDark ? 'bg-[#131D2F] border-white/10' : 'bg-white border-slate-200 shadow-xs'
                                    }`}
                                >
                                    <div className="w-full aspect-[4/3] overflow-hidden relative bg-slate-900">
                                        <img
                                            src={dest.image}
                                            alt={dest.name}
                                            loading="lazy"
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                            onError={(e) => {
                                                e.currentTarget.onerror = null;
                                                e.currentTarget.src = '/images/explore/honnavar/eco-beach.webp';
                                            }}
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                                        <span className="absolute top-3 left-3 inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold text-white bg-slate-950/65 backdrop-blur-md border border-white/15">
                                            {dest.distance} from {branchDisplayHub}
                                        </span>
                                        <span className="absolute bottom-3 left-3 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                                            {dest.tag}
                                        </span>
                                    </div>
                                    <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                                        <div>
                                            <h3 className={`m-0 text-lg font-extrabold tracking-tight ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                                                {dest.name}
                                            </h3>
                                            <p className={`m-0 mt-1.5 text-sm leading-relaxed line-clamp-2 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                                                {dest.desc}
                                            </p>
                                        </div>
                                        <span className={`inline-flex items-center text-xs font-extrabold ${isDark ? 'text-sky-400' : 'text-teal-700'}`}>
                                            Rent a Bike to Visit →
                                        </span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                    </RevealBlock>

                    {/* Enhanced 2-Column FAQ Section */}
                    <RevealBlock delayMs={60}>
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                        <div className="lg:col-span-4 space-y-4">
                            <p className={`m-0 text-xs font-extrabold uppercase tracking-wider ${isDark ? 'text-sky-400' : 'text-teal-700'}`}>
                                FREQUENTLY ASKED QUESTIONS
                            </p>
                            <h2 className={`m-0 text-2xl md:text-3xl font-black tracking-tight ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                                Quick Answers for {branchDisplayHub}
                            </h2>
                            <p className={`m-0 text-sm leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                                Everything you need to know about pickup, original Driving Licence checks, ₹0 deposit, and group bookings at {branchLabel}.
                            </p>

                            <div className={`p-4 rounded-2xl border ${isDark ? 'bg-[#131D2F] border-white/10' : 'bg-white border-slate-200 shadow-xs'}`}>
                                <p className={`m-0 text-xs font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                                    Still have questions for {branchLabel}?
                                </p>
                                <p className={`m-0 mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                                    Talk directly with our {branchDisplayHub} ground team.
                                </p>
                                <div className="mt-3 flex flex-wrap gap-2">
                                    <a
                                        href={`https://wa.me/${whatsappDigits}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white no-underline hover:bg-emerald-700 transition"
                                    >
                                        <WhatsAppIcon sx={{ fontSize: 15 }} />
                                        <span>WhatsApp</span>
                                    </a>
                                    <a
                                        href={`tel:${branchPhone.replace(/\s+/g, '')}`}
                                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border no-underline transition ${
                                            isDark ? 'border-white/15 text-slate-100 hover:bg-white/5' : 'border-slate-300 text-slate-800 hover:bg-slate-50'
                                        }`}
                                    >
                                        <PhoneIcon sx={{ fontSize: 15 }} />
                                        <span>Call Desk</span>
                                    </a>
                                </div>
                            </div>
                        </div>

                        <div className="lg:col-span-8 space-y-3">
                            {faqs.map((faq, idx) => {
                                const isOpen = openFaqIndex === idx;
                                return (
                                    <div
                                        key={faq.q}
                                        className={`rounded-2xl border overflow-hidden transition-colors ${
                                            isDark ? 'bg-[#131D2F] border-white/10' : 'bg-white border-slate-200'
                                        }`}
                                    >
                                        <button
                                            type="button"
                                            onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                                            className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left bg-transparent border-0 cursor-pointer"
                                        >
                                            <span className={`text-sm md:text-base font-extrabold ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                                                {faq.q}
                                            </span>
                                            <ExpandMoreIcon
                                                sx={{
                                                    fontSize: 20,
                                                    color: isDark ? '#94A3B8' : '#64748B',
                                                    transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                                                    transition: 'transform 0.2s ease',
                                                    flexShrink: 0,
                                                }}
                                            />
                                        </button>
                                        {isOpen && (
                                            <div className={`px-5 pb-4 pt-0 text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                                {faq.a}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                    </RevealBlock>

                    {/* Dedicated Contact Us & Active Hub Map Section */}
                    <RevealBlock delayMs={100}>
                    <div
                        className={`rounded-3xl border shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 ${
                            isDark ? 'bg-[#131D2F] border-white/10' : 'bg-white border-slate-200'
                        }`}
                    >
                        <div className="lg:col-span-5 p-6 md:p-8 flex flex-col justify-between gap-6">
                            <div>
                                <div className="flex flex-wrap items-center gap-2 mb-4">
                                    <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                                        ACTIVE HUB · {(activeBranch?.operating_hours_label || 'OPEN 24/7').toUpperCase()}
                                    </span>
                                </div>

                                {branches.length > 1 && (
                                    <div className="flex flex-wrap gap-1.5 mb-4">
                                        {branches.map((b) => {
                                            const isCurrent = b.slug === branchSlug;
                                            return (
                                                <button
                                                    key={b.id || b.slug}
                                                    type="button"
                                                    onClick={() => handleHubPillClick(b)}
                                                    className={`px-3 py-1 rounded-full text-xs font-bold border cursor-pointer transition ${
                                                        isCurrent
                                                            ? (isDark ? 'bg-sky-400 text-slate-950 border-sky-400' : 'bg-slate-900 text-white border-slate-900')
                                                            : (isDark ? 'bg-white/5 text-slate-300 border-white/15 hover:border-sky-400' : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400')
                                                    }`}
                                                >
                                                    {(b.name || b.city || '').replace(/\s*Hub$/i, '')} Hub
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}

                                <h2 className={`m-0 text-2xl font-black tracking-tight ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                                    G.K. WhizWheel — {branchDisplayHub}
                                </h2>
                                <p className={`m-0 mt-2 text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                    {branchAddress || `${branchLabel}, Coastal Karnataka`}
                                </p>

                                <div className={`mt-4 space-y-2 text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                                    <div>
                                        <span className="font-bold">Hours:</span> {activeBranch?.operating_hours_label || 'Open 24/7'}
                                    </div>
                                    {branchPhone && (
                                        <div>
                                            <span className="font-bold">Phone:</span>{' '}
                                            <a href={`tel:${branchPhone.replace(/\s+/g, '')}`} className={`font-bold no-underline ${isDark ? 'text-sky-400' : 'text-teal-700'}`}>
                                                {branchPhone}
                                            </a>
                                        </div>
                                    )}
                                    {whatsappDigits && (
                                        <div>
                                            <span className="font-bold">WhatsApp:</span>{' '}
                                            <a href={`https://wa.me/${whatsappDigits}`} target="_blank" rel="noreferrer" className="font-bold text-emerald-600 no-underline">
                                                +{whatsappDigits}
                                            </a>
                                        </div>
                                    )}
                                    {branchEmail && (
                                        <div>
                                            <span className="font-bold">Email:</span>{' '}
                                            <a href={`mailto:${branchEmail}`} className={`font-semibold no-underline ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                                                {branchEmail}
                                            </a>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-2.5 pt-2">
                                {branchPhone && (
                                    <a
                                        href={`tel:${branchPhone.replace(/\s+/g, '')}`}
                                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-900 text-white no-underline hover:bg-slate-800 transition"
                                    >
                                        <PhoneIcon sx={{ fontSize: 15 }} />
                                        <span>Call Hub Desk</span>
                                    </a>
                                )}
                                {whatsappDigits && (
                                    <a
                                        href={`https://wa.me/${whatsappDigits}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white no-underline hover:bg-emerald-700 transition"
                                    >
                                        <WhatsAppIcon sx={{ fontSize: 15 }} />
                                        <span>WhatsApp Chat</span>
                                    </a>
                                )}
                                <a
                                    href={mapsUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold border no-underline transition ${
                                        isDark ? 'border-white/15 text-slate-100 hover:bg-white/5' : 'border-slate-300 text-slate-800 hover:bg-slate-50'
                                    }`}
                                >
                                    <DirectionsIcon sx={{ fontSize: 15 }} />
                                    <span>Open in Google Maps ↗</span>
                                </a>
                            </div>
                        </div>

                        <div className="lg:col-span-7 min-h-[280px] lg:min-h-[360px] bg-slate-100 relative">
                            {hasMapTarget ? (
                                <iframe
                                    title={`${branchDisplayHub} Location Map`}
                                    src={mapEmbedUrl}
                                    loading="lazy"
                                    referrerPolicy="no-referrer-when-downgrade"
                                    className="w-full h-full min-h-[280px] lg:min-h-[360px] border-0"
                                    allowFullScreen
                                />
                            ) : (
                                <div className="w-full h-full min-h-[280px] flex flex-col items-center justify-center p-6 text-center bg-slate-100 text-slate-700">
                                    <LocationOnIcon sx={{ fontSize: 40, color: '#0F766E', mb: 1 }} />
                                    <p className="m-0 text-sm font-bold">{branchDisplayHub}</p>
                                    <a href={mapsUrl} target="_blank" rel="noreferrer" className="mt-2 text-xs font-bold text-teal-700">
                                        Open in Google Maps ↗
                                    </a>
                                </div>
                            )}
                        </div>
                    </div>
                    </RevealBlock>
                </div>
            </Box>
        </>
    );
}
