import React, { useState, useMemo, useEffect } from 'react';
import { Link, router } from '@inertiajs/react';
import {
    Box,
    Typography,
    Grid,
    Card,
    CardContent,
    Button,
    Chip,
    Paper,
    TextField,
    MenuItem,
    Accordion,
    AccordionSummary,
    AccordionDetails,
    InputAdornment,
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
import BoltIcon from '@mui/icons-material/Bolt';
import NavigationIcon from '@mui/icons-material/Navigation';

import AppLayout from '../Layouts/AppLayout';
import PageHead from '../Components/SEO/PageHead';
import { useColorMode } from '../theme/ColorModeContext';
import { getIstDate } from '../utils/istDate';
import { getServicePlaceholder } from '../utils/placeholder';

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

export default function WelcomeDesktop({
    activeBranch = null,
    branches = [],
    branchServices = [],
    featuredBikes = [],
    featuredOtherServices = [],
    pickupPoints = [],
    reviews = [],
    liveStats = {},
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

    // Bike search state
    const branchPickupPoints = useMemo(
        () => pickupPoints.filter((p) => !activeBranch?.id || Number(p.store_id) === Number(activeBranch.id)),
        [pickupPoints, activeBranch?.id]
    );
    const [pickupPointId, setPickupPointId] = useState(branchPickupPoints[0]?.id || '');
    const [pickupDate, setPickupDate] = useState(today);
    const [returnDate, setReturnDate] = useState(tomorrow);

    useEffect(() => {
        setPickupPointId(branchPickupPoints[0]?.id || '');
    }, [branchPickupPoints]);

    // Cab search state
    const [cabTripType, setCabTripType] = useState('local');
    const [cabPickup, setCabPickup] = useState(`${branchLabel} Hub`);
    const [cabDrop, setCabDrop] = useState('');
    const [cabDate, setCabDate] = useState(today);

    useEffect(() => {
        setCabPickup(`${branchLabel} Hub`);
    }, [branchLabel]);

    // Generic service search state
    const [serviceDate, setServiceDate] = useState(today);
    const [guests, setGuests] = useState('2');

    const handleBranchSwitch = (targetBranch) => {
        if (!targetBranch || targetBranch.slug === branchSlug) return;
        router.visit(`/?branch=${targetBranch.slug}`, {
            preserveScroll: true,
            preserveState: false,
        });
    };

    const handleHeroSearch = () => {
        if (activeTab === 'bikes') {
            const params = new URLSearchParams({
                start_date: pickupDate || today,
                end_date: returnDate >= pickupDate ? returnDate : pickupDate,
            });
            if (pickupPointId) params.set('pickup_point_id', String(pickupPointId));
            router.visit(`/${branchSlug}/services/bikes?${params.toString()}`);
            return;
        }
        if (activeTab === 'cabs') {
            const params = new URLSearchParams({
                trip_type: cabTripType,
                pickup: cabPickup || `${branchLabel} Hub`,
                date: cabDate || today,
            });
            if (cabDrop) params.set('drop', cabDrop);
            router.visit(`/${branchSlug}/services/cabs?${params.toString()}`);
            return;
        }
        const params = new URLSearchParams({
            date: serviceDate || today,
            guests: guests || '2',
        });
        router.visit(`/${branchSlug}/services/${activeTab}?${params.toString()}`);
    };

    const destinations = useMemo(() => {
        const isMurudeshwar = branchSlug.includes('murudeshwar');
        if (isMurudeshwar) {
            return [
                {
                    name: 'Netrani Island Coral Reef',
                    tag: 'Scuba & Snorkeling',
                    distance: '19 km offshore',
                    desc: 'Crystal-clear visibility, PADI certified instructors, and vibrant marine life.',
                    image: '/images/services/netrani_scuba_dive.webp',
                    href: `/${branchSlug}/services/scuba`,
                },
                {
                    name: 'Murudeshwar Temple & Beach',
                    tag: 'Heritage & Coast',
                    distance: '1 km from Hub',
                    desc: 'Iconic 20-storey Raja Gopura, giant Shiva statue, and sunset promenade.',
                    image: '/images/explore/murudeshwar/murudeshwar-temple.webp',
                    href: '/explore/murudeshwar',
                },
                {
                    name: 'Apsarakonda Waterfall & Park',
                    tag: 'Scenic Drive',
                    distance: '18 km via NH-66',
                    desc: 'Cliffside sea-view park with a natural waterfall and quiet cove beach.',
                    image: '/images/explore/honnavar/apsarakonda-falls.webp',
                    href: '/explore/honnavar/apsarakonda',
                },
            ];
        }
        return [
            {
                name: 'Sharavathi Backwater & Mangroves',
                tag: 'Backwater Cruise',
                distance: '3 km from Hub',
                desc: 'Serene river island cruises and golden-hour mangrove boardwalk trails.',
                image: '/images/explore/honnavar/sharavathi-backwater.webp',
                href: `/${branchSlug}/services/boating`,
            },
            {
                name: 'Eco Beach (Kasarkod)',
                tag: 'Blue Flag Beach',
                distance: '4 km from Hub',
                desc: 'Pristine Blue Flag shoreline right where the Sharavathi meets the Arabian Sea.',
                image: '/images/explore/honnavar/eco-beach.webp',
                href: '/explore/honnavar/eco-beach',
            },
            {
                name: 'Apsarakonda Falls & Beach',
                tag: 'Nature & Sea',
                distance: '7 km from Hub',
                desc: 'Coastal waterfall, landscaped cliff garden, and peaceful Arabian Sea cove.',
                image: '/images/explore/honnavar/apsarakonda-falls.webp',
                href: '/explore/honnavar/apsarakonda',
            },
        ];
    }, [branchSlug]);

    const faqs = useMemo(() => [
        {
            q: `How does pickup work at the ${branchLabel} Hub?`,
            a: `Book online in 30 seconds to receive an instant QR pass. At pickup, simply show your QR pass and original Driving Licence at our ${branchLabel} Hub—no online document uploads required.`,
        },
        {
            q: 'Are taxes and helmets included in the displayed price?',
            a: 'Yes! Every displayed tariff is inclusive of all taxes. Bike rentals include 2 sanitized ISI helmets and ₹0 security deposit on standard bookings.',
        },
        {
            q: `What services are available in ${branchLabel}?`,
            a: `Our ${branchLabel} hub currently offers ${services.map((s) => s.label).join(', ')}. Switch branches anytime using the hub toggle at the top of the page.`,
        },
    ], [branchLabel, services]);

    const whatsappDigits = (activeBranch?.whatsapp_number || activeBranch?.whatsapp || activeBranch?.phone || '918660989586').replace(/\D/g, '');
    const mapsUrl = activeBranch?.google_maps_url
        || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${activeBranch?.name || branchLabel} ${activeBranch?.address_line || ''}`)}`;

    return (
        <AppLayout fullWidth>
            <PageHead
                title={`GK WhizWheel ${branchLabel} | Rentals, Cabs & Coastal Experiences`}
                description={`Explore live bike rentals, chauffeur cabs, and coastal experiences at GK WhizWheel ${branchLabel} Hub. Instant QR booking, transparent tax-inclusive pricing.`}
            />

            {/* HERO SECTION */}
            <Box
                component="section"
                sx={{
                    width: '100%',
                    py: 6,
                    px: 4,
                    background: isDark
                        ? 'radial-gradient(ellipse at top center, rgba(15, 118, 110, 0.25), transparent 70%), #0B1120'
                        : 'radial-gradient(ellipse at top center, rgba(13, 148, 136, 0.09), transparent 70%), #F8FAFC',
                    borderBottom: 1,
                    borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0',
                }}
            >
                <Box sx={{ maxWidth: 1280, mx: 'auto' }}>
                    {/* Branch Switcher Pill */}
                    <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2.5 }}>
                        <Paper
                            elevation={0}
                            sx={{
                                display: 'inline-flex',
                                p: 0.5,
                                borderRadius: 9999,
                                bgcolor: isDark ? '#131D2F' : '#FFFFFF',
                                border: 1,
                                borderColor: isDark ? 'rgba(255,255,255,0.12)' : '#E2E8F0',
                                gap: 0.5,
                            }}
                        >
                            {branches.map((b) => {
                                const isCurrent = b.slug === branchSlug;
                                return (
                                    <Button
                                        key={b.id || b.slug}
                                        size="small"
                                        onClick={() => handleBranchSwitch(b)}
                                        startIcon={<LocationOnIcon sx={{ fontSize: 16 }} />}
                                        sx={{
                                            px: 2,
                                            py: 0.7,
                                            borderRadius: 9999,
                                            textTransform: 'none',
                                            fontWeight: 800,
                                            fontSize: '0.82rem',
                                            bgcolor: isCurrent ? (isDark ? '#38BDF8' : '#0F766E') : 'transparent',
                                            color: isCurrent ? (isDark ? '#0F172A' : '#FFFFFF') : (isDark ? '#CBD5E1' : '#475569'),
                                            '&:hover': {
                                                bgcolor: isCurrent
                                                    ? (isDark ? '#7DD3FC' : '#0D9488')
                                                    : (isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9'),
                                            },
                                        }}
                                    >
                                        {b.name || `${b.city} Hub`}
                                    </Button>
                                );
                            })}
                        </Paper>
                    </Box>

                    {/* Headline */}
                    <Box sx={{ textAlign: 'center', maxWidth: 840, mx: 'auto', mb: 4 }}>
                        <Typography
                            component="h1"
                            variant="h2"
                            sx={{
                                fontWeight: 900,
                                fontSize: { md: '2.6rem', lg: '3.1rem' },
                                lineHeight: 1.12,
                                letterSpacing: '-0.03em',
                                color: isDark ? '#F8FAFC' : '#0F172A',
                                mb: 1.5,
                            }}
                        >
                            Your Coastal Mobility &amp; Travel Hub in{' '}
                            <Box component="span" sx={{ color: isDark ? '#38BDF8' : '#0F766E' }}>
                                {branchLabel}
                            </Box>
                        </Typography>
                        <Typography variant="body1" sx={{ color: isDark ? '#94A3B8' : '#475569', fontSize: '1.05rem', mb: 2 }}>
                            Book verified {services.map((s) => s.label).join(', ')} directly from our {activeBranch?.name || `${branchLabel} Hub`}. Transparent tax-inclusive pricing &amp; instant QR pass.
                        </Typography>
                        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 3, flexWrap: 'wrap', color: isDark ? '#34D399' : '#047857', fontWeight: 750, fontSize: '0.88rem' }}>
                            <span>✓ {liveStats.active_bikes || 0}+ Ready Fleet</span>
                            <span>✓ ₹0 Online Document Upload</span>
                            <span>✓ Incl. All Taxes</span>
                            <span>✓ Instant QR Pass</span>
                        </Box>
                    </Box>

                    {/* Dynamic Multi-Service Search Bar */}
                    {services.length > 0 && (
                        <Paper
                            elevation={isDark ? 8 : 4}
                            sx={{
                                p: 2.5,
                                borderRadius: 4,
                                bgcolor: isDark ? '#131D2F' : '#FFFFFF',
                                border: 1,
                                borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0',
                            }}
                        >
                            {/* Dynamic Service Tabs (ONLY enabled_services for activeBranch) */}
                            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2.5, pb: 2, borderBottom: 1, borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9' }}>
                                {services.map((svc) => {
                                    const selected = activeTab === svc.slug;
                                    return (
                                        <Button
                                            key={svc.slug}
                                            onClick={() => setActiveTab(svc.slug)}
                                            startIcon={SERVICE_ICONS[svc.slug] || <BoltIcon fontSize="small" />}
                                            sx={{
                                                px: 2,
                                                py: 0.85,
                                                borderRadius: 2.5,
                                                textTransform: 'none',
                                                fontWeight: 800,
                                                fontSize: '0.86rem',
                                                bgcolor: selected ? '#F59E0B' : (isDark ? 'rgba(255,255,255,0.04)' : '#F8FAFC'),
                                                color: selected ? '#0F172A' : (isDark ? '#CBD5E1' : '#334155'),
                                                border: 1,
                                                borderColor: selected ? '#F59E0B' : (isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0'),
                                                '&:hover': {
                                                    bgcolor: selected ? '#D97706' : (isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9'),
                                                },
                                            }}
                                        >
                                            {svc.label}
                                        </Button>
                                    );
                                })}
                            </Box>

                            {/* Adaptive Inputs per Active Tab */}
                            {activeTab === 'bikes' ? (
                                <Box sx={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr auto', gap: 1.5, alignItems: 'center' }}>
                                    <TextField
                                        select
                                        size="small"
                                        label={`Pickup Point (${branchLabel})`}
                                        value={pickupPointId}
                                        onChange={(e) => setPickupPointId(e.target.value)}
                                    >
                                        {branchPickupPoints.length > 0 ? (
                                            branchPickupPoints.map((pt) => (
                                                <MenuItem key={pt.id} value={pt.id}>{pt.name}</MenuItem>
                                            ))
                                        ) : (
                                            <MenuItem value="">{activeBranch?.name || `${branchLabel} Hub`}</MenuItem>
                                        )}
                                    </TextField>
                                    <TextField
                                        type="date"
                                        size="small"
                                        label="Pickup Date"
                                        value={pickupDate}
                                        onChange={(e) => setPickupDate(e.target.value || today)}
                                        slotProps={{ htmlInput: { min: today }, inputLabel: { shrink: true } }}
                                    />
                                    <TextField
                                        type="date"
                                        size="small"
                                        label="Return Date"
                                        value={returnDate}
                                        onChange={(e) => setReturnDate(e.target.value || pickupDate)}
                                        slotProps={{ htmlInput: { min: pickupDate || today }, inputLabel: { shrink: true } }}
                                    />
                                    <Button
                                        variant="contained"
                                        onClick={handleHeroSearch}
                                        endIcon={<ArrowForwardIcon />}
                                        sx={{
                                            px: 3,
                                            py: 1.1,
                                            borderRadius: 2.5,
                                            fontWeight: 850,
                                            textTransform: 'none',
                                            bgcolor: isDark ? '#38BDF8' : '#0F766E',
                                            color: isDark ? '#0F172A' : '#FFFFFF',
                                            '&:hover': { bgcolor: isDark ? '#7DD3FC' : '#0D9488' },
                                        }}
                                    >
                                        Search Bikes
                                    </Button>
                                </Box>
                            ) : activeTab === 'cabs' ? (
                                <Box sx={{ display: 'grid', gridTemplateColumns: '1.1fr 1.2fr 1.3fr 1fr auto', gap: 1.5, alignItems: 'center' }}>
                                    <TextField
                                        select
                                        size="small"
                                        label="Trip Type"
                                        value={cabTripType}
                                        onChange={(e) => setCabTripType(e.target.value)}
                                    >
                                        <MenuItem value="local">Local / Point-to-Point</MenuItem>
                                        <MenuItem value="transfer">Railway / Airport Transfer</MenuItem>
                                        <MenuItem value="outstation">Outstation</MenuItem>
                                    </TextField>
                                    <TextField
                                        size="small"
                                        label="Pickup Location"
                                        value={cabPickup}
                                        onChange={(e) => setCabPickup(e.target.value)}
                                    />
                                    <TextField
                                        size="small"
                                        label="Drop Destination"
                                        placeholder="e.g. Gokarna, Airport"
                                        value={cabDrop}
                                        onChange={(e) => setCabDrop(e.target.value)}
                                        slotProps={{
                                            input: {
                                                startAdornment: (
                                                    <InputAdornment position="start">
                                                        <NavigationIcon sx={{ fontSize: 18, color: '#F59E0B' }} />
                                                    </InputAdornment>
                                                ),
                                            },
                                        }}
                                    />
                                    <TextField
                                        type="date"
                                        size="small"
                                        label="Pickup Date"
                                        value={cabDate}
                                        onChange={(e) => setCabDate(e.target.value || today)}
                                        slotProps={{ htmlInput: { min: today }, inputLabel: { shrink: true } }}
                                    />
                                    <Button
                                        variant="contained"
                                        onClick={handleHeroSearch}
                                        endIcon={<ArrowForwardIcon />}
                                        sx={{
                                            px: 3,
                                            py: 1.1,
                                            borderRadius: 2.5,
                                            fontWeight: 850,
                                            textTransform: 'none',
                                            bgcolor: isDark ? '#38BDF8' : '#0F766E',
                                            color: isDark ? '#0F172A' : '#FFFFFF',
                                            '&:hover': { bgcolor: isDark ? '#7DD3FC' : '#0D9488' },
                                        }}
                                    >
                                        Search Cabs
                                    </Button>
                                </Box>
                            ) : (
                                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 1.5, alignItems: 'center' }}>
                                    <TextField
                                        type="date"
                                        size="small"
                                        label="Preferred Date"
                                        value={serviceDate}
                                        onChange={(e) => setServiceDate(e.target.value || today)}
                                        slotProps={{ htmlInput: { min: today }, inputLabel: { shrink: true } }}
                                    />
                                    <TextField
                                        select
                                        size="small"
                                        label="Guests / Travellers"
                                        value={guests}
                                        onChange={(e) => setGuests(e.target.value)}
                                    >
                                        {[1, 2, 3, 4, 6, 8, 12].map((n) => (
                                            <MenuItem key={n} value={String(n)}>{n} {n === 1 ? 'Guest' : 'Guests'}</MenuItem>
                                        ))}
                                    </TextField>
                                    <Button
                                        variant="contained"
                                        onClick={handleHeroSearch}
                                        endIcon={<ArrowForwardIcon />}
                                        sx={{
                                            px: 3,
                                            py: 1.1,
                                            borderRadius: 2.5,
                                            fontWeight: 850,
                                            textTransform: 'none',
                                            bgcolor: isDark ? '#38BDF8' : '#0F766E',
                                            color: isDark ? '#0F172A' : '#FFFFFF',
                                            '&:hover': { bgcolor: isDark ? '#7DD3FC' : '#0D9488' },
                                        }}
                                    >
                                        Explore {services.find((s) => s.slug === activeTab)?.label || 'Service'}
                                    </Button>
                                </Box>
                            )}
                        </Paper>
                    )}
                </Box>
            </Box>

            {/* SECTION 1: SERVICES OFFERED IN ACTIVE BRANCH */}
            <Box component="section" sx={{ py: 7, px: 4, bgcolor: isDark ? '#0B1120' : '#FFFFFF', borderBottom: 1, borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0' }}>
                <Box sx={{ maxWidth: 1280, mx: 'auto' }}>
                    <Box sx={{ mb: 4 }}>
                        <Typography variant="caption" sx={{ fontWeight: 850, letterSpacing: '0.08em', textTransform: 'uppercase', color: isDark ? '#38BDF8' : '#0F766E' }}>
                            Branch Services
                        </Typography>
                        <Typography variant="h4" component="h2" sx={{ fontWeight: 900, color: isDark ? '#F8FAFC' : '#0F172A', mt: 0.5 }}>
                            Services Offered in {activeBranch?.name || branchLabel}
                        </Typography>
                    </Box>

                    <Grid container spacing={3}>
                        {services.map((svc) => (
                            <Grid key={svc.slug} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
                                <Card
                                    elevation={0}
                                    sx={{
                                        height: '100%',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        justifyContent: 'space-between',
                                        borderRadius: 3.5,
                                        overflow: 'hidden',
                                        bgcolor: isDark ? '#131D2F' : '#F8FAFC',
                                        border: 1,
                                        borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0',
                                    }}
                                >
                                    <Box>
                                        <Box
                                            component="img"
                                            src={svc.image_url || getServicePlaceholder(svc.slug)}
                                            alt={svc.label}
                                            loading="lazy"
                                            sx={{ width: '100%', height: 165, objectFit: 'cover' }}
                                            onError={(e) => {
                                                e.currentTarget.onerror = null;
                                                e.currentTarget.src = getServicePlaceholder(svc.slug);
                                            }}
                                        />
                                        <CardContent sx={{ p: 2.5 }}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1, color: isDark ? '#38BDF8' : '#0F766E' }}>
                                                {SERVICE_ICONS[svc.slug]}
                                                <Typography variant="h6" sx={{ fontWeight: 850, fontSize: '1.05rem', color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                                    {svc.label}
                                                </Typography>
                                            </Box>
                                            <Typography variant="body2" sx={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.84rem', lineHeight: 1.5 }}>
                                                {svc.description}
                                            </Typography>
                                        </CardContent>
                                    </Box>
                                    <Box sx={{ px: 2.5, pb: 2.5, pt: 1.5, borderTop: 1, borderColor: isDark ? 'rgba(255,255,255,0.06)' : '#E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                        <Box>
                                            {svc.min_price ? (
                                                <>
                                                    <Typography variant="subtitle1" sx={{ fontWeight: 900, color: isDark ? '#F8FAFC' : '#0F172A', lineHeight: 1.1 }}>
                                                        From ₹{Number(svc.min_price).toLocaleString('en-IN')}
                                                    </Typography>
                                                    <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.68rem' }}>
                                                        {svc.price_unit || 'per booking'} · Incl. all taxes
                                                    </Typography>
                                                </>
                                            ) : (
                                                <Typography variant="caption" sx={{ fontWeight: 700, color: '#10B981' }}>
                                                    Available Now
                                                </Typography>
                                            )}
                                        </Box>
                                        <Button
                                            component={Link}
                                            href={svc.url}
                                            size="small"
                                            endIcon={<ArrowForwardIcon />}
                                            sx={{ textTransform: 'none', fontWeight: 800, color: isDark ? '#38BDF8' : '#0F766E' }}
                                        >
                                            Explore &amp; Book
                                        </Button>
                                    </Box>
                                </Card>
                            </Grid>
                        ))}
                    </Grid>
                </Box>
            </Box>

            {/* SECTION 2: POPULAR FLEET & LIVE TARIFFS IN ACTIVE BRANCH */}
            {(featuredBikes.length > 0 || featuredOtherServices.length > 0) && (
                <Box component="section" sx={{ py: 7, px: 4, bgcolor: isDark ? '#0D1527' : '#F8FAFC', borderBottom: 1, borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0' }}>
                    <Box sx={{ maxWidth: 1280, mx: 'auto' }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', mb: 4, flexWrap: 'wrap', gap: 2 }}>
                            <Box>
                                <Typography variant="caption" sx={{ fontWeight: 850, letterSpacing: '0.08em', textTransform: 'uppercase', color: isDark ? '#38BDF8' : '#0F766E' }}>
                                    Live Hub Tariffs
                                </Typography>
                                <Typography variant="h4" component="h2" sx={{ fontWeight: 900, color: isDark ? '#F8FAFC' : '#0F172A', mt: 0.5 }}>
                                    Popular Fleet &amp; Experiences in {activeBranch?.name || branchLabel}
                                </Typography>
                            </Box>
                            <Button
                                component={Link}
                                href={`/${branchSlug}/services/bikes`}
                                endIcon={<ArrowForwardIcon />}
                                sx={{ textTransform: 'none', fontWeight: 800, color: isDark ? '#38BDF8' : '#0F766E' }}
                            >
                                View All {branchLabel} Fleet
                            </Button>
                        </Box>

                        <Grid container spacing={3}>
                            {featuredBikes.slice(0, 6).map((bike) => (
                                <Grid key={`bike-${bike.id}`} size={{ xs: 12, sm: 6, md: 4 }}>
                                    <Card
                                        elevation={0}
                                        sx={{
                                            height: '100%',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            justifyContent: 'space-between',
                                            borderRadius: 3.5,
                                            overflow: 'hidden',
                                            bgcolor: isDark ? '#131D2F' : '#FFFFFF',
                                            border: 1,
                                            borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0',
                                        }}
                                    >
                                        <Box>
                                            <Box sx={{ position: 'relative' }}>
                                                <Box
                                                    component="img"
                                                    src={bike.image_url || '/images/bikes/honda-activa.webp'}
                                                    alt={`${bike.brand} ${bike.name}`}
                                                    loading="lazy"
                                                    sx={{ width: '100%', height: 190, objectFit: 'cover' }}
                                                />
                                                <Chip
                                                    label={bike.available_count > 0 ? `${bike.available_count} Available` : 'View Schedule'}
                                                    size="small"
                                                    sx={{
                                                        position: 'absolute',
                                                        top: 12,
                                                        right: 12,
                                                        fontWeight: 800,
                                                        fontSize: '0.72rem',
                                                        bgcolor: isDark ? 'rgba(15,23,42,0.88)' : 'rgba(255,255,255,0.94)',
                                                        color: bike.available_count > 0 ? '#10B981' : '#F59E0B',
                                                    }}
                                                />
                                            </Box>
                                            <CardContent sx={{ p: 2.5 }}>
                                                <Typography variant="caption" sx={{ fontWeight: 800, textTransform: 'uppercase', color: isDark ? '#38BDF8' : '#0F766E' }}>
                                                    {bike.brand} · {bike.category_name || 'Scooter'}
                                                </Typography>
                                                <Typography variant="h6" sx={{ fontWeight: 850, color: isDark ? '#F8FAFC' : '#0F172A', mt: 0.3 }}>
                                                    {bike.name}
                                                </Typography>
                                                <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B' }}>
                                                    {bike.fuel_type} · {bike.transmission} · 2 Free Helmets
                                                </Typography>
                                            </CardContent>
                                        </Box>
                                        <Box sx={{ px: 2.5, pb: 2.5, pt: 1.5, borderTop: 1, borderColor: isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                            <Box>
                                                <Typography variant="h6" sx={{ fontWeight: 900, color: isDark ? '#F8FAFC' : '#0F172A', lineHeight: 1.1 }}>
                                                    ₹{Math.round(bike.weekday_rate || bike.indicative_daily_rate || 0).toLocaleString('en-IN')}
                                                    <Box component="span" sx={{ fontSize: '0.78rem', fontWeight: 600, color: isDark ? '#94A3B8' : '#64748B' }}> / day</Box>
                                                </Typography>
                                                <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.68rem' }}>
                                                    Weekend ₹{Math.round(bike.weekend_rate || bike.weekday_rate || 0).toLocaleString('en-IN')} · Incl. all taxes
                                                </Typography>
                                            </Box>
                                            <Button
                                                component={Link}
                                                href={`/services/bikes/models/${bike.id}/${bike.slug}?pickup_store_id=${activeBranch?.id || ''}`}
                                                variant="contained"
                                                size="small"
                                                endIcon={<ArrowForwardIcon />}
                                                sx={{
                                                    borderRadius: 2,
                                                    textTransform: 'none',
                                                    fontWeight: 800,
                                                    bgcolor: isDark ? '#38BDF8' : '#0F766E',
                                                    color: isDark ? '#0F172A' : '#FFFFFF',
                                                }}
                                            >
                                                Book Now
                                            </Button>
                                        </Box>
                                    </Card>
                                </Grid>
                            ))}

                            {featuredOtherServices.slice(0, 3).map((item) => (
                                <Grid key={`svc-${item.id}`} size={{ xs: 12, sm: 6, md: 4 }}>
                                    <Card
                                        elevation={0}
                                        sx={{
                                            height: '100%',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            justifyContent: 'space-between',
                                            borderRadius: 3.5,
                                            overflow: 'hidden',
                                            bgcolor: isDark ? '#131D2F' : '#FFFFFF',
                                            border: 1,
                                            borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0',
                                        }}
                                    >
                                        <Box>
                                            <Box sx={{ position: 'relative' }}>
                                                <Box
                                                    component="img"
                                                    src={item.image_url || getServicePlaceholder(item.service_slug)}
                                                    alt={item.name}
                                                    loading="lazy"
                                                    sx={{ width: '100%', height: 190, objectFit: 'cover' }}
                                                />
                                                <Chip
                                                    label="Available Now"
                                                    size="small"
                                                    sx={{
                                                        position: 'absolute',
                                                        top: 12,
                                                        right: 12,
                                                        fontWeight: 800,
                                                        fontSize: '0.72rem',
                                                        bgcolor: isDark ? 'rgba(15,23,42,0.88)' : 'rgba(255,255,255,0.94)',
                                                        color: '#10B981',
                                                    }}
                                                />
                                            </Box>
                                            <CardContent sx={{ p: 2.5 }}>
                                                <Typography variant="caption" sx={{ fontWeight: 800, textTransform: 'uppercase', color: isDark ? '#38BDF8' : '#0F766E' }}>
                                                    {item.category || item.service_slug}
                                                </Typography>
                                                <Typography variant="h6" sx={{ fontWeight: 850, color: isDark ? '#F8FAFC' : '#0F172A', mt: 0.3 }}>
                                                    {item.name}
                                                </Typography>
                                                <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B' }}>
                                                    {item.capacity ? `${item.capacity} Seater · ` : ''}{item.duration || 'Instant Booking'}
                                                </Typography>
                                            </CardContent>
                                        </Box>
                                        <Box sx={{ px: 2.5, pb: 2.5, pt: 1.5, borderTop: 1, borderColor: isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                            <Box>
                                                <Typography variant="h6" sx={{ fontWeight: 900, color: isDark ? '#F8FAFC' : '#0F172A', lineHeight: 1.1 }}>
                                                    ₹{Number(item.price_base || 0).toLocaleString('en-IN')}
                                                    <Box component="span" sx={{ fontSize: '0.78rem', fontWeight: 600, color: isDark ? '#94A3B8' : '#64748B' }}> / {String(item.price_unit || 'booking').replace(/^per\s+/i, '')}</Box>
                                                </Typography>
                                                <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.68rem' }}>
                                                    Incl. all taxes
                                                </Typography>
                                            </Box>
                                            <Button
                                                component={Link}
                                                href={`/services/${item.service_slug}/${item.id}?store_id=${activeBranch?.id || ''}`}
                                                variant="contained"
                                                size="small"
                                                endIcon={<ArrowForwardIcon />}
                                                sx={{
                                                    borderRadius: 2,
                                                    textTransform: 'none',
                                                    fontWeight: 800,
                                                    bgcolor: isDark ? '#38BDF8' : '#0F766E',
                                                    color: isDark ? '#0F172A' : '#FFFFFF',
                                                }}
                                            >
                                                Book Now
                                            </Button>
                                        </Box>
                                    </Card>
                                </Grid>
                            ))}
                        </Grid>
                    </Box>
                </Box>
            )}

            {/* SECTION 3: 3-STEP ZERO-FRICTION PROCESS */}
            <Box component="section" sx={{ py: 7, px: 4, bgcolor: isDark ? '#0B1120' : '#FFFFFF', borderBottom: 1, borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0' }}>
                <Box sx={{ maxWidth: 1280, mx: 'auto' }}>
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
                                step: '1. Book Online in 30s',
                                desc: `Choose your dates & vehicle at ${activeBranch?.name || branchLabel}, pay online, and lock your booking.`,
                                icon: <CheckCircleIcon sx={{ fontSize: 30, color: '#10B981' }} />,
                            },
                            {
                                step: '2. Instant QR Pass',
                                desc: 'Get your verified digital booking QR pass immediately on screen and via WhatsApp/Email.',
                                icon: <QrCode2Icon sx={{ fontSize: 30, color: isDark ? '#38BDF8' : '#0F766E' }} />,
                            },
                            {
                                step: '3. Show Original Driving Licence at Hub',
                                desc: 'No online ID uploads! Just present your original DL at our hub counter for 30-second handover.',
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
                </Box>
            </Box>

            {/* SECTION 4: COASTAL DESTINATIONS, ACTIVE HUB CARD & FAQS */}
            <Box component="section" sx={{ py: 7, px: 4, bgcolor: isDark ? '#0D1527' : '#F8FAFC' }}>
                <Box sx={{ maxWidth: 1280, mx: 'auto' }}>
                    <Typography variant="h4" component="h2" sx={{ fontWeight: 900, color: isDark ? '#F8FAFC' : '#0F172A', mb: 3 }}>
                        Explore Around {branchLabel}
                    </Typography>

                    <Grid container spacing={3} sx={{ mb: 6 }}>
                        {destinations.map((dest) => (
                            <Grid key={dest.name} size={{ xs: 12, md: 4 }}>
                                <Paper
                                    component={Link}
                                    href={dest.href}
                                    elevation={0}
                                    sx={{
                                        display: 'block',
                                        height: '100%',
                                        textDecoration: 'none',
                                        borderRadius: 3.5,
                                        overflow: 'hidden',
                                        bgcolor: isDark ? '#131D2F' : '#FFFFFF',
                                        border: 1,
                                        borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0',
                                    }}
                                >
                                    <Box component="img" src={dest.image} alt={dest.name} loading="lazy" sx={{ width: '100%', height: 170, objectFit: 'cover' }} />
                                    <Box sx={{ p: 2.5 }}>
                                        <Typography variant="caption" sx={{ fontWeight: 800, color: '#F59E0B' }}>
                                            {dest.tag} · {dest.distance}
                                        </Typography>
                                        <Typography variant="h6" sx={{ fontWeight: 850, color: isDark ? '#F8FAFC' : '#0F172A', mt: 0.4, mb: 0.6 }}>
                                            {dest.name}
                                        </Typography>
                                        <Typography variant="body2" sx={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.84rem' }}>
                                            {dest.desc}
                                        </Typography>
                                    </Box>
                                </Paper>
                            </Grid>
                        ))}
                    </Grid>

                    <Grid container spacing={4} alignItems="flex-start">
                        {/* Active Branch Hub Card */}
                        <Grid size={{ xs: 12, md: 5 }}>
                            <Paper
                                elevation={0}
                                sx={{
                                    p: 3.5,
                                    borderRadius: 4,
                                    bgcolor: isDark ? '#131D2F' : '#FFFFFF',
                                    border: 1,
                                    borderColor: isDark ? 'rgba(56,189,248,0.25)' : '#CCFBF1',
                                }}
                            >
                                <Typography variant="caption" sx={{ fontWeight: 850, textTransform: 'uppercase', color: isDark ? '#38BDF8' : '#0F766E' }}>
                                    Active Operational Hub
                                </Typography>
                                <Typography variant="h5" sx={{ fontWeight: 900, color: isDark ? '#F8FAFC' : '#0F172A', mt: 0.5, mb: 1 }}>
                                    {activeBranch?.name || `${branchLabel} Hub`}
                                </Typography>
                                <Typography variant="body2" sx={{ color: isDark ? '#CBD5E1' : '#334155', mb: 1.5 }}>
                                    {[activeBranch?.address_line, activeBranch?.city, activeBranch?.state, activeBranch?.pincode].filter(Boolean).join(', ')}
                                </Typography>
                                <Typography variant="caption" sx={{ display: 'block', color: isDark ? '#34D399' : '#059669', fontWeight: 750, mb: 2.5 }}>
                                    Hours: {activeBranch?.operating_hours_label || 'Open 24/7'}
                                </Typography>

                                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                                    <Button
                                        component="a"
                                        href={mapsUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        variant="outlined"
                                        size="small"
                                        startIcon={<DirectionsIcon />}
                                        sx={{ textTransform: 'none', fontWeight: 800, borderRadius: 2 }}
                                    >
                                        Directions ↗
                                    </Button>
                                    <Button
                                        component="a"
                                        href={`tel:${activeBranch?.phone || '+918660989586'}`}
                                        variant="outlined"
                                        size="small"
                                        startIcon={<PhoneIcon />}
                                        sx={{ textTransform: 'none', fontWeight: 800, borderRadius: 2 }}
                                    >
                                        {activeBranch?.phone || '+91 86609 89586'}
                                    </Button>
                                    <Button
                                        component="a"
                                        href={`https://wa.me/${whatsappDigits}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        variant="contained"
                                        size="small"
                                        startIcon={<WhatsAppIcon />}
                                        sx={{ textTransform: 'none', fontWeight: 800, borderRadius: 2, bgcolor: '#10B981', color: '#FFFFFF', '&:hover': { bgcolor: '#059669' } }}
                                    >
                                        WhatsApp
                                    </Button>
                                </Box>
                            </Paper>
                        </Grid>

                        {/* Collapsible FAQs */}
                        <Grid size={{ xs: 12, md: 7 }}>
                            <Typography variant="h5" sx={{ fontWeight: 900, color: isDark ? '#F8FAFC' : '#0F172A', mb: 2 }}>
                                Quick Answers for {branchLabel}
                            </Typography>
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                                {faqs.map((faq) => (
                                    <Accordion
                                        key={faq.q}
                                        elevation={0}
                                        sx={{
                                            borderRadius: '14px !important',
                                            bgcolor: isDark ? '#131D2F' : '#FFFFFF',
                                            border: 1,
                                            borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0',
                                            '&:before': { display: 'none' },
                                        }}
                                    >
                                        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                                            <Typography sx={{ fontWeight: 800, fontSize: '0.94rem', color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                                {faq.q}
                                            </Typography>
                                        </AccordionSummary>
                                        <AccordionDetails>
                                            <Typography variant="body2" sx={{ color: isDark ? '#94A3B8' : '#64748B', lineHeight: 1.6 }}>
                                                {faq.a}
                                            </Typography>
                                        </AccordionDetails>
                                    </Accordion>
                                ))}
                            </Box>
                        </Grid>
                    </Grid>
                </Box>
            </Box>
        </AppLayout>
    );
}
