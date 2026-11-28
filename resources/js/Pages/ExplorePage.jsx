import React, { useEffect, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    Accordion,
    AccordionDetails,
    AccordionSummary,
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    Grid,
    Paper,
    Stack,
    Typography,
    useTheme,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExploreIcon from '@mui/icons-material/Explore';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import AppLayout from '../Layouts/AppLayout';
import { EXPLORE_PLACES, EXPLORE_TOWNS, getTownPlaces } from '../data/explorePlaces';

const CATEGORY_COLORS = {
    Nature: '#10B981',
    Beach: '#0EA5E9',
    Adventure: '#F59E0B',
    History: '#8B5CF6',
    Temple: '#EC4899',
};

const TOWN_LABELS = {
    honnavar: 'Honnavar',
    kumta: 'Kumta',
    gokarna: 'Gokarna',
    bhatkal: 'Bhatkal',
};

const TOURISM_FAQS = [
    {
        q: 'What is the best time to visit Honnavar, Kumta, Gokarna & Bhatkal?',
        a: 'October to May offers pleasant coastal weather ideal for beaches, backwater cruises, and highway rides. Monsoon (June to September) transforms Apsarakonda Falls, Yana Caves, and the Western Ghats into lush green landscapes.',
    },
    {
        q: 'Can I ride a rental bike from Honnavar to Murudeshwar, Kumta, and Gokarna?',
        a: 'Yes! All GK WhizWheel rental bikes and cabs have full Karnataka permits to travel anywhere along the coastal circuit including Murudeshwar (27 km), Kumta (20 km), Gokarna (48 km), Yana Caves, Jog Falls (60 km), and Goa.',
    },
    {
        q: 'Can I bundle multiple services into an All-in-One Vacation Package?',
        a: 'Yes! With our custom Karavali Vacation Packages, you can bundle Bikes or Cabs + Riverfront Homestay + Sharavathi Boat Cruise + Netrani Scuba into a single itinerary with a dedicated local trip coordinator.',
    },
    {
        q: 'Can I get vehicle pickup or drop right at the Railway Station or Bus Stand?',
        a: 'Yes! We operate hubs in Honnavar (Palya Main Rd) and Murudeshwar (Temple Main Rd, near KSRTC Bus Stand), and coordinate station/bus-stand pickup (+91 86609 89586 / +91 78920 94155).',
    },
];

export default function ExplorePage({ initialTown = 'all' }) {
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const [selectedTown, setSelectedTown] = useState(initialTown || 'all');

    useEffect(() => {
        setSelectedTown(initialTown || 'all');
    }, [initialTown]);

    const handleTownFilter = (townSlug) => {
        setSelectedTown(townSlug);
        const nextUrl = townSlug === 'all' ? '/explore' : `/explore/${townSlug}`;
        if (typeof window !== 'undefined' && window.location.pathname !== nextUrl) {
            window.history.replaceState(null, '', nextUrl);
        }
    };

    const activeTownMeta = EXPLORE_TOWNS.find((t) => t.slug === selectedTown) || EXPLORE_TOWNS[0];
    const filteredPlaces = getTownPlaces(selectedTown);

    const getTownCount = (townSlug) =>
        townSlug === 'all'
            ? EXPLORE_PLACES.length
            : EXPLORE_PLACES.filter((p) => p.town === townSlug).length;

    return (
        <AppLayout>
            <Head>
                <title>{`${activeTownMeta.headline} — Coastal Karnataka Travel Guide | GK WhizWheels`}</title>
                <meta name="description" content={activeTownMeta.subtitle} />
            </Head>

            <Box sx={{ maxWidth: '1440px', width: '100%', mx: 'auto', px: { xs: 2, sm: 3, md: 4 }, pt: { xs: 3.5, md: 6 }, pb: 10 }}>
                {/* Hero Header */}
                <Box sx={{ textAlign: 'center', mb: { xs: 4, md: 5 } }}>
                    <Box
                        sx={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 0.8,
                            px: 2,
                            py: 0.6,
                            borderRadius: 9999,
                            bgcolor: isDark ? 'rgba(245, 158, 11, 0.15)' : '#FEF3C7',
                            border: '1px solid rgba(245, 158, 11, 0.35)',
                            color: isDark ? '#FBBF24' : '#B45309',
                            fontWeight: 800,
                            fontSize: '0.8rem',
                            letterSpacing: '0.06em',
                            textTransform: 'uppercase',
                            mb: 2,
                        }}
                    >
                        <ExploreIcon sx={{ fontSize: 17 }} />
                        Coastal Karnataka Travel Guide
                    </Box>
                    <Typography
                        variant="h2"
                        component="h1"
                        sx={{
                            fontWeight: 950,
                            color: isDark ? '#FFFFFF' : '#0F172A',
                            letterSpacing: '-0.02em',
                            fontSize: { xs: '2rem', sm: '2.7rem', md: '3.3rem' },
                            mb: 1.5,
                        }}
                    >
                        {activeTownMeta.headline}
                    </Typography>
                    <Typography
                        variant="body1"
                        sx={{
                            color: isDark ? '#CBD5E1' : '#475569',
                            maxWidth: 760,
                            mx: 'auto',
                            fontSize: { xs: '0.96rem', md: '1.1rem' },
                            lineHeight: 1.7,
                        }}
                    >
                        {activeTownMeta.subtitle}
                    </Typography>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="center" sx={{ mt: 3 }}>
                        <Button
                            variant="contained"
                            component={Link}
                            href={selectedTown === 'bhatkal' ? '/murudeshwar/services/bikes' : '/honnavar/services/bikes'}
                            startIcon={<TwoWheelerIcon />}
                            sx={{
                                bgcolor: '#F59E0B',
                                color: '#0F172A',
                                fontWeight: 800,
                                px: 3,
                                py: 1.2,
                                borderRadius: 2.5,
                                '&:hover': { bgcolor: '#D97706' },
                            }}
                        >
                            Book Your Bike for Exploring
                        </Button>
                        <Button
                            variant="outlined"
                            component={Link}
                            href="/services/cabs"
                            startIcon={<DirectionsCarIcon />}
                            sx={{
                                borderColor: isDark ? 'rgba(255,255,255,0.2)' : '#CBD5E1',
                                color: isDark ? '#FFFFFF' : '#0F172A',
                                fontWeight: 700,
                                px: 3,
                                py: 1.2,
                                borderRadius: 2.5,
                            }}
                        >
                            Book Coastal Cabs
                        </Button>
                    </Stack>
                </Box>

                {/* Town Filter Bar */}
                <Box
                    sx={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'center',
                        gap: 1.2,
                        mb: { xs: 4, md: 5 },
                    }}
                >
                    {EXPLORE_TOWNS.map((town) => {
                        const isActive = selectedTown === town.slug;
                        const count = getTownCount(town.slug);
                        return (
                            <Button
                                key={town.slug}
                                onClick={() => handleTownFilter(town.slug)}
                                variant={isActive ? 'contained' : 'outlined'}
                                sx={{
                                    borderRadius: 9999,
                                    px: 2.4,
                                    py: 0.9,
                                    fontWeight: 800,
                                    fontSize: '0.86rem',
                                    textTransform: 'none',
                                    bgcolor: isActive
                                        ? '#F59E0B'
                                        : isDark
                                        ? 'rgba(255,255,255,0.04)'
                                        : '#FFFFFF',
                                    color: isActive
                                        ? '#0F172A'
                                        : isDark
                                        ? '#E2E8F0'
                                        : '#334155',
                                    borderColor: isActive
                                        ? '#F59E0B'
                                        : isDark
                                        ? 'rgba(255,255,255,0.14)'
                                        : '#CBD5E1',
                                    boxShadow: isActive ? '0 8px 20px -6px rgba(245, 158, 11, 0.45)' : 'none',
                                    '&:hover': {
                                        bgcolor: isActive
                                            ? '#D97706'
                                            : isDark
                                            ? 'rgba(255,255,255,0.08)'
                                            : '#F8FAFC',
                                        borderColor: '#F59E0B',
                                    },
                                }}
                            >
                                {town.name} ({count})
                            </Button>
                        );
                    })}
                </Box>

                {/* Destinations Grid */}
                <Grid container spacing={3.5} sx={{ mb: 10 }}>
                    {filteredPlaces.map((place) => {
                        const accentColor = CATEGORY_COLORS[place.category] || '#0EA5E9';
                        const detailHref = `/explore/${place.town}/${place.slug}`;

                        return (
                            <Grid key={`${place.town}-${place.slug}`} size={{ xs: 12, sm: 6, md: 4 }}>
                                <Card
                                    sx={{
                                        height: '100%',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        borderRadius: 4,
                                        bgcolor: isDark ? 'rgba(26, 34, 53, 0.85)' : '#FFFFFF',
                                        border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E2E8F0',
                                        boxShadow: isDark
                                            ? '0 10px 30px -10px rgba(0, 0, 0, 0.5)'
                                            : '0 8px 24px -6px rgba(15, 23, 42, 0.06)',
                                        overflow: 'hidden',
                                        transition: 'all 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
                                        '&:hover': {
                                            transform: 'translateY(-6px)',
                                            borderColor: accentColor,
                                            boxShadow: isDark
                                                ? `0 20px 40px -10px ${accentColor}35`
                                                : `0 20px 40px -10px ${accentColor}25`,
                                            '& .place-img': {
                                                transform: 'scale(1.07)',
                                            },
                                        },
                                    }}
                                >
                                    <Box
                                        component={Link}
                                        href={detailHref}
                                        sx={{ position: 'relative', width: '100%', aspectRatio: '4 / 3', bgcolor: '#0F172A', overflow: 'hidden', display: 'block' }}
                                    >
                                        <Box
                                            component="img"
                                            className="place-img"
                                            src={place.image}
                                            loading="lazy"
                                            alt={place.title}
                                            sx={{
                                                width: '100%',
                                                height: '100%',
                                                objectFit: 'cover',
                                                transition: 'transform 0.7s cubic-bezier(0.16, 1, 0.3, 1)',
                                            }}
                                        />
                                        <Box
                                            sx={{
                                                position: 'absolute',
                                                inset: 0,
                                                background:
                                                    'linear-gradient(180deg, rgba(15,23,42,0.55) 0%, rgba(15,23,42,0.08) 45%, rgba(15,23,42,0.85) 100%)',
                                            }}
                                        />
                                        <Box
                                            sx={{
                                                position: 'absolute',
                                                top: 12,
                                                left: 12,
                                                right: 12,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                gap: 1,
                                            }}
                                        >
                                            <Box
                                                sx={{
                                                    px: 1.4,
                                                    py: 0.45,
                                                    borderRadius: 9999,
                                                    bgcolor: 'rgba(15, 23, 42, 0.85)',
                                                    backdropFilter: 'blur(10px)',
                                                    border: '1px solid rgba(255, 255, 255, 0.2)',
                                                    color: '#FFFFFF',
                                                    fontWeight: 800,
                                                    fontSize: '0.74rem',
                                                }}
                                            >
                                                {TOWN_LABELS[place.town] || place.town}
                                            </Box>
                                            <Box
                                                sx={{
                                                    px: 1.4,
                                                    py: 0.45,
                                                    borderRadius: 9999,
                                                    bgcolor: 'rgba(15, 23, 42, 0.85)',
                                                    backdropFilter: 'blur(10px)',
                                                    border: `1.5px solid ${accentColor}`,
                                                    color: '#FFFFFF',
                                                    fontWeight: 800,
                                                    fontSize: '0.74rem',
                                                }}
                                            >
                                                {place.category}
                                            </Box>
                                        </Box>
                                        <Box
                                            sx={{
                                                position: 'absolute',
                                                bottom: 12,
                                                left: 12,
                                                right: 12,
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 0.6,
                                                color: '#F8FAFC',
                                                fontSize: '0.78rem',
                                                fontWeight: 700,
                                            }}
                                        >
                                            <LocationOnIcon sx={{ fontSize: 15, color: '#FBBF24' }} />
                                            <span>{place.distance}</span>
                                        </Box>
                                    </Box>

                                    <CardContent
                                        sx={{
                                            p: 3,
                                            flexGrow: 1,
                                            display: 'flex',
                                            flexDirection: 'column',
                                            justifyContent: 'space-between',
                                        }}
                                    >
                                        <Box>
                                            <Typography
                                                variant="h5"
                                                component={Link}
                                                href={detailHref}
                                                sx={{
                                                    display: 'block',
                                                    textDecoration: 'none',
                                                    fontWeight: 900,
                                                    color: isDark ? '#FFFFFF' : '#0F172A',
                                                    letterSpacing: '-0.02em',
                                                    lineHeight: 1.25,
                                                    fontSize: '1.2rem',
                                                    mb: 1,
                                                    '&:hover': { color: accentColor },
                                                }}
                                            >
                                                {place.title}
                                            </Typography>
                                            <Typography
                                                variant="body2"
                                                sx={{
                                                    color: isDark ? '#CBD5E1' : '#334155',
                                                    fontSize: '0.88rem',
                                                    lineHeight: 1.6,
                                                    mb: 2,
                                                }}
                                            >
                                                {place.shortDesc}
                                            </Typography>

                                            {place.rideInfo && (
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.7, mb: 2, color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.78rem', fontWeight: 600 }}>
                                                    <AccessTimeIcon sx={{ fontSize: 15, color: accentColor }} />
                                                    <span>{place.rideInfo}</span>
                                                </Box>
                                            )}
                                        </Box>

                                        <Button
                                            component={Link}
                                            href={detailHref}
                                            endIcon={<ArrowForwardIcon sx={{ fontSize: 16 }} />}
                                            sx={{
                                                justifyContent: 'flex-start',
                                                p: 0,
                                                color: isDark ? '#38BDF8' : '#0284C7',
                                                fontWeight: 800,
                                                fontSize: '0.88rem',
                                                textTransform: 'none',
                                                textDecoration: 'none',
                                                '&:hover': {
                                                    bgcolor: 'transparent',
                                                    textDecoration: 'underline',
                                                    color: accentColor,
                                                },
                                            }}
                                        >
                                            Read Full Guide
                                        </Button>
                                    </CardContent>
                                </Card>
                            </Grid>
                        );
                    })}
                </Grid>

                {/* Tourism FAQs Section */}
                <Box sx={{ maxWidth: 860, mx: 'auto', mb: 8 }}>
                    <Box sx={{ textAlign: 'center', mb: 4 }}>
                        <Chip
                            label="Trip Planning & Travel FAQ"
                            sx={{ bgcolor: 'rgba(245, 158, 11, 0.12)', color: '#F59E0B', fontWeight: 700, mb: 1 }}
                        />
                        <Typography variant="h4" component="h2" sx={{ fontWeight: 900, color: isDark ? '#FFFFFF' : '#0F172A', letterSpacing: '-0.02em', mb: 1 }}>
                            Coastal Karnataka Travel Questions & Answers
                        </Typography>
                        <Typography variant="body2" sx={{ color: isDark ? '#CBD5E1' : '#475569' }}>
                            Everything you need to know about sightseeing, permits, routes, and bundled vacation packages.
                        </Typography>
                    </Box>

                    {TOURISM_FAQS.map((faq, fIdx) => (
                        <Accordion
                            key={fIdx}
                            defaultExpanded={fIdx === 0}
                            sx={{
                                bgcolor: isDark ? '#131D2F' : '#FFFFFF',
                                color: isDark ? '#FFFFFF' : '#0F172A',
                                mb: 2,
                                borderRadius: '12px !important',
                                border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E2E8F0',
                                '&:before': { display: 'none' },
                            }}
                        >
                            <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: '#F59E0B' }} />}>
                                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                                    {faq.q}
                                </Typography>
                            </AccordionSummary>
                            <AccordionDetails sx={{ pt: 0 }}>
                                <Typography variant="body2" sx={{ color: isDark ? '#CBD5E1' : '#334155', lineHeight: 1.7 }}>
                                    {faq.a}
                                </Typography>
                            </AccordionDetails>
                        </Accordion>
                    ))}
                </Box>

                {/* Ready to Explore CTA Box */}
                <Paper
                    sx={{
                        p: { xs: 4, md: 6 },
                        borderRadius: 4,
                        textAlign: 'center',
                        bgcolor: isDark ? 'rgba(30, 41, 59, 0.6)' : '#FFFBEB',
                        border: isDark ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid #FDE68A',
                    }}
                >
                    <Typography variant="h4" sx={{ fontWeight: 900, color: isDark ? '#FFFFFF' : '#0F172A', mb: 1.5 }}>
                        Ready to Explore Coastal Karnataka on Two Wheels?
                    </Typography>
                    <Typography variant="body1" sx={{ color: isDark ? '#CBD5E1' : '#475569', maxWidth: 640, mx: 'auto', mb: 3 }}>
                        Pick up your sanitized rental bike at our Honnavar (Palya Main Rd) or Murudeshwar (Temple Main Rd) Hub and hit the coastal highway.
                    </Typography>
                    <Button
                        variant="contained"
                        component={Link}
                        href="/services/bikes"
                        size="large"
                        startIcon={<TwoWheelerIcon />}
                        sx={{
                            bgcolor: '#F59E0B',
                            color: '#0F172A',
                            fontWeight: 800,
                            px: 4,
                            py: 1.4,
                            borderRadius: 2.5,
                            fontSize: '1rem',
                            '&:hover': { bgcolor: '#D97706' },
                        }}
                    >
                        Book Your Bike Now →
                    </Button>
                </Paper>
            </Box>
        </AppLayout>
    );
}
