import React from 'react';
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
    Divider,
    Grid,
    Paper,
    Stack,
    Typography,
    useTheme,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import WbSunnyIcon from '@mui/icons-material/WbSunny';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import ExploreIcon from '@mui/icons-material/Explore';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AppLayout from '../Layouts/AppLayout';
import { findExplorePlace, getTownPlaces } from '../data/explorePlaces';

const TOWN_NAMES = {
    honnavar: 'Honnavar',
    kumta: 'Kumta',
    gokarna: 'Gokarna',
    bhatkal: 'Bhatkal',
};

export default function ExplorePlaceDetail({ town, slug }) {
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const place = findExplorePlace(town, slug);

    if (!place) {
        return (
            <AppLayout>
                <Head title="Place Not Found — GK WhizWheels" />
                <Box sx={{ maxWidth: 720, mx: 'auto', px: 3, py: 12, textAlign: 'center' }}>
                    <Typography variant="h4" sx={{ fontWeight: 900, mb: 2 }}>
                        Destination Not Found
                    </Typography>
                    <Button component={Link} href="/explore" variant="contained" sx={{ bgcolor: '#F59E0B', color: '#0F172A', fontWeight: 800 }}>
                        Back to Explore
                    </Button>
                </Box>
            </AppLayout>
        );
    }

    const townName = TOWN_NAMES[place.town] || place.town;
    const morePlaces = getTownPlaces(place.town).filter((p) => p.slug !== place.slug);
    const bikeHubUrl = place.town === 'bhatkal' ? '/murudeshwar/services/bikes' : '/honnavar/services/bikes';
    const mapsUrl = `https://www.google.com/maps?q=${place.lat},${place.lng}`;

    return (
        <AppLayout>
            <Head>
                <title>{`${place.title} — ${townName} Travel Guide | GK WhizWheels`}</title>
                <meta name="description" content={place.shortDesc || place.overview?.slice(0, 155)} />
            </Head>

            <Box sx={{ maxWidth: '1280px', width: '100%', mx: 'auto', px: { xs: 2, sm: 3, md: 4 }, pt: { xs: 2.5, md: 4 }, pb: 10 }}>
                {/* Breadcrumbs */}
                <Box
                    sx={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: 1,
                        fontSize: '0.82rem',
                        color: isDark ? '#94A3B8' : '#64748B',
                        mb: 2.5,
                    }}
                >
                    <Link href="/" style={{ color: 'inherit', textDecoration: 'none' }}>Home</Link>
                    <span>›</span>
                    <Link href="/explore" style={{ color: 'inherit', textDecoration: 'none' }}>Explore</Link>
                    <span>›</span>
                    <Link href={`/explore/${place.town}`} style={{ color: 'inherit', textDecoration: 'none' }}>{townName}</Link>
                    <span>›</span>
                    <Typography component="span" sx={{ fontWeight: 700, fontSize: 'inherit', color: isDark ? '#F8FAFC' : '#0F172A' }}>
                        {place.title}
                    </Typography>
                </Box>

                {/* Hero Banner */}
                <Box
                    sx={{
                        position: 'relative',
                        borderRadius: 4,
                        overflow: 'hidden',
                        height: { xs: 260, sm: 360, md: 440 },
                        mb: 4,
                        bgcolor: '#0F172A',
                        boxShadow: '0 20px 40px -15px rgba(15, 23, 42, 0.3)',
                    }}
                >
                    <Box
                        component="img"
                        src={place.image}
                        alt={place.title}
                        sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <Box
                        sx={{
                            position: 'absolute',
                            inset: 0,
                            background: 'linear-gradient(180deg, rgba(15,23,42,0.18) 0%, rgba(15,23,42,0.45) 55%, rgba(15,23,42,0.92) 100%)',
                        }}
                    />
                    <Box
                        sx={{
                            position: 'absolute',
                            bottom: { xs: 20, md: 36 },
                            left: { xs: 20, md: 36 },
                            right: { xs: 20, md: 36 },
                        }}
                    >
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
                            <Chip
                                label={townName}
                                size="small"
                                sx={{ bgcolor: '#F59E0B', color: '#0F172A', fontWeight: 800 }}
                            />
                            <Chip
                                label={place.category}
                                size="small"
                                sx={{ bgcolor: 'rgba(255,255,255,0.18)', backdropFilter: 'blur(8px)', color: '#FFFFFF', fontWeight: 700 }}
                            />
                        </Box>
                        <Typography
                            variant="h1"
                            sx={{
                                color: '#FFFFFF',
                                fontWeight: 950,
                                fontSize: { xs: '1.75rem', sm: '2.4rem', md: '3rem' },
                                letterSpacing: '-0.02em',
                                lineHeight: 1.15,
                                mb: 1.2,
                            }}
                        >
                            {place.title}
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2.5, color: '#E2E8F0', fontSize: '0.88rem', fontWeight: 600 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
                                <LocationOnIcon sx={{ fontSize: 18, color: '#FBBF24' }} />
                                <span>{place.distance}</span>
                            </Box>
                            {place.rideInfo && (
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6 }}>
                                    <AccessTimeIcon sx={{ fontSize: 18, color: '#38BDF8' }} />
                                    <span>{place.rideInfo}</span>
                                </Box>
                            )}
                        </Box>
                    </Box>
                </Box>

                {/* Main Content + Sidebar */}
                <Grid container spacing={4} sx={{ mb: 8 }}>
                    {/* Left Column */}
                    <Grid size={{ xs: 12, md: 8 }}>
                        <Stack spacing={3.5}>
                            {/* Overview */}
                            <Paper
                                sx={{
                                    p: { xs: 2.5, md: 4 },
                                    borderRadius: 3.5,
                                    bgcolor: isDark ? 'rgba(26, 34, 53, 0.85)' : '#FFFFFF',
                                    border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #E2E8F0',
                                }}
                            >
                                <Typography variant="h5" component="h2" sx={{ fontWeight: 900, mb: 1.5, color: isDark ? '#FFFFFF' : '#0F172A' }}>
                                    Overview
                                </Typography>
                                <Typography variant="body1" sx={{ color: isDark ? '#CBD5E1' : '#334155', lineHeight: 1.8 }}>
                                    {place.overview}
                                </Typography>
                            </Paper>

                            {/* What to do here */}
                            {place.whatToDo && (
                                <Paper
                                    sx={{
                                        p: { xs: 2.5, md: 4 },
                                        borderRadius: 3.5,
                                        bgcolor: isDark ? 'rgba(26, 34, 53, 0.85)' : '#FFFFFF',
                                        border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #E2E8F0',
                                    }}
                                >
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                                        <ExploreIcon sx={{ color: '#0EA5E9' }} />
                                        <Typography variant="h5" component="h2" sx={{ fontWeight: 900, color: isDark ? '#FFFFFF' : '#0F172A' }}>
                                            What to do here?
                                        </Typography>
                                    </Box>
                                    <Typography variant="body1" sx={{ color: isDark ? '#CBD5E1' : '#334155', lineHeight: 1.8 }}>
                                        {place.whatToDo}
                                    </Typography>
                                </Paper>
                            )}

                            {/* Story & History */}
                            {place.story && (
                                <Paper
                                    sx={{
                                        p: { xs: 2.5, md: 4 },
                                        borderRadius: 3.5,
                                        bgcolor: isDark ? 'rgba(26, 34, 53, 0.85)' : '#FFFFFF',
                                        border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #E2E8F0',
                                    }}
                                >
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                                        <AutoStoriesIcon sx={{ color: '#8B5CF6' }} />
                                        <Typography variant="h5" component="h2" sx={{ fontWeight: 900, color: isDark ? '#FFFFFF' : '#0F172A' }}>
                                            Story & History
                                        </Typography>
                                    </Box>
                                    <Typography variant="body1" sx={{ color: isDark ? '#CBD5E1' : '#334155', lineHeight: 1.8 }}>
                                        {place.story}
                                    </Typography>
                                </Paper>
                            )}

                            {/* Important Tips */}
                            {place.tips?.length > 0 && (
                                <Paper
                                    sx={{
                                        p: { xs: 2.5, md: 4 },
                                        borderRadius: 3.5,
                                        bgcolor: isDark ? 'rgba(26, 34, 53, 0.85)' : '#FFFFFF',
                                        border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #E2E8F0',
                                    }}
                                >
                                    <Typography variant="h5" component="h2" sx={{ fontWeight: 900, mb: 2, color: isDark ? '#FFFFFF' : '#0F172A' }}>
                                        Important Tips
                                    </Typography>
                                    <Stack spacing={1.5}>
                                        {place.tips.map((tip, idx) => (
                                            <Box key={idx} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.2 }}>
                                                <CheckCircleIcon sx={{ color: '#10B981', fontSize: 20, mt: 0.25, flexShrink: 0 }} />
                                                <Typography variant="body2" sx={{ color: isDark ? '#CBD5E1' : '#334155', lineHeight: 1.65, fontSize: '0.95rem' }}>
                                                    {tip}
                                                </Typography>
                                            </Box>
                                        ))}
                                    </Stack>
                                </Paper>
                            )}

                            {/* FAQs */}
                            {place.faqs?.length > 0 && (
                                <Box>
                                    <Typography variant="h5" component="h2" sx={{ fontWeight: 900, mb: 2, color: isDark ? '#FFFFFF' : '#0F172A' }}>
                                        Frequently Asked Questions
                                    </Typography>
                                    {place.faqs.map((faq, idx) => (
                                        <Accordion
                                            key={idx}
                                            defaultExpanded={idx === 0}
                                            sx={{
                                                bgcolor: isDark ? '#131D2F' : '#FFFFFF',
                                                color: isDark ? '#FFFFFF' : '#0F172A',
                                                mb: 1.5,
                                                borderRadius: '12px !important',
                                                border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #E2E8F0',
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
                            )}
                        </Stack>
                    </Grid>

                    {/* Right Sidebar */}
                    <Grid size={{ xs: 12, md: 4 }}>
                        <Stack spacing={3} sx={{ position: { md: 'sticky' }, top: { md: 96 } }}>
                            {/* Rider's Info */}
                            <Paper
                                sx={{
                                    p: 3,
                                    borderRadius: 3.5,
                                    bgcolor: isDark ? 'rgba(26, 34, 53, 0.85)' : '#FFFFFF',
                                    border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #E2E8F0',
                                }}
                            >
                                <Typography variant="h6" sx={{ fontWeight: 900, mb: 2, color: isDark ? '#FFFFFF' : '#0F172A' }}>
                                    Rider&apos;s Info &amp; Location
                                </Typography>
                                <Stack spacing={2}>
                                    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.2 }}>
                                        <LocationOnIcon sx={{ color: '#F59E0B', fontSize: 20, mt: 0.2 }} />
                                        <Box>
                                            <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B', fontWeight: 700, display: 'block' }}>
                                                Distance
                                            </Typography>
                                            <Typography variant="body2" sx={{ fontWeight: 700, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                                {place.locationText || place.distance}
                                            </Typography>
                                        </Box>
                                    </Box>
                                    {place.rideInfo && (
                                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.2 }}>
                                            <AccessTimeIcon sx={{ color: '#0EA5E9', fontSize: 20, mt: 0.2 }} />
                                            <Box>
                                                <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B', fontWeight: 700, display: 'block' }}>
                                                    Ride Time
                                                </Typography>
                                                <Typography variant="body2" sx={{ fontWeight: 700, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                                    {place.rideInfo}
                                                </Typography>
                                            </Box>
                                        </Box>
                                    )}
                                    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.2 }}>
                                        <WbSunnyIcon sx={{ color: '#10B981', fontSize: 20, mt: 0.2 }} />
                                        <Box>
                                            <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B', fontWeight: 700, display: 'block' }}>
                                                Best Time to Visit
                                            </Typography>
                                            <Typography variant="body2" sx={{ fontWeight: 700, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                                {place.bestTime || 'Oct - May (Morning & Sunset)'}
                                            </Typography>
                                        </Box>
                                    </Box>
                                </Stack>

                                <Divider sx={{ my: 2.5 }} />

                                <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B', display: 'block', mb: 1.2 }}>
                                    Coordinates: {place.lat}, {place.lng}
                                </Typography>
                                <Button
                                    component="a"
                                    href={mapsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    fullWidth
                                    variant="outlined"
                                    endIcon={<OpenInNewIcon fontSize="small" />}
                                    sx={{
                                        borderRadius: 2.5,
                                        fontWeight: 800,
                                        textTransform: 'none',
                                        borderColor: isDark ? 'rgba(255,255,255,0.2)' : '#CBD5E1',
                                        color: isDark ? '#FFFFFF' : '#0F172A',
                                    }}
                                >
                                    Open in Google Maps
                                </Button>
                            </Paper>

                            {/* Booking CTA Card */}
                            <Paper
                                sx={{
                                    p: 3,
                                    borderRadius: 3.5,
                                    bgcolor: isDark ? 'rgba(245, 158, 11, 0.12)' : '#FFFBEB',
                                    border: isDark ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid #FDE68A',
                                }}
                            >
                                <Typography variant="h6" sx={{ fontWeight: 900, mb: 1, color: isDark ? '#FFFFFF' : '#0F172A' }}>
                                    Visit {place.title} with GK WhizWheels
                                </Typography>
                                <Typography variant="body2" sx={{ color: isDark ? '#CBD5E1' : '#475569', mb: 2.5, lineHeight: 1.6 }}>
                                    Rent a well-maintained scooter/bike with ₹0 deposit & 1 complimentary ISI helmet, or book a coastal cab with an experienced local driver.
                                </Typography>
                                <Stack spacing={1.2}>
                                    <Button
                                        component={Link}
                                        href={bikeHubUrl}
                                        fullWidth
                                        variant="contained"
                                        startIcon={<TwoWheelerIcon />}
                                        sx={{
                                            bgcolor: '#F59E0B',
                                            color: '#0F172A',
                                            fontWeight: 800,
                                            py: 1.15,
                                            borderRadius: 2.5,
                                            '&:hover': { bgcolor: '#D97706' },
                                        }}
                                    >
                                        Rent a Bike
                                    </Button>
                                    <Button
                                        component={Link}
                                        href="/services/cabs"
                                        fullWidth
                                        variant="outlined"
                                        startIcon={<DirectionsCarIcon />}
                                        sx={{
                                            borderColor: isDark ? 'rgba(255,255,255,0.22)' : '#CBD5E1',
                                            color: isDark ? '#FFFFFF' : '#0F172A',
                                            fontWeight: 700,
                                            py: 1.05,
                                            borderRadius: 2.5,
                                        }}
                                    >
                                        Book a Cab
                                    </Button>
                                </Stack>
                            </Paper>
                        </Stack>
                    </Grid>
                </Grid>

                {/* More to explore in {Town} */}
                {morePlaces.length > 0 && (
                    <Box sx={{ mt: 6 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, mb: 3 }}>
                            <Typography variant="h4" component="h2" sx={{ fontWeight: 900, color: isDark ? '#FFFFFF' : '#0F172A' }}>
                                More to explore in {townName}
                            </Typography>
                            <Button
                                component={Link}
                                href={`/explore/${place.town}`}
                                startIcon={<ArrowBackIcon />}
                                sx={{ fontWeight: 800, textTransform: 'none' }}
                            >
                                All {townName} Places
                            </Button>
                        </Box>

                        <Grid container spacing={3}>
                            {morePlaces.map((other) => (
                                <Grid key={other.slug} size={{ xs: 12, sm: 6, md: 4 }}>
                                    <Card
                                        component={Link}
                                        href={`/explore/${other.town}/${other.slug}`}
                                        sx={{
                                            display: 'flex',
                                            flexDirection: 'column',
                                            height: '100%',
                                            textDecoration: 'none',
                                            borderRadius: 3.5,
                                            overflow: 'hidden',
                                            bgcolor: isDark ? 'rgba(26, 34, 53, 0.85)' : '#FFFFFF',
                                            border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #E2E8F0',
                                            transition: 'transform 0.25s ease',
                                            '&:hover': { transform: 'translateY(-4px)' },
                                        }}
                                    >
                                        <Box sx={{ width: '100%', aspectRatio: '4 / 3', overflow: 'hidden', bgcolor: '#0F172A' }}>
                                            <Box
                                                component="img"
                                                src={other.image}
                                                alt={other.title}
                                                loading="lazy"
                                                sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                            />
                                        </Box>
                                        <CardContent sx={{ p: 2.5 }}>
                                            <Typography variant="caption" sx={{ color: '#F59E0B', fontWeight: 800, textTransform: 'uppercase' }}>
                                                {other.category} · {other.distance}
                                            </Typography>
                                            <Typography variant="h6" sx={{ fontWeight: 900, color: isDark ? '#FFFFFF' : '#0F172A', mt: 0.5 }}>
                                                {other.title}
                                            </Typography>
                                        </CardContent>
                                    </Card>
                                </Grid>
                            ))}
                        </Grid>
                    </Box>
                )}
            </Box>
        </AppLayout>
    );
}
