import React, { useMemo } from 'react';
import { Link } from '@inertiajs/react';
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
import LocalGasStationIcon from '@mui/icons-material/LocalGasStation';
import SpeedIcon from '@mui/icons-material/Speed';
import ElectricBoltIcon from '@mui/icons-material/ElectricBolt';
import BikeFleetCardDesktop from '../Bikes/BikeFleetCardDesktop';
import GroupSelectionBar from '../Bikes/GroupSelectionBar';
import { useBikeGroupSelection } from '../../utils/useBikeGroupSelection';
import { getIstDate } from '../../utils/istDate';

import { useColorMode } from '../../theme/ColorModeContext';
import { getServicePlaceholder } from '../../utils/placeholder';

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
    branchServices = [],
    featuredBikes = [],
    featuredOtherServices = [],
    activeServiceSlug = 'bikes',
    startDate = '',
    endDate = '',
    pickupTime = '09:00',
    returnTime = '08:00',
    pickupPointId = '',
}) {
    const { mode } = useColorMode();
    const isDark = mode === 'dark';

    const branchLabel = activeBranch?.city || activeBranch?.name || 'Our Hub';
    const branchSlug = activeBranch?.slug || '';
    const branchPhone = activeBranch?.phone || '+91 86609 89586';
    const branchWhatsapp = (activeBranch?.whatsapp_number || activeBranch?.whatsapp || branchPhone).replace(/\D/g, '');

    const services = useMemo(() => (
        Array.isArray(branchServices) && branchServices.length > 0
            ? branchServices
            : (Array.isArray(activeBranch?.enabled_services) ? activeBranch.enabled_services : [])
    ), [branchServices, activeBranch]);

    const normalizedSlug = activeServiceSlug === 'guides' ? 'guide' : activeServiceSlug;
    const activeServiceObj = services.find((s) => s.slug === normalizedSlug) || services[0] || { slug: 'bikes', label: 'Bike Rentals' };
    const isBikeTab = activeServiceObj.slug === 'bikes';
    const isCabTab = activeServiceObj.slug === 'cabs';

    const matchingServiceItems = useMemo(() => {
        if (isBikeTab) return [];
        const targetSlug = activeServiceObj.slug === 'rooms' ? 'homestays' : (activeServiceObj.slug === 'guides' ? 'guide' : activeServiceObj.slug);
        return featuredOtherServices.filter((item) => item.service_slug === targetSlug);
    }, [isBikeTab, activeServiceObj.slug, featuredOtherServices]);

    const effectiveStartDate = startDate || getIstDate(0);
    const effectiveEndDate = endDate || getIstDate(1);
    const tripDays = useMemo(() => {
        const s = new Date(`${effectiveStartDate}T00:00:00`);
        const e = new Date(`${effectiveEndDate}T00:00:00`);
        const diff = Math.round((e - s) / 86400000);
        return diff > 0 ? diff : 1;
    }, [effectiveStartDate, effectiveEndDate]);

    const {
        quantities,
        selectedEntries,
        totalSelectedBikes,
        totalEstimatedAmount,
        increment,
        decrement,
        clear,
        buildGroupCheckoutUrl,
    } = useBikeGroupSelection({
        bikes: featuredBikes,
        branchKey: String(activeBranch?.id || branchSlug),
        startDate: effectiveStartDate,
        endDate: effectiveEndDate,
        days: tripDays,
    });

    const buildBikeUrl = (bike) => {
        const params = new URLSearchParams({
            pickup_store_id: String(activeBranch?.id || ''),
            return_store_id: String(activeBranch?.id || ''),
        });
        if (startDate) params.set('start_date', startDate);
        if (endDate) params.set('end_date', endDate);
        if (pickupTime) params.set('pickup_time', pickupTime);
        if (returnTime) params.set('return_time', returnTime);
        if (pickupPointId) params.set('pickup_point_id', String(pickupPointId));
        return `/services/bikes/models/${bike.id}/${bike.slug}?${params.toString()}`;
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
        if (branchSlug.includes('honnavar')) {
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
        }
        return [
            {
                name: `${branchLabel} Coastal Trails`,
                tag: 'Scenic Ride',
                distance: 'Near Hub',
                desc: `Explore beaches, cliff viewpoints, and coastal highways starting from ${activeBranch?.name || branchLabel}.`,
                image: '/images/explore/honnavar/eco-beach.webp',
                href: branchSlug ? `/${branchSlug}/services/bikes` : '/services/bikes',
            },
            {
                name: `${branchLabel} Heritage & Local Spots`,
                tag: 'Culture & Sightseeing',
                distance: 'Local Highlights',
                desc: `Discover iconic temples, forts, and local coastal cuisine around ${branchLabel}.`,
                image: '/images/explore/murudeshwar/murudeshwar-temple.webp',
                href: '/explore',
            },
            {
                name: 'Coastal Sunset & Beach Loops',
                tag: 'Half-Day Trip',
                distance: 'Flexible',
                desc: `Self-drive scooters or private AC cabs tailored around ${branchLabel}.`,
                image: '/images/explore/honnavar/apsarakonda-falls.webp',
                href: '/explore',
            },
        ];
    }, [branchSlug, branchLabel, activeBranch?.name]);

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
            a: `Our ${branchLabel} hub currently offers ${services.map((s) => s.label).join(', ')}. Switch branches anytime in the search bar or header.`,
        },
    ], [branchLabel, services]);

    const whatsappDigits = (activeBranch?.whatsapp_number || activeBranch?.whatsapp || activeBranch?.phone || '918660989586').replace(/\D/g, '');
    const mapsUrl = activeBranch?.google_maps_url
        || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${activeBranch?.name || branchLabel} ${activeBranch?.address_line || ''}`)}`;

    return (
        <>
            {/* SECTION 1: UNIFIED LIVE FLEET / SERVICE RESULTS (Directly below Search Bar) */}
            <Box id="live-fleet-catalog" component="section" sx={{ py: 6, px: 4, bgcolor: isDark ? '#0B1120' : '#FFFFFF', borderBottom: 1, borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0' }}>
                <Box sx={{ maxWidth: 1440, mx: 'auto' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', mb: 4, flexWrap: 'wrap', gap: 2 }}>
                        <Box>
                            <Typography variant="caption" sx={{ fontWeight: 850, letterSpacing: '0.08em', textTransform: 'uppercase', color: isDark ? '#38BDF8' : '#0F766E' }}>
                                {isBikeTab ? 'Real-Time Fleet Availability' : `Live ${activeServiceObj.label} in ${branchLabel}`}
                            </Typography>
                            <Typography variant="h4" component="h2" sx={{ fontWeight: 900, color: isDark ? '#F8FAFC' : '#0F172A', mt: 0.5 }}>
                                {isBikeTab
                                    ? `Available Bikes & Scooters at ${activeBranch?.name || branchLabel}`
                                    : isCabTab
                                        ? `Available Cabs & Taxis at ${activeBranch?.name || branchLabel}`
                                        : `${activeServiceObj.label} at ${activeBranch?.name || branchLabel}`}
                            </Typography>
                        </Box>
                        <Button
                            component={Link}
                            href={`/${branchSlug}/services/${activeServiceObj.slug}`}
                            endIcon={<ArrowForwardIcon />}
                            sx={{ textTransform: 'none', fontWeight: 800, color: isDark ? '#38BDF8' : '#0F766E' }}
                        >
                            View All {activeServiceObj.label}
                        </Button>
                    </Box>

                    {isBikeTab ? (
                        featuredBikes.length > 0 ? (
                            <Grid container spacing={3}>
                                {featuredBikes.map((bike) => (
                                    <Grid key={`bike-${bike.id}`} size={{ xs: 12, sm: 6, md: 3 }}>
                                        <BikeFleetCardDesktop
                                            bike={bike}
                                            detailUrl={buildBikeUrl(bike)}
                                            branchLabel={branchLabel}
                                            isDark={isDark}
                                            selectedQty={quantities[bike.id] || 0}
                                            onIncrement={increment}
                                            onDecrement={decrement}
                                        />
                                    </Grid>
                                ))}
                            </Grid>
                        ) : (
                            <Paper elevation={0} sx={{ p: 4, textAlign: 'center', borderRadius: 3.5, bgcolor: isDark ? '#131D2F' : '#F8FAFC', border: 1, borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0' }}>
                                <Typography variant="h6" sx={{ fontWeight: 850, color: isDark ? '#F8FAFC' : '#0F172A', mb: 1 }}>
                                    Fleet &amp; services updating soon for {activeBranch?.name || branchLabel} — call or WhatsApp our desk for instant booking
                                </Typography>
                                <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1.5, mt: 2 }}>
                                    <Button component="a" href={`tel:${branchPhone}`} variant="outlined" startIcon={<PhoneIcon />} sx={{ textTransform: 'none', fontWeight: 800 }}>
                                        Call {branchPhone}
                                    </Button>
                                    <Button component="a" href={`https://wa.me/${branchWhatsapp}`} target="_blank" rel="noreferrer" variant="contained" startIcon={<WhatsAppIcon />} sx={{ textTransform: 'none', fontWeight: 800, bgcolor: '#10B981', '&:hover': { bgcolor: '#059669' } }}>
                                        WhatsApp Desk
                                    </Button>
                                </Box>
                            </Paper>
                        )
                    ) : (
                        <Grid container spacing={3}>
                            {matchingServiceItems.length > 0 ? matchingServiceItems.map((item) => (
                                <Grid key={`svc-${item.id}`} size={{ xs: 12, sm: 6, md: 4 }}>
                                    <Card
                                        elevation={0}
                                        sx={{
                                            height: '100%',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            justifyContent: 'space-between',
                                            borderRadius: 4,
                                            overflow: 'hidden',
                                            bgcolor: isDark ? '#131D2F' : '#FFFFFF',
                                            border: 1,
                                            borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0',
                                        }}
                                    >
                                        <Box sx={{ position: 'relative', height: 200 }}>
                                            <Box
                                                component="img"
                                                src={item.image_url || getServicePlaceholder(item.service_slug)}
                                                alt={item.name}
                                                loading="lazy"
                                                sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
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
                                        <CardContent sx={{ p: 2.5, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                            <Box>
                                                <Typography variant="caption" sx={{ fontWeight: 800, textTransform: 'uppercase', color: isDark ? '#38BDF8' : '#0F766E' }}>
                                                    {item.category || activeServiceObj.label}
                                                </Typography>
                                                <Typography variant="h6" sx={{ fontWeight: 850, color: isDark ? '#F8FAFC' : '#0F172A', mt: 0.3, mb: 1 }}>
                                                    {item.name}
                                                </Typography>
                                                <Typography variant="body2" sx={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.84rem', mb: 2 }}>
                                                    {item.description}
                                                </Typography>
                                            </Box>
                                            <Box sx={{ pt: 2, borderTop: 1, borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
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
                                                    {isCabTab ? 'Book Cab' : 'Book Now'}
                                                </Button>
                                            </Box>
                                        </CardContent>
                                    </Card>
                                </Grid>
                            )) : (
                                <Grid size={{ xs: 12 }}>
                                    <Paper elevation={0} sx={{ p: 4, textAlign: 'center', borderRadius: 3.5, bgcolor: isDark ? '#131D2F' : '#F8FAFC', border: 1, borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0' }}>
                                        <Typography variant="h6" sx={{ fontWeight: 850, color: isDark ? '#F8FAFC' : '#0F172A', mb: 1 }}>
                                            Fleet &amp; services updating soon for {activeBranch?.name || branchLabel} — call or WhatsApp our desk for instant booking
                                        </Typography>
                                        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1.5, mt: 2 }}>
                                            <Button component="a" href={`tel:${branchPhone}`} variant="outlined" startIcon={<PhoneIcon />} sx={{ textTransform: 'none', fontWeight: 800 }}>
                                                Call {branchPhone}
                                            </Button>
                                            <Button component="a" href={`https://wa.me/${branchWhatsapp}`} target="_blank" rel="noreferrer" variant="contained" startIcon={<WhatsAppIcon />} sx={{ textTransform: 'none', fontWeight: 800, bgcolor: '#10B981', '&:hover': { bgcolor: '#059669' } }}>
                                                WhatsApp Desk
                                            </Button>
                                        </Box>
                                    </Paper>
                                </Grid>
                            )}
                        </Grid>
                    )}
                </Box>
            </Box>

            {/* SECTION 2: ALL SERVICES AT ACTIVE BRANCH (1:1 with sub-header bar) */}
            <Box id="service-offerings" component="section" sx={{ py: 7, px: 4, bgcolor: isDark ? '#0D1527' : '#F8FAFC', borderBottom: 1, borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0' }}>
                <Box sx={{ maxWidth: 1440, mx: 'auto' }}>
                    <Box sx={{ mb: 4 }}>
                        <Typography variant="caption" sx={{ fontWeight: 850, letterSpacing: '0.08em', textTransform: 'uppercase', color: isDark ? '#38BDF8' : '#0F766E' }}>
                            Branch Services
                        </Typography>
                        <Typography variant="h4" component="h2" sx={{ fontWeight: 900, color: isDark ? '#F8FAFC' : '#0F172A', mt: 0.5 }}>
                            All Services at {activeBranch?.name || branchLabel}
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
                                        bgcolor: isDark ? '#131D2F' : '#FFFFFF',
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
                <Box sx={{ maxWidth: 1440, mx: 'auto' }}>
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
                                    <Button component="a" href={mapsUrl} target="_blank" rel="noreferrer" variant="outlined" size="small" startIcon={<DirectionsIcon />} sx={{ textTransform: 'none', fontWeight: 800, borderRadius: 2 }}>
                                        Directions ↗
                                    </Button>
                                    <Button component="a" href={`tel:${activeBranch?.phone || '+918660989586'}`} variant="outlined" size="small" startIcon={<PhoneIcon />} sx={{ textTransform: 'none', fontWeight: 800, borderRadius: 2 }}>
                                        {activeBranch?.phone || '+91 86609 89586'}
                                    </Button>
                                    <Button component="a" href={`https://wa.me/${whatsappDigits}`} target="_blank" rel="noreferrer" variant="contained" size="small" startIcon={<WhatsAppIcon />} sx={{ textTransform: 'none', fontWeight: 800, borderRadius: 2, bgcolor: '#10B981', color: '#FFFFFF', '&:hover': { bgcolor: '#059669' } }}>
                                        WhatsApp
                                    </Button>
                                </Box>
                            </Paper>
                        </Grid>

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

            <GroupSelectionBar
                selectedEntries={selectedEntries}
                totalSelectedBikes={totalSelectedBikes}
                totalAmount={totalEstimatedAmount}
                checkoutUrl={buildGroupCheckoutUrl({
                    pickupStoreId: activeBranch?.id || '',
                    returnStoreId: activeBranch?.id || '',
                    startDate: effectiveStartDate,
                    endDate: effectiveEndDate,
                    pickupTime,
                    returnTime,
                    pickupPointId,
                })}
                onClear={clear}
                isDark={isDark}
            />
        </>
    );
}
