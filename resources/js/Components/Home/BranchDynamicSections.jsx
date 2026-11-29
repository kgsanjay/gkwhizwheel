import React, { useMemo } from 'react';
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
    branches = [],
    branchServices = [],
    featuredBikes = [],
    featuredOtherServices = [],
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

    const handleBranchSwitch = (targetBranch) => {
        if (!targetBranch || targetBranch.slug === branchSlug) return;
        router.visit(`/?branch=${targetBranch.slug}`, {
            preserveScroll: true,
            preserveState: false,
        });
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
            a: `Our ${branchLabel} hub currently offers ${services.map((s) => s.label).join(', ')}. Switch branches anytime using the hub toggle.`,
        },
    ], [branchLabel, services]);

    const whatsappDigits = (activeBranch?.whatsapp_number || activeBranch?.whatsapp || activeBranch?.phone || '918660989586').replace(/\D/g, '');
    const mapsUrl = activeBranch?.google_maps_url
        || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${activeBranch?.name || branchLabel} ${activeBranch?.address_line || ''}`)}`;

    return (
        <>
            {/* SECTION 1: SERVICES OFFERED IN ACTIVE BRANCH */}
            <Box id="service-offerings" component="section" sx={{ py: 7, px: 4, bgcolor: isDark ? '#0B1120' : '#FFFFFF', borderTop: 1, borderBottom: 1, borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0' }}>
                <Box sx={{ maxWidth: 1440, mx: 'auto' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 2, mb: 4 }}>
                        <Box>
                            <Typography variant="caption" sx={{ fontWeight: 850, letterSpacing: '0.08em', textTransform: 'uppercase', color: isDark ? '#38BDF8' : '#0F766E' }}>
                                Branch Services
                            </Typography>
                            <Typography variant="h4" component="h2" sx={{ fontWeight: 900, color: isDark ? '#F8FAFC' : '#0F172A', mt: 0.5 }}>
                                Services Offered in {activeBranch?.name || branchLabel}
                            </Typography>
                        </Box>

                        {branches.length > 1 && (
                            <Paper
                                elevation={0}
                                sx={{
                                    display: 'inline-flex',
                                    p: 0.5,
                                    borderRadius: 9999,
                                    bgcolor: isDark ? '#131D2F' : '#F8FAFC',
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
                                                py: 0.65,
                                                borderRadius: 9999,
                                                textTransform: 'none',
                                                fontWeight: 800,
                                                fontSize: '0.82rem',
                                                bgcolor: isCurrent ? (isDark ? '#38BDF8' : '#0F766E') : 'transparent',
                                                color: isCurrent ? (isDark ? '#0F172A' : '#FFFFFF') : (isDark ? '#CBD5E1' : '#475569'),
                                                '&:hover': {
                                                    bgcolor: isCurrent
                                                        ? (isDark ? '#7DD3FC' : '#0D9488')
                                                        : (isDark ? 'rgba(255,255,255,0.06)' : '#E2E8F0'),
                                                },
                                            }}
                                        >
                                            {b.name || `${b.city} Hub`}
                                        </Button>
                                    );
                                })}
                            </Paper>
                        )}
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
                    <Box sx={{ maxWidth: 1440, mx: 'auto' }}>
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
        </>
    );
}
