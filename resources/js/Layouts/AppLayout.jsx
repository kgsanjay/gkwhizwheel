import React, { useState, useEffect, useMemo, useRef } from 'react';
import { usePage, Link, router } from '@inertiajs/react';
import FooterDesktop from '../Components/Layout/FooterDesktop';
import FooterMobile from '../Components/Layout/FooterMobile';
import CookieConsent from '../Components/CookieConsent';
import BackToTopButton from '../Components/BackToTopButton';
import FloatingWhatsAppWidget from '../Components/FloatingWhatsAppWidget';
import CustomerBottomNav from '../Components/CustomerBottomNav';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import { withViewTransition } from '../utils/viewTransition';
import { getBranchCityName } from '../utils/branchAddress';
import { findNearestHub } from '@/utils/hubDistance';
import {
    AppBar,
    Toolbar,
    Typography,
    Box,
    Button,
    Chip,
    Alert,
    Grid,
    Divider,
    Stack,
    IconButton,
    Tooltip,
    Menu,
    MenuItem,
    ListItemIcon,
    ListItemText,
    Avatar,
    Drawer,
    List,
    ListItem,
    ListItemButton,
    Paper,
    Collapse,
    Popover,
} from '@mui/material';
import ElectricBoltIcon from '@mui/icons-material/ElectricBolt';
import PersonIcon from '@mui/icons-material/Person';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import PhoneIcon from '@mui/icons-material/Phone';
import EmailIcon from '@mui/icons-material/Email';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import DirectionsIcon from '@mui/icons-material/Directions';
import LoginIcon from '@mui/icons-material/Login';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import LogoutIcon from '@mui/icons-material/Logout';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import HomeIcon from '@mui/icons-material/Home';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import ExploreIcon from '@mui/icons-material/Explore';
import InfoIcon from '@mui/icons-material/Info';
import DescriptionIcon from '@mui/icons-material/Description';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import HouseIcon from '@mui/icons-material/House';
import SailingIcon from '@mui/icons-material/Sailing';
import WavesIcon from '@mui/icons-material/Waves';
import HikingIcon from '@mui/icons-material/Hiking';
import CardTravelIcon from '@mui/icons-material/CardTravel';
import StarIcon from '@mui/icons-material/Star';
import { useColorMode } from '../theme/ColorModeContext';

// Unified 1440px container matching hero and page content sections
const SITE_CONTAINER_SX = {
    maxWidth: '1440px',
    width: '100%',
    mx: 'auto',
    px: { xs: 2, sm: 3, md: 4 },
};

const SERVICE_ICON_MAP = {
    bikes: <TwoWheelerIcon sx={{ color: '#F59E0B', fontSize: 22 }} />,
    cabs: <DirectionsCarIcon sx={{ color: '#0284C7', fontSize: 22 }} />,
    homestays: <HouseIcon sx={{ color: '#059669', fontSize: 22 }} />,
    rooms: <HouseIcon sx={{ color: '#059669', fontSize: 22 }} />,
    boating: <SailingIcon sx={{ color: '#2563EB', fontSize: 22 }} />,
    scuba: <WavesIcon sx={{ color: '#0D9488', fontSize: 22 }} />,
    guide: <HikingIcon sx={{ color: '#D97706', fontSize: 22 }} />,
    tours: <CardTravelIcon sx={{ color: '#7C3AED', fontSize: 22 }} />,
};

const renderServiceIcon = (svc) => {
    if (!svc) return null;
    if (typeof svc.icon === 'string' && SERVICE_ICON_MAP[svc.icon]) {
        return SERVICE_ICON_MAP[svc.icon];
    }
    if (svc.slug && SERVICE_ICON_MAP[svc.slug]) {
        return SERVICE_ICON_MAP[svc.slug];
    }
    return <TwoWheelerIcon sx={{ color: '#F59E0B', fontSize: 22 }} />;
};

export default function AppLayout({ children, fullWidth = false, noFooterMargin = false, compactMobileFooter = false }) {
    const { auth, flash, public_branches: publicBranches = [], activeBranch: sharedActiveBranch = null, active_promo: activePromo = null, site_settings: siteSettings = {} } = usePage().props;
    const { url = '/' } = usePage();
    const { mode, toggleColorMode } = useColorMode();
    const isDark = mode === 'dark';
    const activeCities = [...new Set(publicBranches.map((branch) => branch.city).filter(Boolean))];
    const locationLabel = siteSettings.locations_summary || (activeCities.length ? activeCities.join(' & ') : 'Coastal Karnataka');
    const primaryPhone = siteSettings.primary_phone || publicBranches[0]?.phone || '+918660989586';
    const primaryEmail = siteSettings.support_email || publicBranches[0]?.email || 'contact@whizwheels.in';
    const operatingHours = siteSettings.operating_hours_label || publicBranches[0]?.operating_hours_label || 'Open 24/7';
    const taglineText = siteSettings.tagline || 'Coastal Travel Hub • Rides, Stays & Experiences';

    const formatBranchPhone = (raw) => {
        const digits = String(raw || primaryPhone).replace(/\D/g, '');
        if (digits.length === 12 && digits.startsWith('91')) {
            return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
        }
        return raw || primaryPhone;
    };
    const primaryBranchPhone = primaryPhone;
    const primaryWhatsappDigits = (siteSettings.whatsapp_number || primaryBranchPhone).replace(/\D/g, '') || '918660989586';
    const getBranchDirectionsUrl = (branch) => (
        branch?.google_maps_url
        || `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
            [branch?.address_line, branch?.city, branch?.state, branch?.pincode].filter(Boolean).join(', ') || locationLabel,
        )}`
    );
    const whatsappGeneralUrl = `https://wa.me/${primaryWhatsappDigits}?text=`
        + encodeURIComponent('Hi GK WhizWheel, I would like to enquire about your travel and rental services.');

    const branchUrlMatch = url.match(/^\/([^/?#]+)\/services(?:\/([^/?#]+))?/);
    const urlBranchSlug = branchUrlMatch ? branchUrlMatch[1].toLowerCase() : null;
    const urlServiceSlug = branchUrlMatch ? branchUrlMatch[2]?.toLowerCase() : null;

    // Mobile App Navigation Active Tab State
    const isHomeActive = url === '/' || url === '';
    const isBikesActive = url.includes('/bikes') || url.includes('/two_wheelers');
    const isServicesActive = (url.includes('/services') && !isBikesActive) || url === '/services';
    const isTripsActive = url.startsWith('/account') || url.startsWith('/my-bookings') || url.startsWith('/bookings');

    const findBranchBySlug = (slug) => {
        if (!slug) return null;
        const s = slug.toLowerCase();
        return publicBranches.find((b) => (b.slug || b.city || '').toLowerCase() === s || (b.name || '').toLowerCase() === s) || null;
    };

    const branchFromUrl = findBranchBySlug(urlBranchSlug);

    const [userMenuAnchor, setUserMenuAnchor] = useState(null);
    const isUserMenuOpen = Boolean(userMenuAnchor);

    const [servicesAnchorEl, setServicesAnchorEl] = useState(null);
    const isServicesOpen = Boolean(servicesAnchorEl);
    const servicesCloseTimerRef = useRef(null);
    const [promoCopied, setPromoCopied] = useState(false);

    const [branchMenuAnchor, setBranchMenuAnchor] = useState(null);
    const isBranchMenuOpen = Boolean(branchMenuAnchor);

    const [selectedBranchId, setSelectedBranchId] = useState(() => {
        if (branchFromUrl) {
            return String(branchFromUrl.id);
        }
        if (sharedActiveBranch?.id) {
            return String(sharedActiveBranch.id);
        }
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem('customer_active_branch_id');
            if (saved && publicBranches.some((b) => String(b.id) === String(saved))) {
                return saved;
            }
        }
        return publicBranches[0]?.id ? String(publicBranches[0].id) : '';
    });

    useEffect(() => {
        const syncedId = branchFromUrl?.id || sharedActiveBranch?.id;
        if (syncedId && String(syncedId) !== String(selectedBranchId)) {
            setSelectedBranchId(String(syncedId));
            if (typeof window !== 'undefined') {
                localStorage.setItem('customer_active_branch_id', String(syncedId));
            }
        }
    }, [branchFromUrl?.id, sharedActiveBranch?.id]);

    useEffect(() => {
        const handleBranchSync = (e) => {
            if (e.detail?.branchId) {
                setSelectedBranchId(String(e.detail.branchId));
            }
        };
        window.addEventListener('customerBranchChanged', handleBranchSync);
        return () => window.removeEventListener('customerBranchChanged', handleBranchSync);
    }, []);

    const activeBranch = branchFromUrl || sharedActiveBranch || publicBranches.find((b) => String(b.id) === String(selectedBranchId)) || publicBranches[0] || null;
    const activeBranchSlug = (activeBranch?.slug || activeBranch?.city || publicBranches[0]?.slug || '').toLowerCase();

    const visibleServicesList = Array.isArray(activeBranch?.enabled_services)
        ? activeBranch.enabled_services
        : [];

    const getServiceHref = (svc) => svc?.url || `/${activeBranchSlug}/services/${svc.slug}`;

    const [geoBusy, setGeoBusy] = useState(false);

    const handleUseMyLocation = () => {
        if (typeof navigator === 'undefined' || !navigator.geolocation || publicBranches.length === 0) {
            return;
        }
        setGeoBusy(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setGeoBusy(false);
                const result = findNearestHub(pos.coords.latitude, pos.coords.longitude, publicBranches);
                if (result?.branch) {
                    handleSelectBranch(result.branch);
                }
            },
            () => {
                setGeoBusy(false);
            },
            { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
        );
    };

    const handleOpenBranchMenu = (event) => {
        setBranchMenuAnchor(event.currentTarget);
    };

    const handleCloseBranchMenu = () => {
        setBranchMenuAnchor(null);
    };

    const handleSelectBranch = (branch) => {
        setSelectedBranchId(String(branch.id));
        if (typeof window !== 'undefined') {
            localStorage.setItem('customer_active_branch_id', String(branch.id));
            const hubSlug = (branch.slug || branch.city || '').toLowerCase();
            if (hubSlug) {
                const secureAttr = window.location.protocol === 'https:' ? '; Secure' : '';
                document.cookie = `ww_preferred_hub=${encodeURIComponent(hubSlug)}; Max-Age=15552000; Path=/; SameSite=Lax${secureAttr}`;
            }
            window.dispatchEvent(new CustomEvent('customerBranchChanged', {
                detail: { branchId: branch.id, branch },
            }));
        }
        setBranchMenuAnchor(null);

        const newBranchSlug = (branch.slug || branch.city || '').toLowerCase();

        // If user is currently on a dynamic service page (e.g. /{branch}/services/{serviceSlug})
        // redirect/navigate to the selected branch's service page
        if (urlBranchSlug) {
            const targetServiceSlug = urlServiceSlug || 'bikes';
            const branchServices = Array.isArray(branch.enabled_services) ? branch.enabled_services : [];
            const matchingSvc = branchServices.find((s) => s.slug === targetServiceSlug);
            const fallbackSlug = branchServices[0]?.slug || 'bikes';
            const finalServiceSlug = matchingSvc ? targetServiceSlug : fallbackSlug;
            router.visit(`/${newBranchSlug}/services/${finalServiceSlug}`);
            return;
        }

        // On Homepage (/) or other shared pages, sync active branch with Laravel session & reload page props
        if (newBranchSlug) {
            const cleanPath = (url.split('?')[0] || '/');
            router.get(cleanPath, { branch: newBranchSlug }, { preserveScroll: true, replace: true });
        }
    };

    const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
    const [mobileServicesOpen, setMobileServicesOpen] = useState(true);
    const [mobileServicesSheetOpen, setMobileServicesSheetOpen] = useState(false);
    const [menuBranchSlug, setMenuBranchSlug] = useState(() => activeBranchSlug || publicBranches[0]?.slug || '');
    const [isScrolled, setIsScrolled] = useState(false);

    useEffect(() => {
        if (activeBranchSlug) {
            setMenuBranchSlug(activeBranchSlug);
        }
    }, [activeBranchSlug]);

    const selectedMenuBranch = useMemo(
        () => publicBranches.find((b) => b.slug === menuBranchSlug) || activeBranch || publicBranches[0] || null,
        [publicBranches, menuBranchSlug, activeBranch]
    );
    const selectedMenuBranchCity = getBranchCityName(selectedMenuBranch, 'Our');
    const selectedMenuBranchServices = Array.isArray(selectedMenuBranch?.enabled_services)
        ? selectedMenuBranch.enabled_services
        : visibleServicesList;
    const selectedMenuPhone = selectedMenuBranch?.phone || primaryPhone || '';
    const selectedMenuWhatsappDigits = (
        selectedMenuBranch?.whatsapp_number
        || selectedMenuBranch?.whatsapp
        || selectedMenuPhone
        || primaryWhatsappDigits
        || ''
    ).replace(/\D/g, '');

    const handleSelectMenuBranch = (slug) => {
        withViewTransition(() => {
            setMenuBranchSlug(slug);
        });
    };

    useEffect(() => {
        const handleScroll = () => {
            const y = window.scrollY;
            setIsScrolled((prev) => {
                if (y > 80) return true;
                if (y < 24) return false;
                return prev;
            });
        };
        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const clearServicesCloseTimer = () => {
        if (servicesCloseTimerRef.current) {
            clearTimeout(servicesCloseTimerRef.current);
            servicesCloseTimerRef.current = null;
        }
    };

    const handleHoverServicesOpen = (event) => {
        clearServicesCloseTimer();
        setServicesAnchorEl(event.currentTarget);
    };

    const handleHoverServicesClose = () => {
        clearServicesCloseTimer();
        servicesCloseTimerRef.current = setTimeout(() => {
            setServicesAnchorEl(null);
        }, 120);
    };

    const handleOpenServicesMenu = (event) => {
        clearServicesCloseTimer();
        setServicesAnchorEl((prev) => (prev ? null : event.currentTarget));
    };

    const handleCloseServicesMenu = () => {
        clearServicesCloseTimer();
        setServicesAnchorEl(null);
    };

    useEffect(() => () => clearServicesCloseTimer(), []);

    // Anonymous Core Web Vitals Beacon (LCP, INP, CLS, TTFB)
    useEffect(() => {
        if (typeof window === 'undefined' || !('PerformanceObserver' in window)) return;

        let lcp = null;
        let cls = 0;
        let inp = null;
        let ttfb = null;
        let sent = false;

        try {
            const nav = performance.getEntriesByType('navigation')[0];
            if (nav && nav.responseStart > 0) {
                ttfb = Math.round(nav.responseStart);
            }
        } catch {
            // ignore
        }

        const observers = [];
        const observe = (type, cb, opts = {}) => {
            try {
                if (PerformanceObserver.supportedEntryTypes?.includes(type)) {
                    const po = new PerformanceObserver((list) => list.getEntries().forEach(cb));
                    po.observe({ type, buffered: true, ...opts });
                    observers.push(po);
                }
            } catch {
                // ignore unsupported observer types
            }
        };

        observe('largest-contentful-paint', (entry) => {
            lcp = Math.round(entry.startTime);
        });
        observe('layout-shift', (entry) => {
            if (!entry.hadRecentInput) cls = Math.round((cls + entry.value) * 10000) / 10000;
        });
        observe('event', (entry) => {
            if (entry.duration && (inp === null || entry.duration > inp)) {
                inp = Math.round(entry.duration);
            }
        }, { durationThreshold: 40 });

        const flushVitals = () => {
            if (sent || (lcp === null && ttfb === null)) return;
            sent = true;
            const payload = JSON.stringify({
                path: window.location.pathname.slice(0, 255),
                device_type: window.innerWidth < 768 ? 'mobile' : 'desktop',
                connection_type: navigator.connection?.effectiveType || null,
                lcp_ms: lcp,
                inp_ms: inp,
                cls_score: cls,
                ttfb_ms: ttfb,
            });
            try {
                if (navigator.sendBeacon) {
                    const blob = new Blob([payload], { type: 'application/json' });
                    navigator.sendBeacon('/api/v1/vitals', blob);
                } else {
                    fetch('/api/v1/vitals', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: payload,
                        keepalive: true,
                    }).catch(() => {});
                }
            } catch {
                // ignore beacon errors
            }
        };

        const onVis = () => {
            if (document.visibilityState === 'hidden') flushVitals();
        };
        document.addEventListener('visibilitychange', onVis);
        window.addEventListener('pagehide', flushVitals);

        return () => {
            document.removeEventListener('visibilitychange', onVis);
            window.removeEventListener('pagehide', flushVitals);
            observers.forEach((po) => po.disconnect());
        };
    }, []);

    const handleOpenUserMenu = (event) => {
        setUserMenuAnchor(event.currentTarget);
    };

    const handleCloseUserMenu = () => {
        setUserMenuAnchor(null);
    };

    const handleToggleMobileDrawer = () => {
        setMobileDrawerOpen((prev) => !prev);
    };

    const handleCloseMobileDrawer = () => {
        setMobileDrawerOpen(false);
    };

    const handleToggleMobileServices = () => {
        setMobileServicesOpen((prev) => !prev);
    };


    const currentServiceSlug = useMemo(() => {
        const cleanUrl = (url || '').split('?')[0].toLowerCase();
        if (urlServiceSlug) return urlServiceSlug;
        const match = cleanUrl.match(/\/services\/([^/]+)/);
        if (match) return match[1];
        if (cleanUrl === '/bikes' || cleanUrl.startsWith('/bikes/')) return 'bikes';
        return null;
    }, [url, urlServiceSlug]);

    const isServiceLinkActive = (svc) => {
        if (!svc) return false;
        if (currentServiceSlug && svc.slug === currentServiceSlug) return true;
        const cleanUrl = (url || '').split('?')[0];
        const branchSpecificHref = getServiceHref(svc);
        return cleanUrl === branchSpecificHref || cleanUrl.startsWith(`${branchSpecificHref}/`);
    };

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', bgcolor: isDark ? '#0B1120' : '#F8FAFC', color: isDark ? '#F8FAFC' : '#0F172A', width: '100%', overflowX: 'clip' }}>
            {/* WCAG 2.2 Level A/AA Skip to Main Content Link */}
            <Box
                component="a"
                href="#main-content"
                sx={{
                    position: 'absolute',
                    top: -100,
                    left: 16,
                    bgcolor: '#F59E0B',
                    color: '#0F172A',
                    fontWeight: 900,
                    fontSize: '0.9rem',
                    px: 3,
                    py: 1.5,
                    borderRadius: 2,
                    zIndex: 999999,
                    textDecoration: 'none',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
                    transition: 'top 0.2s ease',
                    '&:focus': {
                        top: 16,
                        outline: '3px solid #0F172A',
                        outlineOffset: '2px',
                    },
                }}
            >
                Skip to main content
            </Box>

            {/* Tier 1: Top Utility Bar (1440px Container — Multi-service Coastal Travel Hub) */}
            <Box
                className="hidden md:block"
                sx={{
                    background: 'linear-gradient(90deg, #050914 0%, #0B1528 50%, #050914 100%)',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                    py: { xs: 0.65, md: 0.75 },
                    width: '100%',
                }}
            >
                <Box sx={{ ...SITE_CONTAINER_SX, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1.5 }}>
                    <Stack direction="row" spacing={{ xs: 1, md: 1.75 }} alignItems="center" sx={{ minWidth: 0 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.6, minWidth: 0 }}>
                            <LocationOnIcon sx={{ fontSize: 15, color: '#F59E0B', flexShrink: 0 }} />
                            <Typography variant="caption" noWrap sx={{ color: '#E2E8F0', fontWeight: 600, fontSize: { xs: '0.72rem', md: '0.76rem' } }}>
                                {locationLabel}
                            </Typography>
                            <Box
                                component={Link}
                                href="/explore"
                                sx={{
                                    display: { xs: 'none', sm: 'inline-flex' },
                                    alignItems: 'center',
                                    gap: 0.35,
                                    color: '#38BDF8',
                                    fontSize: '0.74rem',
                                    fontWeight: 700,
                                    textDecoration: 'none',
                                    ml: 0.5,
                                    whiteSpace: 'nowrap',
                                    '&:hover': { textDecoration: 'underline' },
                                }}
                            >
                                <ExploreIcon sx={{ fontSize: 13.5 }} /> Explore
                            </Box>
                        </Box>
                        <Box
                            sx={{
                                display: { xs: 'none', md: 'inline-flex' },
                                alignItems: 'center',
                                gap: 0.6,
                                px: 1.1,
                                py: 0.2,
                                borderRadius: 9999,
                                bgcolor: 'rgba(245, 158, 11, 0.1)',
                                border: '1px solid rgba(245, 158, 11, 0.25)',
                            }}
                        >
                            <VerifiedUserIcon sx={{ fontSize: 13.5, color: '#10B981', flexShrink: 0 }} />
                            <Typography
                                variant="caption"
                                sx={{
                                    display: { xs: 'none', md: 'inline', lg: 'none' },
                                    color: '#FBBF24',
                                    fontWeight: 700,
                                    fontSize: '0.73rem',
                                    whiteSpace: 'nowrap',
                                }}
                            >
                                Trusted Coastal Travel Hub
                            </Typography>
                            <Typography
                                variant="caption"
                                sx={{
                                    display: { xs: 'none', lg: 'inline' },
                                    color: '#FBBF24',
                                    fontWeight: 700,
                                    fontSize: '0.74rem',
                                    whiteSpace: 'nowrap',
                                }}
                            >
                                Coastal Travel Hub • Rides, Stays & Experiences
                            </Typography>
                        </Box>
                    </Stack>

                    <Stack direction="row" spacing={{ xs: 1.25, md: 2 }} alignItems="center" sx={{ flexShrink: 0 }}>
                        <Box
                            sx={{
                                display: { xs: 'none', lg: 'flex' },
                                alignItems: 'center',
                                gap: 0.45,
                                color: '#34D399',
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                whiteSpace: 'nowrap',
                            }}
                        >
                            <AccessTimeIcon sx={{ fontSize: 13.5, color: '#34D399' }} />
                            {operatingHours}
                        </Box>
                        <Box
                            component="a"
                            href={`tel:${primaryPhone}`}
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 0.5,
                                color: '#E2E8F0',
                                textDecoration: 'none',
                                fontSize: { xs: '0.72rem', md: '0.76rem' },
                                fontWeight: 600,
                                whiteSpace: 'nowrap',
                                '&:hover': { color: '#F59E0B' },
                            }}
                        >
                            <PhoneIcon sx={{ fontSize: 13, color: '#F59E0B' }} />
                            {formatBranchPhone(primaryPhone)}
                        </Box>
                        <Box
                            component="a"
                            href={`mailto:${primaryEmail}`}
                            sx={{
                                display: { xs: 'none', xl: 'flex' },
                                alignItems: 'center',
                                gap: 0.5,
                                color: '#E2E8F0',
                                textDecoration: 'none',
                                fontSize: '0.76rem',
                                fontWeight: 600,
                                whiteSpace: 'nowrap',
                                '&:hover': { color: '#F59E0B' },
                            }}
                        >
                            <EmailIcon sx={{ fontSize: 13, color: '#F59E0B' }} />
                            {primaryEmail}
                        </Box>
                        <Box
                            component="a"
                            href={whatsappGeneralUrl}
                            target="_blank"
                            rel="noreferrer"
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 0.45,
                                px: { xs: 0.9, md: 1.1 },
                                py: 0.25,
                                borderRadius: 1.5,
                                bgcolor: 'rgba(16, 185, 129, 0.14)',
                                border: '1px solid rgba(16, 185, 129, 0.35)',
                                color: '#34D399',
                                textDecoration: 'none',
                                fontSize: { xs: '0.7rem', md: '0.74rem' },
                                fontWeight: 700,
                                whiteSpace: 'nowrap',
                                '&:hover': { bgcolor: 'rgba(16, 185, 129, 0.24)' },
                            }}
                        >
                            <WhatsAppIcon sx={{ fontSize: 14 }} />
                            WhatsApp
                        </Box>
                        <Box
                            component={Link}
                            href="/admin/login"
                            sx={{
                                display: { xs: 'none', md: 'inline-flex' },
                                color: '#94A3B8',
                                textDecoration: 'none',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                whiteSpace: 'nowrap',
                                '&:hover': { color: '#F59E0B' },
                            }}
                        >
                            Staff Portal →
                        </Box>
                    </Stack>
                </Box>
            </Box>

            {/* Tier 2 & 3: Sticky Navbar + Service Navigation Bar (1440px Container) */}
            <AppBar
                position="sticky"
                elevation={0}
                className="sticky top-0 z-40 backdrop-blur-md"
                sx={{
                    bgcolor: isDark ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.9)',
                    backdropFilter: 'blur(12px)',
                    borderBottom: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(226, 232, 240, 0.7)',
                    width: '100%',
                    color: isDark ? '#F8FAFC' : '#0F172A',
                }}
            >
                {/* Unified Mobile Header (< 768px): Logo | Branch Dropdown | Theme | Menu */}
                <Box
                    className="flex md:hidden h-[68px] px-3 items-center justify-between gap-2 border-b"
                    sx={{
                        width: '100%',
                        bgcolor: isDark ? '#0F172A' : '#FFFFFF',
                        borderColor: isDark ? '#1E293B' : '#E2E8F0',
                    }}
                >
                    <Box
                        component={Link}
                        href="/"
                        aria-label="G.K. WhizWheel Home"
                        sx={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none', flexShrink: 0 }}
                    >
                        <Box
                            component="img"
                            src="/images/whizwheel-logo.png"
                            alt="G.K. WhizWheel"
                            className="h-12 sm:h-14 w-auto max-w-[175px] sm:max-w-[205px] object-contain shrink-0"
                        />
                    </Box>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexShrink: 0 }}>
                        {publicBranches.length > 0 && (
                            <Button
                                size="small"
                                onClick={handleOpenBranchMenu}
                                aria-label="Select active hub"
                                endIcon={<KeyboardArrowDownIcon sx={{ fontSize: 13 }} />}
                                sx={{
                                    py: 0.4,
                                    px: 1,
                                    minWidth: 0,
                                    borderRadius: 2,
                                    bgcolor: isDark ? 'rgba(245, 158, 11, 0.14)' : '#FEF3C7',
                                    border: isDark ? '1px solid rgba(245, 158, 11, 0.32)' : '1px solid #FDE68A',
                                    color: isDark ? '#FBBF24' : '#92400E',
                                    fontSize: '0.74rem',
                                    fontWeight: 800,
                                    textTransform: 'none',
                                    whiteSpace: 'nowrap',
                                }}
                            >
                                {activeBranch?.city || activeBranch?.name || 'Hub'}
                            </Button>
                        )}
                        <IconButton
                            onClick={toggleColorMode}
                            aria-label="Toggle dark or light mode"
                            size="small"
                            className="w-9 h-9 rounded-full shrink-0"
                            sx={{
                                border: isDark ? '1px solid rgba(255, 255, 255, 0.14)' : '1px solid #E2E8F0',
                                bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : '#F8FAFC',
                                color: isDark ? '#FBBF24' : '#475569',
                            }}
                        >
                            {isDark ? <LightModeIcon sx={{ fontSize: 18 }} /> : <DarkModeIcon sx={{ fontSize: 18 }} />}
                        </IconButton>
                        <IconButton
                            onClick={handleToggleMobileDrawer}
                            aria-label="Open mobile navigation menu"
                            aria-expanded={mobileDrawerOpen}
                            size="small"
                            className="w-9 h-9 rounded-lg shrink-0"
                            sx={{
                                border: isDark ? '1px solid rgba(255, 255, 255, 0.14)' : '1px solid #E2E8F0',
                                color: isDark ? '#F8FAFC' : '#0F172A',
                            }}
                        >
                            <MenuIcon sx={{ fontSize: 20 }} />
                        </IconButton>
                    </Box>
                </Box>

                <Box className="hidden md:block" sx={SITE_CONTAINER_SX}>
                    <Toolbar disableGutters sx={{ justifyContent: 'space-between', py: { xs: 0.4, md: 0.35 }, minHeight: { xs: 52, md: 58 }, gap: 1 }}>
                        {/* Brand Logo Only */}
                        <Box
                            component={Link}
                            href="/"
                            aria-label="G.K. WhizWheel Home"
                            sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                textDecoration: 'none',
                                flexShrink: 0,
                            }}
                        >
                            <Box
                                component="img"
                                src="/images/whizwheel-logo.png"
                                alt="G.K. WhizWheel"
                                sx={{
                                    width: { xs: 130, sm: 180, md: 220 },
                                    maxWidth: '100%',
                                    height: 'auto',
                                    display: 'block',
                                    objectFit: 'contain',
                                    filter: isDark ? 'drop-shadow(0 4px 10px rgba(0,0,0,0.45))' : 'drop-shadow(0 2px 6px rgba(0,0,0,0.08))',
                                    transition: 'transform 0.2s ease',
                                    '&:hover': { transform: 'scale(1.02)' },
                                }}
                            />
                        </Box>

                        {/* Desktop Navigation Links & Action Buttons (md and up) */}
                        <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 1 }}>
                            <Button
                                component={Link}
                                href="/"
                                sx={{
                                    color: url === '/' ? '#F59E0B' : (isDark ? '#E2E8F0' : '#1E293B'),
                                    bgcolor: url === '/' ? (isDark ? 'rgba(245, 158, 11, 0.12)' : 'rgba(245, 158, 11, 0.08)') : 'transparent',
                                    fontWeight: url === '/' ? 700 : 600,
                                    fontSize: '0.875rem',
                                    px: 1.6,
                                    py: 0.6,
                                    borderRadius: 2,
                                    '&:hover': { color: '#F59E0B', bgcolor: isDark ? 'rgba(245, 158, 11, 0.12)' : 'rgba(245, 158, 11, 0.08)' },
                                }}
                            >
                                Home
                            </Button>

                            <Button
                                component={Link}
                                href="/about"
                                sx={{
                                    color: url.startsWith('/about') ? '#F59E0B' : (isDark ? '#E2E8F0' : '#1E293B'),
                                    bgcolor: url.startsWith('/about') ? (isDark ? 'rgba(245, 158, 11, 0.12)' : 'rgba(245, 158, 11, 0.08)') : 'transparent',
                                    fontWeight: url.startsWith('/about') ? 700 : 600,
                                    fontSize: '0.875rem',
                                    px: 1.6,
                                    py: 0.6,
                                    borderRadius: 2,
                                    '&:hover': { color: '#F59E0B', bgcolor: isDark ? 'rgba(245, 158, 11, 0.12)' : 'rgba(245, 158, 11, 0.08)' },
                                }}
                            >
                                About
                            </Button>

                            {/* Desktop 3-Column Branch-Wise Services Mega Menu Dropdown */}
                            <Button
                                id="desktop-services-mega-menu-btn"
                                aria-controls={isServicesOpen ? 'desktop-services-popover' : undefined}
                                aria-haspopup="true"
                                aria-expanded={isServicesOpen ? 'true' : 'false'}
                                onMouseEnter={handleHoverServicesOpen}
                                onMouseLeave={handleHoverServicesClose}
                                onClick={handleOpenServicesMenu}
                                endIcon={
                                    <KeyboardArrowDownIcon
                                        sx={{
                                            fontSize: 18,
                                            transition: 'transform 0.2s ease',
                                            transform: isServicesOpen ? 'rotate(180deg)' : 'none',
                                        }}
                                    />
                                }
                                sx={{
                                    color: (url.startsWith('/services') || url.startsWith('/bikes')) ? '#F59E0B' : (isDark ? '#E2E8F0' : '#1E293B'),
                                    bgcolor: (url.startsWith('/services') || url.startsWith('/bikes')) ? (isDark ? 'rgba(245, 158, 11, 0.12)' : 'rgba(245, 158, 11, 0.08)') : 'transparent',
                                    fontWeight: (url.startsWith('/services') || url.startsWith('/bikes')) ? 750 : 600,
                                    fontSize: '0.875rem',
                                    px: 1.6,
                                    py: 0.6,
                                    borderRadius: 2,
                                    '&:hover': { color: '#F59E0B', bgcolor: isDark ? 'rgba(245, 158, 11, 0.12)' : 'rgba(245, 158, 11, 0.08)' },
                                    '&:focus-visible': { outline: '2px solid #F59E0B' },
                                }}
                            >
                                Services
                            </Button>

                            <Button
                                component={Link}
                                href="/blog"
                                sx={{
                                    color: url.startsWith('/blog') ? '#F59E0B' : (isDark ? '#E2E8F0' : '#1E293B'),
                                    bgcolor: url.startsWith('/blog') ? (isDark ? 'rgba(245, 158, 11, 0.12)' : 'rgba(245, 158, 11, 0.08)') : 'transparent',
                                    fontWeight: url.startsWith('/blog') ? 700 : 600,
                                    fontSize: '0.875rem',
                                    px: 1.6,
                                    py: 0.6,
                                    borderRadius: 2,
                                    '&:hover': { color: '#F59E0B', bgcolor: isDark ? 'rgba(245, 158, 11, 0.12)' : 'rgba(245, 158, 11, 0.08)' },
                                }}
                            >
                                Guides
                            </Button>

                            <Button
                                component={Link}
                                href="/contact"
                                sx={{
                                    color: url.startsWith('/contact') ? '#F59E0B' : (isDark ? '#E2E8F0' : '#1E293B'),
                                    bgcolor: url.startsWith('/contact') ? (isDark ? 'rgba(245, 158, 11, 0.12)' : 'rgba(245, 158, 11, 0.08)') : 'transparent',
                                    fontWeight: url.startsWith('/contact') ? 700 : 600,
                                    fontSize: '0.875rem',
                                    px: 1.6,
                                    py: 0.6,
                                    borderRadius: 2,
                                    '&:hover': { color: '#F59E0B', bgcolor: isDark ? 'rgba(245, 158, 11, 0.12)' : 'rgba(245, 158, 11, 0.08)' },
                                }}
                            >
                                Contact
                            </Button>

                            {/* Dark / Light Theme Toggle Switch */}
                            <Tooltip title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}>
                                <IconButton
                                    onClick={toggleColorMode}
                                    aria-label="Toggle dark or light theme"
                                    size="small"
                                    sx={{
                                        p: 0.9,
                                        borderRadius: 2,
                                        border: isDark ? '1px solid rgba(255, 255, 255, 0.15)' : '1px solid #CBD5E1',
                                        bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : '#F1F5F9',
                                        color: isDark ? '#FBBF24' : '#0F172A',
                                        transition: 'all 0.2s ease',
                                        '&:hover': {
                                            bgcolor: isDark ? 'rgba(255, 255, 255, 0.12)' : '#E2E8F0',
                                            transform: 'scale(1.06)',
                                        },
                                    }}
                                >
                                    {isDark ? <LightModeIcon sx={{ fontSize: 20 }} /> : <DarkModeIcon sx={{ fontSize: 20 }} />}
                                </IconButton>
                            </Tooltip>

                            {auth?.user ? (
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                    <Button
                                        onClick={handleOpenUserMenu}
                                        aria-controls={isUserMenuOpen ? 'user-account-menu' : undefined}
                                        aria-haspopup="true"
                                        aria-expanded={isUserMenuOpen ? 'true' : undefined}
                                        sx={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 1,
                                            textTransform: 'none',
                                            py: 0.6,
                                            px: 1.5,
                                            borderRadius: 2.5,
                                            bgcolor: isDark ? 'rgba(30, 41, 59, 0.7)' : 'rgba(241, 245, 249, 0.9)',
                                            border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #E2E8F0',
                                            color: isDark ? '#F8FAFC' : '#0F172A',
                                            boxShadow: isDark ? '0 2px 8px rgba(0,0,0,0.25)' : '0 1px 3px rgba(0,0,0,0.05)',
                                            transition: 'all 0.2s ease',
                                            '&:hover': {
                                                bgcolor: isDark ? 'rgba(245, 158, 11, 0.12)' : 'rgba(245, 158, 11, 0.08)',
                                                borderColor: '#F59E0B',
                                            },
                                        }}
                                    >
                                        <Avatar
                                            sx={{
                                                width: 32,
                                                height: 32,
                                                bgcolor: '#F59E0B',
                                                color: '#0F172A',
                                                fontWeight: 800,
                                                fontSize: '0.85rem',
                                                boxShadow: '0 2px 6px rgba(245, 158, 11, 0.35)',
                                            }}
                                        >
                                            {auth.user.name ? auth.user.name.charAt(0).toUpperCase() : 'U'}
                                        </Avatar>
                                        <Box sx={{ textAlign: 'left', mr: 0.25 }}>
                                            <Typography
                                                variant="body2"
                                                sx={{
                                                    fontWeight: 700,
                                                    fontSize: '0.875rem',
                                                    lineHeight: 1.2,
                                                    maxWidth: 130,
                                                    overflow: 'hidden',
                                                    textOverflow: 'ellipsis',
                                                    whiteSpace: 'nowrap',
                                                    color: isDark ? '#FFFFFF' : '#0F172A',
                                                }}
                                            >
                                                {auth.user.name}
                                            </Typography>
                                            <Typography
                                                variant="caption"
                                                sx={{
                                                    display: 'block',
                                                    fontSize: '0.7rem',
                                                    color: isDark ? '#94A3B8' : '#64748B',
                                                    lineHeight: 1.1,
                                                }}
                                            >
                                                {auth.user.role === 'customer' ? 'Customer Account' : 'Staff / Admin'}
                                            </Typography>
                                        </Box>
                                        <KeyboardArrowDownIcon
                                            sx={{
                                                fontSize: 18,
                                                color: isDark ? '#94A3B8' : '#64748B',
                                                transition: 'transform 0.2s ease',
                                                transform: isUserMenuOpen ? 'rotate(180deg)' : 'none',
                                            }}
                                        />
                                    </Button>

                                    {/* User Account Dropdown Menu */}
                                    <Menu
                                        id="user-account-menu"
                                        anchorEl={userMenuAnchor}
                                        open={isUserMenuOpen}
                                        onClose={handleCloseUserMenu}
                                        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                                        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                                        PaperProps={{
                                            elevation: 8,
                                            sx: {
                                                minWidth: 250,
                                                maxWidth: 290,
                                                borderRadius: 3,
                                                mt: 1.2,
                                                p: 0.5,
                                                bgcolor: isDark ? '#0F172A' : '#FFFFFF',
                                                backgroundImage: 'none',
                                                border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #E2E8F0',
                                                boxShadow: isDark
                                                    ? '0 10px 25px -5px rgba(0, 0, 0, 0.6), 0 8px 10px -6px rgba(0, 0, 0, 0.6)'
                                                    : '0 10px 25px -5px rgba(15, 23, 42, 0.12), 0 8px 10px -6px rgba(15, 23, 42, 0.08)',
                                            },
                                        }}
                                    >
                                        {/* User Summary Header */}
                                        <Box sx={{ px: 2, py: 1.5 }}>
                                            <Typography variant="subtitle2" sx={{ fontWeight: 800, color: isDark ? '#F8FAFC' : '#0F172A', lineHeight: 1.2 }}>
                                                {auth.user.name}
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B', display: 'block', mt: 0.3, wordBreak: 'break-all' }}>
                                                {auth.user.email || auth.user.phone}
                                            </Typography>
                                            <Box sx={{ mt: 0.8 }}>
                                                <Chip
                                                    size="small"
                                                    label={auth.user.role === 'customer' ? 'Verified Customer' : 'Staff / Admin'}
                                                    color={auth.user.role === 'customer' ? 'warning' : 'primary'}
                                                    sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700 }}
                                                />
                                            </Box>
                                        </Box>

                                        <Divider sx={{ my: 0.8, borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0' }} />

                                        {/* My Bookings */}
                                        <MenuItem
                                            component={Link}
                                            href="/account"
                                            sx={{
                                                borderRadius: 2,
                                                py: 1,
                                                px: 1.5,
                                                gap: 1.5,
                                                color: isDark ? '#E2E8F0' : '#1E293B',
                                                '&:hover': {
                                                    bgcolor: isDark ? 'rgba(245, 158, 11, 0.12)' : 'rgba(245, 158, 11, 0.08)',
                                                    color: '#F59E0B',
                                                },
                                            }}
                                        >
                                            <ListItemIcon sx={{ minWidth: 28, color: '#F59E0B' }}>
                                                <ReceiptLongIcon fontSize="small" />
                                            </ListItemIcon>
                                            <ListItemText
                                                primary="My Bookings"
                                                secondary="View reservations & RC"
                                                primaryTypographyProps={{ fontWeight: 700, fontSize: '0.875rem' }}
                                                secondaryTypographyProps={{ fontSize: '0.72rem', color: isDark ? '#64748B' : '#94A3B8' }}
                                            />
                                        </MenuItem>

                                        {/* Pickup Checklist */}
                                        <MenuItem
                                            component={Link}
                                            href="/how-it-works"
                                            sx={{
                                                borderRadius: 2,
                                                py: 1,
                                                px: 1.5,
                                                gap: 1.5,
                                                color: isDark ? '#E2E8F0' : '#1E293B',
                                                '&:hover': {
                                                    bgcolor: isDark ? 'rgba(16, 185, 129, 0.12)' : 'rgba(16, 185, 129, 0.08)',
                                                    color: '#10B981',
                                                },
                                            }}
                                        >
                                            <ListItemIcon sx={{ minWidth: 28, color: '#10B981' }}>
                                                <VerifiedUserIcon fontSize="small" />
                                            </ListItemIcon>
                                            <ListItemText
                                                primary="KYC Documents"
                                                secondary="Driving License & Aadhaar"
                                                primaryTypographyProps={{ fontWeight: 700, fontSize: '0.875rem' }}
                                                secondaryTypographyProps={{ fontSize: '0.72rem', color: isDark ? '#64748B' : '#94A3B8' }}
                                            />
                                        </MenuItem>

                                        {/* Staff Console if admin or staff */}
                                        {(auth?.admin || (auth?.user && auth.user.role !== 'customer')) && (
                                            <MenuItem
                                                component={Link}
                                                href="/admin/dashboard"
                                                sx={{
                                                    borderRadius: 2,
                                                    py: 1,
                                                    px: 1.5,
                                                    gap: 1.5,
                                                    color: isDark ? '#E2E8F0' : '#1E293B',
                                                    '&:hover': {
                                                        bgcolor: isDark ? 'rgba(59, 130, 246, 0.12)' : 'rgba(59, 130, 246, 0.08)',
                                                        color: '#3B82F6',
                                                    },
                                                }}
                                            >
                                                <ListItemIcon sx={{ minWidth: 28, color: '#3B82F6' }}>
                                                    <AdminPanelSettingsIcon fontSize="small" />
                                                </ListItemIcon>
                                                <ListItemText
                                                    primary="Staff Console"
                                                    secondary="Manage fleet & stores"
                                                    primaryTypographyProps={{ fontWeight: 700, fontSize: '0.875rem' }}
                                                    secondaryTypographyProps={{ fontSize: '0.72rem', color: isDark ? '#64748B' : '#94A3B8' }}
                                                />
                                            </MenuItem>
                                        )}

                                        <Divider sx={{ my: 0.8, borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0' }} />

                                        {/* Logout */}
                                        <MenuItem
                                            onClick={() => {
                                                handleCloseUserMenu();
                                                router.post('/logout', {}, {
                                                    onFinish: () => {
                                                        window.location.href = '/';
                                                    },
                                                });
                                            }}
                                            sx={{
                                                width: '100%',
                                                borderRadius: 2,
                                                py: 1,
                                                px: 1.5,
                                                gap: 1.5,
                                                color: '#EF4444',
                                                '&:hover': {
                                                    bgcolor: 'rgba(239, 68, 68, 0.1)',
                                                    color: '#DC2626',
                                                },
                                            }}
                                        >
                                            <ListItemIcon sx={{ minWidth: 28, color: '#EF4444' }}>
                                                <LogoutIcon fontSize="small" />
                                            </ListItemIcon>
                                            <ListItemText
                                                primary="Sign Out"
                                                primaryTypographyProps={{ fontWeight: 700, fontSize: '0.875rem' }}
                                            />
                                        </MenuItem>
                                    </Menu>

                                    {/* Rent a Bike quick action button */}
                                    <Button
                                        variant="contained"
                                        color="secondary"
                                        size="medium"
                                        component={Link}
                                        href={getServiceHref({ slug: 'bikes' })}
                                        sx={{
                                            fontWeight: 800,
                                            px: 2.5,
                                            py: 0.8,
                                            boxShadow: '0 4px 14px 0 rgba(245, 158, 11, 0.39)',
                                            borderRadius: 2.5,
                                        }}
                                    >
                                        Rent a Bike
                                    </Button>
                                </Box>
                            ) : (
                                <Stack direction="row" spacing={1.5} alignItems="center">
                                    <Button
                                        component="a"
                                        href={`tel:${primaryPhone}`}
                                        size="small"
                                        startIcon={<PhoneIcon />}
                                        sx={{
                                            display: { xs: 'none', lg: 'inline-flex' },
                                            color: isDark ? '#FBBF24' : '#D97706',
                                            fontWeight: 700,
                                            fontSize: '0.85rem',
                                        }}
                                    >
                                        Call Now
                                    </Button>
                                    <Button
                                        component={Link}
                                        href="/track-booking"
                                        size="small"
                                        startIcon={<QrCode2Icon sx={{ fontSize: 16, color: '#0F766E' }} />}
                                        sx={{
                                            fontWeight: 700,
                                            fontSize: '0.84rem',
                                            textTransform: 'none',
                                            color: isDark ? '#E2E8F0' : '#1E293B',
                                            '&:hover': { color: '#F59E0B' },
                                        }}
                                    >
                                        My Pass
                                    </Button>
                                    <Button
                                        component={Link}
                                        href="/login"
                                        variant="outlined"
                                        size="medium"
                                        startIcon={<LoginIcon sx={{ fontSize: 18 }} />}
                                        sx={{
                                            color: isDark ? '#F1F5F9' : '#0F172A',
                                            borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : '#CBD5E1',
                                            fontWeight: 700,
                                            fontSize: '0.85rem',
                                            px: 2,
                                            py: 0.8,
                                            borderRadius: 2,
                                            transition: 'all 0.2s ease',
                                            '&:hover': {
                                                borderColor: '#F59E0B',
                                                color: '#F59E0B',
                                                bgcolor: 'rgba(245, 158, 11, 0.08)',
                                            },
                                        }}
                                    >
                                        Sign In
                                    </Button>
                                    <Button
                                        variant="contained"
                                        color="secondary"
                                        size="medium"
                                        component={Link}
                                        href={getServiceHref({ slug: 'bikes' })}
                                        sx={{
                                            fontWeight: 800,
                                            px: 2.75,
                                            py: 0.9,
                                            boxShadow: '0 4px 14px 0 rgba(245, 158, 11, 0.39)',
                                            borderRadius: 2,
                                        }}
                                    >
                                        Rent a Bike
                                    </Button>
                                </Stack>
                            )}
                        </Box>

                        {/* Mobile Header Controls (Dedicated App Bar for Smartphones) */}
                        <Box sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center', gap: 0.75 }}>
                            {/* Live Branch Switcher Pill on Mobile */}
                            {publicBranches.length > 0 && (
                                <Button
                                    size="small"
                                    onClick={handleOpenBranchMenu}
                                    aria-label="Select active hub"
                                    aria-controls={isBranchMenuOpen ? 'branch-menu-tier3' : undefined}
                                    aria-haspopup="true"
                                    aria-expanded={isBranchMenuOpen}
                                    startIcon={<LocationOnIcon sx={{ color: '#F59E0B !important', fontSize: 15 }} />}
                                    endIcon={<KeyboardArrowDownIcon sx={{ fontSize: 13, color: isDark ? '#94A3B8' : '#64748B' }} />}
                                    sx={{
                                        py: 0.4,
                                        px: 1,
                                        borderRadius: 3,
                                        bgcolor: isDark ? 'rgba(245, 158, 11, 0.14)' : '#FEF3C7',
                                        border: isDark ? '1px solid rgba(245, 158, 11, 0.32)' : '1px solid #FDE68A',
                                        color: isDark ? '#FBBF24' : '#92400E',
                                        fontSize: '0.72rem',
                                        fontWeight: 800,
                                        textTransform: 'none',
                                        maxWidth: { xs: 110, sm: 150 },
                                        whiteSpace: 'nowrap',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                    }}
                                >
                                    {activeBranch?.city || activeBranch?.name || 'Hub'}
                                </Button>
                            )}

                            {/* Quick Dark/Light Switcher */}
                            <IconButton
                                onClick={toggleColorMode}
                                aria-label="Toggle dark or light mode"
                                size="small"
                                sx={{
                                    p: 0.65,
                                    borderRadius: 2,
                                    border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #CBD5E1',
                                    bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(15, 23, 42, 0.04)',
                                    color: isDark ? '#FBBF24' : '#64748B',
                                }}
                            >
                                {isDark ? <LightModeIcon sx={{ fontSize: 18 }} /> : <DarkModeIcon sx={{ fontSize: 18 }} />}
                            </IconButton>

                            <IconButton
                                onClick={handleToggleMobileDrawer}
                                aria-label="Open mobile navigation menu"
                                aria-expanded={mobileDrawerOpen}
                                sx={{
                                    p: 0.65,
                                    borderRadius: 2,
                                    border: isDark ? '1px solid rgba(245, 158, 11, 0.4)' : '1px solid #CBD5E1',
                                    bgcolor: isDark ? 'rgba(245, 158, 11, 0.12)' : 'rgba(245, 158, 11, 0.08)',
                                    color: isDark ? '#FBBF24' : '#B45309',
                                    '&:hover': {
                                        bgcolor: isDark ? 'rgba(245, 158, 11, 0.22)' : 'rgba(245, 158, 11, 0.16)',
                                    },
                                    '&:focus-visible': { outline: '3px solid #F59E0B', outlineOffset: '2px' },
                                }}
                            >
                                <MenuIcon sx={{ fontSize: 24 }} />
                            </IconButton>
                        </Box>
                    </Toolbar>
                </Box>

                {/* Tier 3: Service Bar below Navbar (hidden once page scrolls so sticky header stays compact) */}
                <Collapse in={!isScrolled} timeout={200}>
                    <Box
                        component="nav"
                        aria-label="Services navigation"
                        className="hidden md:block"
                        sx={{
                            borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E2E8F0',
                            bgcolor: isDark ? 'rgba(7, 13, 25, 0.65)' : '#F8FAFC',
                        }}
                    >
                        <Box
                            sx={{
                                ...SITE_CONTAINER_SX,
                                py: 0.75,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: { xs: 'flex-start', lg: 'space-between' },
                                gap: { xs: 0.75, lg: 1.5 },
                                overflowX: 'auto',
                                WebkitOverflowScrolling: 'touch',
                                scrollbarWidth: 'none',
                                '&::-webkit-scrollbar': { display: 'none' },
                            }}
                        >
                            {/* Left: Branch Selector Dropdown & Dynamic Service Pills */}
                            <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: { xs: 0.75, sm: 1 }, flexShrink: 0 }}>
                                {publicBranches.length > 0 && (
                                    <Box sx={{ display: 'inline-flex', alignItems: 'center', mr: 0.5, flexShrink: 0 }}>
                                        <Button
                                            size="small"
                                            onClick={handleOpenBranchMenu}
                                            aria-label="Select active branch"
                                            aria-controls={isBranchMenuOpen ? 'branch-menu-tier3' : undefined}
                                            aria-haspopup="true"
                                            aria-expanded={isBranchMenuOpen}
                                            startIcon={<LocationOnIcon sx={{ color: '#F59E0B !important', fontSize: 17 }} />}
                                            endIcon={<KeyboardArrowDownIcon sx={{ fontSize: 16 }} />}
                                            sx={{
                                                bgcolor: isDark ? 'rgba(245, 158, 11, 0.14)' : '#FEF3C7',
                                                color: isDark ? '#FBBF24' : '#92400E',
                                                border: isDark ? '1px solid rgba(245, 158, 11, 0.35)' : '1px solid #FDE68A',
                                                fontWeight: 800,
                                                fontSize: '13px',
                                                borderRadius: 9999,
                                                px: 1.5,
                                                py: '5px',
                                                whiteSpace: 'nowrap',
                                                textTransform: 'none',
                                                flexShrink: 0,
                                                '&:hover': {
                                                    bgcolor: isDark ? 'rgba(245, 158, 11, 0.24)' : '#FDE68A',
                                                },
                                            }}
                                        >
                                            {activeBranch?.city || activeBranch?.name || 'Hub'} Hub
                                        </Button>
                                        <Menu
                                            id="branch-menu-tier3"
                                            anchorEl={branchMenuAnchor}
                                            open={isBranchMenuOpen}
                                            onClose={handleCloseBranchMenu}
                                            PaperProps={{
                                                sx: {
                                                    mt: 1,
                                                    minWidth: 230,
                                                    borderRadius: 2.5,
                                                    bgcolor: isDark ? '#0F172A' : '#FFFFFF',
                                                    color: isDark ? '#F8FAFC' : '#0F172A',
                                                    border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #E2E8F0',
                                                    boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
                                                    p: 0.5,
                                                },
                                            }}
                                        >
                                            <Box sx={{ px: 2, py: 0.8, borderBottom: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #E2E8F0' }}>
                                                <Typography variant="caption" sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: isDark ? '#94A3B8' : '#64748B' }}>
                                                    Select Operating Hub
                                                </Typography>
                                            </Box>
                                            {publicBranches.map((branch) => {
                                                const isSelected = String(branch.id) === String(activeBranch?.id);
                                                return (
                                                    <MenuItem
                                                        key={branch.id}
                                                        onClick={() => handleSelectBranch(branch)}
                                                        selected={isSelected}
                                                        sx={{
                                                            borderRadius: 1.5,
                                                            my: 0.2,
                                                            py: 0.9,
                                                            px: 1.5,
                                                            bgcolor: isSelected ? (isDark ? 'rgba(245, 158, 11, 0.15)' : '#FEF3C7') : 'transparent',
                                                        }}
                                                    >
                                                        <ListItemIcon sx={{ minWidth: 28 }}>
                                                            <LocationOnIcon sx={{ fontSize: 17, color: isSelected ? '#F59E0B' : (isDark ? '#64748B' : '#94A3B8') }} />
                                                        </ListItemIcon>
                                                        <ListItemText
                                                            primary={
                                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                                    <Typography variant="body2" sx={{ fontWeight: isSelected ? 800 : 600 }}>
                                                                        {branch.city || branch.name}
                                                                    </Typography>
                                                                    {isSelected && (
                                                                        <Chip label="Active" size="small" sx={{ height: 16, fontSize: '0.62rem', fontWeight: 800, bgcolor: '#F59E0B', color: '#0F172A' }} />
                                                                    )}
                                                                </Box>
                                                            }
                                                            secondary={
                                                                <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B', display: 'block', fontSize: '0.7rem' }}>
                                                                    {branch.name}
                                                                </Typography>
                                                            }
                                                        />
                                                    </MenuItem>
                                                );
                                            })}
                                            {typeof navigator !== 'undefined' && 'geolocation' in navigator && (
                                                <MenuItem
                                                    onClick={handleUseMyLocation}
                                                    disabled={geoBusy}
                                                    sx={{
                                                        borderRadius: 1.5,
                                                        mt: 0.5,
                                                        py: 0.8,
                                                        px: 1.5,
                                                        borderTop: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #E2E8F0',
                                                    }}
                                                >
                                                    <ListItemIcon sx={{ minWidth: 28 }}>
                                                        <MyLocationIcon sx={{ fontSize: 16, color: '#0284C7' }} />
                                                    </ListItemIcon>
                                                    <ListItemText
                                                        primary={
                                                            <Typography variant="caption" sx={{ fontWeight: 700, color: '#0284C7' }}>
                                                                {geoBusy ? 'Detecting Nearest Hub...' : 'Use My Location'}
                                                            </Typography>
                                                        }
                                                    />
                                                </MenuItem>
                                            )}
                                        </Menu>
                                    </Box>
                                )}

                                {visibleServicesList.map((svc) => {
                                    const active = isServiceLinkActive(svc);
                                    const serviceHref = getServiceHref(svc);
                                    return (
                                        <Link
                                            key={svc.key || svc.slug}
                                            href={serviceHref}
                                            style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '6px',
                                                padding: '6px 12px',
                                                borderRadius: '9999px',
                                                fontSize: '13px',
                                                fontWeight: active ? 800 : 600,
                                                whiteSpace: 'nowrap',
                                                flexShrink: 0,
                                                textDecoration: 'none',
                                                color: active ? '#D97706' : (isDark ? '#CBD5E1' : '#334155'),
                                                backgroundColor: active
                                                    ? (isDark ? 'rgba(217, 119, 6, 0.16)' : '#FEF3C7')
                                                    : 'transparent',
                                                border: `1px solid ${active ? 'rgba(217, 119, 6, 0.45)' : 'transparent'}`,
                                                transition: 'all 0.2s ease',
                                            }}
                                        >
                                            <Box
                                                component="span"
                                                sx={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    color: active ? '#D97706' : (isDark ? '#94A3B8' : '#64748B'),
                                                    '& svg': { fontSize: 17 },
                                                }}
                                            >
                                                {renderServiceIcon(svc)}
                                            </Box>
                                            <span>{svc.label || svc.shortTitle}</span>
                                        </Link>
                                    );
                                })}
                            </Box>

                            {/* Right: Active Branch Direct Contact Desk */}
                            {activeBranch && (
                                <Box
                                    sx={{
                                        display: { xs: 'none', md: 'inline-flex' },
                                        alignItems: 'center',
                                        gap: 1.25,
                                        ml: 'auto',
                                        pl: 2,
                                        borderLeft: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #E2E8F0',
                                        flexShrink: 0,
                                    }}
                                >
                                    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
                                        <Box
                                            sx={{
                                                width: 7,
                                                height: 7,
                                                borderRadius: '50%',
                                                bgcolor: '#10B981',
                                                boxShadow: '0 0 0 2px rgba(16, 185, 129, 0.2)',
                                            }}
                                        />
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                fontWeight: 800,
                                                fontSize: '12px',
                                                color: isDark ? '#E2E8F0' : '#1E293B',
                                                whiteSpace: 'nowrap',
                                            }}
                                        >
                                            {activeBranch.name || activeBranch.city} Desk
                                        </Typography>
                                    </Box>

                                    <Box
                                        component="a"
                                        href={`tel:${activeBranch.phone || primaryPhone}`}
                                        aria-label={`Call ${activeBranch.name || activeBranch.city || 'branch'} desk`}
                                        sx={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: 0.5,
                                            px: 1.25,
                                            py: '4px',
                                            borderRadius: 9999,
                                            fontSize: '12px',
                                            fontWeight: 700,
                                            color: isDark ? '#FBBF24' : '#92400E',
                                            bgcolor: isDark ? 'rgba(245, 158, 11, 0.12)' : '#FEF3C7',
                                            border: isDark ? '1px solid rgba(245, 158, 11, 0.25)' : '1px solid #FDE68A',
                                            textDecoration: 'none',
                                            whiteSpace: 'nowrap',
                                            transition: 'all 0.15s ease',
                                            '&:hover': {
                                                bgcolor: isDark ? 'rgba(245, 158, 11, 0.22)' : '#FDE68A',
                                            },
                                        }}
                                    >
                                        <PhoneIcon sx={{ fontSize: 13, color: '#F59E0B' }} />
                                        <span>{formatBranchPhone(activeBranch.phone || primaryPhone)}</span>
                                    </Box>

                                    <Box
                                        component="a"
                                        href={`https://wa.me/${(activeBranch.whatsapp_number || activeBranch.whatsapp || activeBranch.phone || primaryWhatsappDigits).replace(/\D/g, '')}?text=${encodeURIComponent(`Hi GK WhizWheel ${(activeBranch.name || activeBranch.city || '').replace(/\s*Hub$/i, '')} Hub, I would like to enquire about your services.`)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={`WhatsApp ${activeBranch.city || 'branch'} desk`}
                                        sx={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: 0.5,
                                            px: 1.25,
                                            py: '4px',
                                            borderRadius: 9999,
                                            fontSize: '12px',
                                            fontWeight: 700,
                                            color: isDark ? '#34D399' : '#047857',
                                            bgcolor: isDark ? 'rgba(16, 185, 129, 0.12)' : '#ECFDF5',
                                            border: isDark ? '1px solid rgba(16, 185, 129, 0.25)' : '1px solid #A7F3D0',
                                            textDecoration: 'none',
                                            whiteSpace: 'nowrap',
                                            transition: 'all 0.15s ease',
                                            '&:hover': {
                                                bgcolor: isDark ? 'rgba(16, 185, 129, 0.22)' : '#D1FAE5',
                                            },
                                        }}
                                    >
                                        <WhatsAppIcon sx={{ fontSize: 14, color: '#10B981' }} />
                                        <span>WhatsApp</span>
                                    </Box>
                                </Box>
                            )}
                        </Box>
                    </Box>
                </Collapse>
            </AppBar>

            {/* Desktop 3-Column Branch-Wise Services Mega Menu Popover */}
            <Popover
                id="desktop-services-popover"
                open={isServicesOpen}
                anchorEl={servicesAnchorEl}
                onClose={handleCloseServicesMenu}
                disableRestoreFocus
                sx={{ pointerEvents: 'none' }}
                anchorOrigin={{
                    vertical: 'bottom',
                    horizontal: 'left',
                }}
                transformOrigin={{
                    vertical: 'top',
                    horizontal: 'left',
                }}
                slotProps={{
                    paper: {
                        onMouseEnter: clearServicesCloseTimer,
                        onMouseLeave: handleHoverServicesClose,
                        sx: {
                            pointerEvents: 'auto',
                            mt: 1.5,
                            width: 820,
                            maxWidth: '92vw',
                            p: 2.5,
                            borderRadius: 4,
                            bgcolor: isDark ? '#0F172A' : '#FFFFFF',
                            color: isDark ? '#F8FAFC' : '#0F172A',
                            border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid rgba(226, 232, 240, 0.9)',
                            boxShadow: isDark
                                ? '0 25px 50px -12px rgba(0,0,0,0.85), 0 0 0 1px rgba(255,255,255,0.08)'
                                : '0 25px 50px -12px rgba(15, 23, 42, 0.18), 0 1px 3px rgba(0,0,0,0.05)',
                            backgroundImage: 'none',
                        },
                    },
                }}
            >
                {(() => {
                    const branchOne = publicBranches.find((b) => (b.slug || '').toLowerCase().includes('honnavar')) || publicBranches[0] || null;
                    const branchTwo = publicBranches.find((b) => (b.slug || '').toLowerCase().includes('murudeshwar') && b.id !== branchOne?.id)
                        || publicBranches.find((b) => b.id !== branchOne?.id)
                        || null;
                    const extraBranches = publicBranches.filter((b) => b.id !== branchOne?.id && b.id !== branchTwo?.id);
                    const activeBranchCity = (activeBranch?.city || activeBranch?.name || 'Coastal').replace(/\s+Hub$/i, '').trim();

                    const renderBranchColumn = (branchObj, withLeftBorder = false) => {
                        if (!branchObj) return null;
                        const bCity = (branchObj.city || branchObj.name || '').replace(/\s+Hub$/i, '').trim();
                        const bServices = Array.isArray(branchObj.enabled_services) ? branchObj.enabled_services : [];
                        return (
                            <div
                                className={`col-span-4 ${
                                    withLeftBorder
                                        ? isDark
                                            ? 'border-l border-white/10 pl-5'
                                            : 'border-l border-slate-100 pl-5'
                                        : ''
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2 mb-3">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                        <LocationOnIcon sx={{ fontSize: 16, color: isDark ? '#38BDF8' : '#0F766E' }} />
                                        <span className={`text-sm font-extrabold truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                            {bCity}
                                        </span>
                                    </div>
                                    <span
                                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                            isDark ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-600'
                                        }`}
                                    >
                                        {bServices.length} Services
                                    </span>
                                </div>
                                <div className="space-y-1">
                                    {bServices.map((svc) => (
                                        <Link
                                            key={`${branchObj.slug}-${svc.slug}`}
                                            href={svc.url || `/${branchObj.slug}/services/${svc.slug}`}
                                            onClick={handleCloseServicesMenu}
                                            className={`group flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl no-underline transition-colors ${
                                                isDark
                                                    ? 'text-slate-200 hover:bg-white/5'
                                                    : 'text-slate-800 hover:bg-slate-50'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <span
                                                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                                                        isDark ? 'bg-white/10' : 'bg-slate-100'
                                                    }`}
                                                >
                                                    {renderServiceIcon(svc)}
                                                </span>
                                                <span className="text-xs font-bold truncate">
                                                    {svc.label || svc.name}
                                                </span>
                                            </div>
                                            <span className="text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity text-amber-500">
                                                →
                                            </span>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        );
                    };

                    return (
                        <div>
                            <div className="grid grid-cols-12 gap-5">
                                {renderBranchColumn(branchOne, false)}
                                {renderBranchColumn(branchTwo, true)}

                                {/* Column 3: Offers & Promo Spotlight Card */}
                                <div className="col-span-4">
                                    <div className="h-full rounded-xl bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 text-white p-4 flex flex-col justify-between gap-3 border border-white/10">
                                        <div>
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-400/20 text-amber-300 border border-amber-400/30">
                                                {activePromo ? 'SPECIAL OFFER' : 'INSTANT BOOKING'}
                                            </span>
                                            {activePromo ? (
                                                <>
                                                    <h4 className="m-0 mt-2.5 text-lg font-black tracking-tight text-white">
                                                        {activePromo.discount_label}
                                                    </h4>
                                                    <p className="m-0 mt-1 text-xs leading-relaxed text-slate-300">
                                                        {activePromo.description}
                                                    </p>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (typeof navigator !== 'undefined' && navigator.clipboard) {
                                                                navigator.clipboard.writeText(activePromo.code);
                                                                setPromoCopied(true);
                                                                setTimeout(() => setPromoCopied(false), 1800);
                                                            }
                                                        }}
                                                        className="mt-3 w-full px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-dashed border-amber-300/50 text-xs font-extrabold text-amber-300 flex items-center justify-between cursor-pointer transition"
                                                    >
                                                        <span>Code: {activePromo.code}</span>
                                                        <span className="text-[10px] text-white">
                                                            {promoCopied ? 'Copied! ✓' : 'Copy'}
                                                        </span>
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    <h4 className="m-0 mt-2.5 text-base font-black tracking-tight text-white">
                                                        Ride Coastal Karnataka
                                                    </h4>
                                                    <p className="m-0 mt-1.5 text-xs leading-relaxed text-slate-300">
                                                        ₹0 Security Deposit · 1 Complimentary ISI Helmet Included · Instant QR Pass
                                                    </p>
                                                </>
                                            )}
                                        </div>

                                        <Link
                                            href={`/${activeBranchSlug}/services/bikes`}
                                            onClick={handleCloseServicesMenu}
                                            className="w-full py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold text-center no-underline transition"
                                        >
                                            {activePromo ? 'Claim & Book →' : `Explore ${activeBranchCity} Rides →`}
                                        </Link>
                                    </div>
                                </div>
                            </div>

                            {extraBranches.length > 0 && (
                                <div className={`mt-3 pt-3 border-t flex items-center flex-wrap gap-2 text-xs ${isDark ? 'border-white/10 text-slate-300' : 'border-slate-100 text-slate-600'}`}>
                                    <span className="font-bold">More Hubs:</span>
                                    {extraBranches.map((eb) => {
                                        const ebCity = (eb.city || eb.name || '').replace(/\s+Hub$/i, '').trim();
                                        return (
                                            <Link
                                                key={eb.id || eb.slug}
                                                href={`/${eb.slug}/services/${eb.enabled_services?.[0]?.slug || 'bikes'}`}
                                                onClick={handleCloseServicesMenu}
                                                className={`px-2.5 py-1 rounded-full text-xs font-bold no-underline border ${
                                                    isDark ? 'border-white/15 text-slate-200 hover:bg-white/10' : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                                                }`}
                                            >
                                                {ebCity} ({eb.enabled_services?.length || 0})
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Clean Mega Menu Footer Bar */}
                            <div
                                className={`mt-4 pt-3.5 border-t flex items-center justify-between gap-4 text-xs ${
                                    isDark ? 'border-white/10 text-slate-300' : 'border-slate-100 text-slate-600'
                                }`}
                            >
                                <div className="flex items-center gap-3 flex-wrap font-semibold">
                                    {[branchOne, branchTwo]
                                        .filter((b) => b && b.phone)
                                        .map((b, idx) => {
                                            const bCity = (b.city || b.name || '').replace(/\s+Hub$/i, '').trim();
                                            return (
                                                <React.Fragment key={b.id || b.slug}>
                                                    {idx > 0 && <span className="opacity-40">·</span>}
                                                    <span>
                                                        {bCity}:{' '}
                                                        <a
                                                            href={`tel:${String(b.phone).replace(/\s+/g, '')}`}
                                                            className={`font-bold no-underline ${isDark ? 'text-sky-400' : 'text-teal-700'}`}
                                                        >
                                                            {b.phone}
                                                        </a>
                                                    </span>
                                                </React.Fragment>
                                            );
                                        })}
                                </div>
                                <div className="flex items-center gap-4 shrink-0">
                                    <Link
                                        href="/blog"
                                        onClick={handleCloseServicesMenu}
                                        className={`font-bold no-underline ${isDark ? 'text-sky-400 hover:underline' : 'text-sky-700 hover:underline'}`}
                                    >
                                        Travel Guides &amp; Blogs →
                                    </Link>
                                    <Link
                                        href="/services"
                                        onClick={handleCloseServicesMenu}
                                        className={`font-extrabold no-underline ${isDark ? 'text-amber-400 hover:underline' : 'text-amber-700 hover:underline'}`}
                                    >
                                        View All Services →
                                    </Link>
                                </div>
                            </div>
                        </div>
                    );
                })()}
            </Popover>

            {/* Right-Side Mobile Drawer Menu Window */}
            <Drawer
                anchor="right"
                open={mobileDrawerOpen}
                onClose={handleCloseMobileDrawer}
                PaperProps={{
                    sx: {
                        width: { xs: '88vw', sm: 380 },
                        maxWidth: 400,
                        bgcolor: isDark ? '#0F172A' : '#FFFFFF',
                        color: isDark ? '#F8FAFC' : '#0F172A',
                        backgroundImage: 'none',
                        borderLeft: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #E2E8F0',
                        boxShadow: isDark
                            ? '-10px 0 30px rgba(0,0,0,0.7)'
                            : '-10px 0 30px rgba(15, 23, 42, 0.1)',
                        display: 'flex',
                        flexDirection: 'column',
                        overscrollBehavior: 'contain',
                    },
                }}
            >
                {/* Drawer Header */}
                <Box
                    sx={{
                        p: 2.5,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderBottom: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E2E8F0',
                    }}
                >
                    <Box
                        component={Link}
                        href="/"
                        onClick={handleCloseMobileDrawer}
                        aria-label="G.K. WhizWheel Home"
                        sx={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}
                    >
                        <Box
                            component="img"
                            src="/images/whizwheel-logo.png"
                            alt="G.K. WhizWheel"
                            sx={{ width: 200, maxWidth: '100%', height: 'auto', display: 'block', objectFit: 'contain' }}
                        />
                    </Box>

                    <Stack direction="row" spacing={1} alignItems="center">
                        <IconButton
                            onClick={toggleColorMode}
                            aria-label="Toggle dark or light theme"
                            size="small"
                            sx={{
                                p: 0.8,
                                borderRadius: 2,
                                border: isDark ? '1px solid rgba(255, 255, 255, 0.15)' : '1px solid #CBD5E1',
                                bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : '#F1F5F9',
                                color: isDark ? '#FBBF24' : '#0F172A',
                            }}
                        >
                            {isDark ? <LightModeIcon sx={{ fontSize: 20 }} /> : <DarkModeIcon sx={{ fontSize: 20 }} />}
                        </IconButton>
                        <IconButton
                            onClick={handleCloseMobileDrawer}
                            aria-label="Close navigation menu"
                            size="small"
                            sx={{
                                p: 0.8,
                                borderRadius: 2,
                                bgcolor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9',
                                color: isDark ? '#CBD5E1' : '#475569',
                                '&:hover': {
                                    bgcolor: isDark ? 'rgba(255, 255, 255, 0.12)' : '#E2E8F0',
                                    color: isDark ? '#FFFFFF' : '#0F172A',
                                },
                                '&:focus-visible': { outline: '2px solid #F59E0B' },
                            }}
                        >
                            <CloseIcon sx={{ fontSize: 22 }} />
                        </IconButton>
                    </Stack>
                </Box>

                {/* Drawer Scrollable Content */}
                <Box sx={{ p: 2.5, overflowY: 'auto', flexGrow: 1 }}>
                    {/* User Profile / Quick Auth Bar */}
                    {auth?.user ? (
                        <Paper
                            elevation={0}
                            sx={{
                                p: 2,
                                mb: 2.5,
                                bgcolor: isDark ? 'rgba(30, 41, 59, 0.7)' : '#F8FAFC',
                                border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #E2E8F0',
                                borderRadius: 3,
                            }}
                        >
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                                <Avatar
                                    sx={{
                                        width: 40,
                                        height: 40,
                                        bgcolor: '#F59E0B',
                                        color: '#0F172A',
                                        fontWeight: 900,
                                    }}
                                >
                                    {auth.user.name ? auth.user.name.charAt(0).toUpperCase() : 'U'}
                                </Avatar>
                                <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                                    <Typography variant="subtitle2" sx={{ fontWeight: 800, color: isDark ? '#FFFFFF' : '#0F172A', noWrap: true }}>
                                        {auth.user.name}
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B', display: 'block', noWrap: true }}>
                                        {auth.user.email || auth.user.phone}
                                    </Typography>
                                </Box>
                                <Chip
                                    label={auth.user.role === 'customer' ? 'Verified' : 'Staff'}
                                    size="small"
                                    color={auth.user.role === 'customer' ? 'warning' : 'primary'}
                                    sx={{ height: 20, fontSize: '0.65rem', fontWeight: 800 }}
                                />
                            </Box>

                            <Stack spacing={1}>
                                <Button
                                    component={Link}
                                    href="/account"
                                    onClick={handleCloseMobileDrawer}
                                    variant="outlined"
                                    size="small"
                                    startIcon={<ReceiptLongIcon sx={{ color: '#F59E0B' }} />}
                                    fullWidth
                                    sx={{
                                        justifyContent: 'flex-start',
                                        borderColor: isDark ? 'rgba(255,255,255,0.15)' : '#CBD5E1',
                                        color: isDark ? '#E2E8F0' : '#1E293B',
                                        fontWeight: 700,
                                    }}
                                >
                                    My Bookings
                                </Button>
                                <Button
                                    component={Link}
                                    href="/track-booking"
                                    onClick={handleCloseMobileDrawer}
                                    variant="outlined"
                                    size="small"
                                    startIcon={<QrCode2Icon sx={{ color: '#0F766E' }} />}
                                    fullWidth
                                    sx={{
                                        justifyContent: 'flex-start',
                                        borderColor: isDark ? 'rgba(255,255,255,0.15)' : '#CBD5E1',
                                        color: isDark ? '#E2E8F0' : '#1E293B',
                                        fontWeight: 700,
                                    }}
                                >
                                    My Pass (Track Booking)
                                </Button>
                                <Button
                                    component={Link}
                                    href="/how-it-works"
                                    onClick={handleCloseMobileDrawer}
                                    variant="outlined"
                                    size="small"
                                    startIcon={<VerifiedUserIcon sx={{ color: '#10B981' }} />}
                                    fullWidth
                                    sx={{
                                        justifyContent: 'flex-start',
                                        borderColor: isDark ? 'rgba(255,255,255,0.15)' : '#CBD5E1',
                                        color: isDark ? '#E2E8F0' : '#1E293B',
                                        fontWeight: 700,
                                    }}
                                >
                                    Pickup Checklist
                                </Button>
                                {(auth?.admin || (auth?.user && auth.user.role !== 'customer')) && (
                                    <Button
                                        component={Link}
                                        href="/admin/dashboard"
                                        onClick={handleCloseMobileDrawer}
                                        variant="outlined"
                                        size="small"
                                        startIcon={<AdminPanelSettingsIcon sx={{ color: '#3B82F6' }} />}
                                        fullWidth
                                        sx={{
                                            justifyContent: 'flex-start',
                                            borderColor: isDark ? 'rgba(255,255,255,0.15)' : '#CBD5E1',
                                            color: isDark ? '#E2E8F0' : '#1E293B',
                                            fontWeight: 700,
                                        }}
                                    >
                                        Staff Console
                                    </Button>
                                )}
                                <Button
                                    onClick={() => {
                                        handleCloseMobileDrawer();
                                        router.post('/logout', {}, {
                                            onFinish: () => { window.location.href = '/'; },
                                        });
                                    }}
                                    size="small"
                                    startIcon={<LogoutIcon sx={{ color: '#EF4444' }} />}
                                    fullWidth
                                    sx={{
                                        justifyContent: 'flex-start',
                                        color: '#EF4444',
                                        fontWeight: 700,
                                    }}
                                >
                                    Sign Out
                                </Button>
                            </Stack>
                        </Paper>
                    ) : (
                        <Paper
                            elevation={0}
                            sx={{
                                p: 2,
                                mb: 2.5,
                                bgcolor: isDark ? 'rgba(245, 158, 11, 0.08)' : '#FFFBEB',
                                border: isDark ? '1px solid rgba(245, 158, 11, 0.25)' : '1px solid #FDE68A',
                                borderRadius: 3,
                            }}
                        >
                            <Typography variant="subtitle2" sx={{ fontWeight: 850, color: isDark ? '#FBBF24' : '#92400E', mb: 0.5 }}>
                                Explore and book our services
                            </Typography>
                            <Typography variant="caption" sx={{ color: isDark ? '#CBD5E1' : '#475569', display: 'block', mb: 1.5, lineHeight: 1.4 }}>
                                Sign in to manage bookings, or browse bikes, cabs, activities and stays.
                            </Typography>
                            <Stack direction="row" spacing={1}>
                                <Button
                                    component={Link}
                                    href="/login"
                                    onClick={handleCloseMobileDrawer}
                                    variant="outlined"
                                    size="small"
                                    fullWidth
                                    sx={{
                                        fontWeight: 800,
                                        borderColor: isDark ? 'rgba(255, 255, 255, 0.25)' : '#CBD5E1',
                                        color: isDark ? '#FFFFFF' : '#0F172A',
                                    }}
                                >
                                    Sign In
                                </Button>
                                <Button
                                    component={Link}
                                    href={getServiceHref({ slug: 'bikes' })}
                                    onClick={handleCloseMobileDrawer}
                                    variant="contained"
                                    color="secondary"
                                    size="small"
                                    fullWidth
                                    sx={{
                                        fontWeight: 850,
                                        bgcolor: '#F59E0B',
                                        color: '#0F172A',
                                        '&:hover': { bgcolor: '#D97706' },
                                    }}
                                >
                                    Rent a Bike
                                </Button>
                            </Stack>
                        </Paper>
                    )}

                    {/* Branch Switcher in Mobile Drawer */}
                    {publicBranches.length > 0 && (
                        <Box sx={{ mb: 2.5, p: 1.5, borderRadius: 2.5, bgcolor: isDark ? 'rgba(255, 255, 255, 0.04)' : '#F1F5F9', border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E2E8F0' }}>
                            <Typography variant="caption" sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: isDark ? '#94A3B8' : '#64748B', display: 'block', mb: 1 }}>
                                Operating Hub
                            </Typography>
                            <Stack direction="row" spacing={1}>
                                {publicBranches.map((branch) => {
                                    const isSelected = String(branch.id) === String(activeBranch?.id);
                                    return (
                                        <Button
                                            key={branch.id}
                                            fullWidth
                                            size="small"
                                            onClick={() => handleSelectBranch(branch)}
                                            startIcon={<LocationOnIcon sx={{ fontSize: 16 }} />}
                                            sx={{
                                                borderRadius: 2,
                                                fontWeight: isSelected ? 800 : 600,
                                                fontSize: '0.8rem',
                                                textTransform: 'none',
                                                bgcolor: isSelected ? '#F59E0B' : (isDark ? 'rgba(255, 255, 255, 0.06)' : '#FFFFFF'),
                                                color: isSelected ? '#0F172A' : (isDark ? '#E2E8F0' : '#334155'),
                                                border: `1px solid ${isSelected ? '#F59E0B' : (isDark ? 'rgba(255, 255, 255, 0.1)' : '#CBD5E1')}`,
                                                '&:hover': {
                                                    bgcolor: isSelected ? '#D97706' : (isDark ? 'rgba(255, 255, 255, 0.12)' : '#E2E8F0'),
                                                },
                                            }}
                                        >
                                            {branch.city || branch.name}
                                        </Button>
                                    );
                                })}
                            </Stack>
                        </Box>
                    )}

                    {/* Navigation Menu List */}
                    <Typography
                        variant="caption"
                        sx={{
                            color: isDark ? '#94A3B8' : '#64748B',
                            fontWeight: 800,
                            letterSpacing: '0.06em',
                            textTransform: 'uppercase',
                            px: 1,
                            mb: 1,
                            display: 'block',
                        }}
                    >
                        Navigation
                    </Typography>

                    <List disablePadding sx={{ mb: 2.5 }}>
                        {/* Home Link */}
                        <ListItem disablePadding sx={{ mb: 0.6 }}>
                            <ListItemButton
                                component={Link}
                                href="/"
                                onClick={handleCloseMobileDrawer}
                                sx={{
                                    py: 1.1,
                                    px: 1.5,
                                    borderRadius: 2.5,
                                    bgcolor: url === '/'
                                        ? (isDark ? 'rgba(245, 158, 11, 0.15)' : 'rgba(245, 158, 11, 0.1)')
                                        : 'transparent',
                                    border: url === '/'
                                        ? (isDark ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid rgba(217, 119, 6, 0.3)')
                                        : '1px solid transparent',
                                    '&:hover': {
                                        bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : '#F1F5F9',
                                    },
                                }}
                            >
                                <ListItemIcon sx={{ minWidth: 36 }}>
                                    <HomeIcon fontSize="small" sx={{ color: '#F59E0B' }} />
                                </ListItemIcon>
                                <ListItemText
                                    primary="Home"
                                    primaryTypographyProps={{
                                        fontWeight: url === '/' ? 850 : 650,
                                        fontSize: '0.92rem',
                                        color: url === '/' ? (isDark ? '#FBBF24' : '#B45309') : (isDark ? '#E2E8F0' : '#1E293B'),
                                    }}
                                />
                            </ListItemButton>
                        </ListItem>

                        {/* About Link */}
                        <ListItem disablePadding sx={{ mb: 0.6 }}>
                            <ListItemButton
                                component={Link}
                                href="/about"
                                onClick={handleCloseMobileDrawer}
                                sx={{
                                    py: 1.1,
                                    px: 1.5,
                                    borderRadius: 2.5,
                                    bgcolor: url.startsWith('/about')
                                        ? (isDark ? 'rgba(245, 158, 11, 0.15)' : 'rgba(245, 158, 11, 0.1)')
                                        : 'transparent',
                                    border: url.startsWith('/about')
                                        ? (isDark ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid rgba(217, 119, 6, 0.3)')
                                        : '1px solid transparent',
                                    '&:hover': { bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : '#F1F5F9' },
                                }}
                            >
                                <ListItemIcon sx={{ minWidth: 36 }}>
                                    <InfoIcon fontSize="small" sx={{ color: '#10B981' }} />
                                </ListItemIcon>
                                <ListItemText
                                    primary="About"
                                    primaryTypographyProps={{
                                        fontWeight: url.startsWith('/about') ? 850 : 650,
                                        fontSize: '0.92rem',
                                        color: url.startsWith('/about') ? (isDark ? '#FBBF24' : '#B45309') : (isDark ? '#E2E8F0' : '#1E293B'),
                                    }}
                                />
                            </ListItemButton>
                        </ListItem>

                        {/* Services Collapsible Group */}
                        <ListItem disablePadding sx={{ mb: 0.6 }}>
                            <ListItemButton
                                onClick={handleToggleMobileServices}
                                sx={{
                                    py: 1.1,
                                    px: 1.5,
                                    borderRadius: 2.5,
                                    bgcolor: (url.startsWith('/services') || url.startsWith('/bikes'))
                                        ? (isDark ? 'rgba(245, 158, 11, 0.15)' : 'rgba(245, 158, 11, 0.1)')
                                        : 'transparent',
                                    border: (url.startsWith('/services') || url.startsWith('/bikes'))
                                        ? (isDark ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid rgba(217, 119, 6, 0.3)')
                                        : '1px solid transparent',
                                    '&:hover': {
                                        bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : '#F1F5F9',
                                    },
                                }}
                            >
                                <ListItemIcon sx={{ minWidth: 36 }}>
                                    <ExploreIcon fontSize="small" sx={{ color: '#38BDF8' }} />
                                </ListItemIcon>
                                <ListItemText
                                    primary="Services"
                                    primaryTypographyProps={{
                                        fontWeight: (url.startsWith('/services') || url.startsWith('/bikes')) ? 850 : 650,
                                        fontSize: '0.92rem',
                                        color: (url.startsWith('/services') || url.startsWith('/bikes'))
                                            ? (isDark ? '#FBBF24' : '#B45309')
                                            : (isDark ? '#E2E8F0' : '#1E293B'),
                                    }}
                                />
                                <Chip
                                    label={`${visibleServicesList.length} Services`}
                                    size="small"
                                    sx={{
                                        height: 20,
                                        fontSize: '0.68rem',
                                        fontWeight: 800,
                                        mr: 1,
                                        bgcolor: isDark ? 'rgba(16, 185, 129, 0.15)' : 'rgba(16, 185, 129, 0.1)',
                                        color: isDark ? '#34D399' : '#047857',
                                    }}
                                />
                                <KeyboardArrowDownIcon
                                    sx={{
                                        fontSize: 20,
                                        color: isDark ? '#94A3B8' : '#64748B',
                                        transition: 'transform 0.2s ease',
                                        transform: mobileServicesOpen ? 'rotate(180deg)' : 'none',
                                    }}
                                />
                            </ListItemButton>
                        </ListItem>

                        {/* Collapsible Branch-Wise Services Switcher + 2-Col Tiles + Promo */}
                        <Collapse in={mobileServicesOpen} timeout="auto" unmountOnExit>
                            <div className="mb-3 pt-1">
                                {/* Segmented Branch Switcher */}
                                {publicBranches.length > 0 && (
                                    <div className={`flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1 rounded-xl mb-2.5 ${isDark ? 'bg-slate-900 border border-white/10' : 'bg-slate-100 border border-slate-200/80'}`}>
                                        {publicBranches.map((b) => {
                                            const bCity = getBranchCityName(b);
                                            const isSelected = b.slug === selectedMenuBranch?.slug;
                                            return (
                                                <button
                                                    key={b.id || b.slug}
                                                    type="button"
                                                    onClick={() => handleSelectMenuBranch(b.slug)}
                                                    className={`flex-1 shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-extrabold border-0 cursor-pointer transition ${
                                                        isSelected
                                                            ? isDark
                                                                ? 'bg-sky-400 text-slate-950 shadow-xs'
                                                                : 'bg-white text-teal-800 shadow-xs'
                                                            : isDark
                                                                ? 'bg-transparent text-slate-300'
                                                                : 'bg-transparent text-slate-600'
                                                    }`}
                                                >
                                                    {bCity}
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}

                                {/* 2-Column Thumb-Friendly Service Tiles */}
                                <div className="grid grid-cols-2 gap-2.5">
                                    {selectedMenuBranchServices.map((svc, sIdx) => (
                                        <Link
                                            key={`${selectedMenuBranch?.slug}-${svc.slug}-${sIdx}`}
                                            href={`/${selectedMenuBranch?.slug || activeBranchSlug}/services/${svc.slug}`}
                                            onClick={handleCloseMobileDrawer}
                                            className={`rounded-xl border p-3 flex items-center gap-2.5 no-underline active:scale-[0.98] transition ${
                                                isDark
                                                    ? 'border-white/10 bg-white/5 text-slate-100'
                                                    : 'border-slate-200/90 bg-slate-50/70 text-slate-900'
                                            }`}
                                        >
                                            <span
                                                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                                    isDark ? 'bg-teal-500/20 text-teal-300' : 'bg-teal-50 text-teal-700'
                                                }`}
                                            >
                                                {renderServiceIcon(svc)}
                                            </span>
                                            <span className="text-xs font-bold line-clamp-1">
                                                {svc.label || svc.title}
                                            </span>
                                        </Link>
                                    ))}
                                </div>

                                {/* DB-Driven Offer / Promo Card */}
                                <div className="mt-2.5 rounded-xl bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white p-3.5 border border-white/10">
                                    {activePromo ? (
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="m-0 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                                                    SPECIAL OFFER
                                                </p>
                                                <p className="m-0 text-sm font-black text-white truncate">
                                                    {activePromo.discount_label}
                                                </p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (typeof navigator !== 'undefined' && navigator.clipboard) {
                                                        navigator.clipboard.writeText(activePromo.code);
                                                        setPromoCopied(true);
                                                        setTimeout(() => setPromoCopied(false), 1800);
                                                    }
                                                }}
                                                className="shrink-0 px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-extrabold border-0 cursor-pointer"
                                            >
                                                {promoCopied ? 'Copied! ✓' : `Copy ${activePromo.code}`}
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="m-0 text-[11px] font-extrabold text-amber-300">
                                                    ₹0 Security Deposit · Instant QR Pass
                                                </p>
                                            </div>
                                            <Link
                                                href={`/${selectedMenuBranch?.slug || activeBranchSlug}/services/bikes`}
                                                onClick={handleCloseMobileDrawer}
                                                className="shrink-0 px-2.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-extrabold no-underline"
                                            >
                                                Book in {selectedMenuBranchCity} →
                                            </Link>
                                        </div>
                                    )}
                                </div>

                                <Link
                                    href={`/services?branch=${encodeURIComponent(selectedMenuBranch?.slug || activeBranchSlug)}`}
                                    onClick={handleCloseMobileDrawer}
                                    className={`mt-2.5 inline-flex items-center text-xs font-extrabold no-underline ${isDark ? 'text-sky-400' : 'text-teal-700'}`}
                                >
                                    View All Services →
                                </Link>
                            </div>
                        </Collapse>

                        {/* Travel Guides Link */}
                        <ListItem disablePadding sx={{ mb: 0.6 }}>
                            <ListItemButton
                                component={Link}
                                href="/blog"
                                onClick={handleCloseMobileDrawer}
                                sx={{
                                    py: 1.1,
                                    px: 1.5,
                                    borderRadius: 2.5,
                                    bgcolor: url.startsWith('/blog')
                                        ? (isDark ? 'rgba(245, 158, 11, 0.15)' : 'rgba(245, 158, 11, 0.1)')
                                        : 'transparent',
                                    border: url.startsWith('/blog')
                                        ? (isDark ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid rgba(217, 119, 6, 0.3)')
                                        : '1px solid transparent',
                                    '&:hover': { bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : '#F1F5F9' },
                                }}
                            >
                                <ListItemIcon sx={{ minWidth: 36 }}>
                                    <ExploreIcon fontSize="small" sx={{ color: '#F59E0B' }} />
                                </ListItemIcon>
                                <ListItemText
                                    primary="Travel Guides & Blogs"
                                    primaryTypographyProps={{
                                        fontWeight: url.startsWith('/blog') ? 850 : 650,
                                        fontSize: '0.92rem',
                                        color: url.startsWith('/blog')
                                            ? (isDark ? '#FBBF24' : '#B45309')
                                            : (isDark ? '#E2E8F0' : '#1E293B'),
                                    }}
                                />
                            </ListItemButton>
                        </ListItem>

                        {/* Contact Link */}
                        <ListItem disablePadding sx={{ mb: 0.6 }}>
                            <ListItemButton
                                component={Link}
                                href="/contact"
                                onClick={handleCloseMobileDrawer}
                                sx={{
                                    py: 1.1,
                                    px: 1.5,
                                    borderRadius: 2.5,
                                    bgcolor: url.startsWith('/contact')
                                        ? (isDark ? 'rgba(245, 158, 11, 0.15)' : 'rgba(245, 158, 11, 0.1)')
                                        : 'transparent',
                                    border: url.startsWith('/contact')
                                        ? (isDark ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid rgba(217, 119, 6, 0.3)')
                                        : '1px solid transparent',
                                    '&:hover': { bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : '#F1F5F9' },
                                }}
                            >
                                <ListItemIcon sx={{ minWidth: 36 }}>
                                    <LocationOnIcon fontSize="small" sx={{ color: '#EF4444' }} />
                                </ListItemIcon>
                                <ListItemText
                                    primary="Contact"
                                    primaryTypographyProps={{
                                        fontWeight: url.startsWith('/contact') ? 850 : 650,
                                        fontSize: '0.92rem',
                                        color: url.startsWith('/contact') ? (isDark ? '#FBBF24' : '#B45309') : (isDark ? '#E2E8F0' : '#1E293B'),
                                    }}
                                />
                            </ListItemButton>
                        </ListItem>
                    </List>

                    {/* Hub Quick-Contact Box (Bound to Selected Menu Branch) */}
                    <Box
                        className="pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]"
                        sx={{
                            p: 2,
                            borderRadius: 3,
                            bgcolor: isDark ? 'rgba(16, 185, 129, 0.08)' : '#F0FDF4',
                            border: isDark ? '1px solid rgba(16, 185, 129, 0.2)' : '1px solid #BBF7D0',
                        }}
                    >
                        <Typography variant="caption" sx={{ color: isDark ? '#34D399' : '#15803D', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block', mb: 0.5 }}>
                            {selectedMenuBranchCity} Hub Desk
                        </Typography>
                        <Typography variant="body2" sx={{ color: isDark ? '#E2E8F0' : '#1E293B', fontWeight: 700, mb: 1.5, fontSize: '0.82rem' }}>
                            {selectedMenuBranch?.address_line || `${selectedMenuBranchCity}, Coastal Karnataka`}
                        </Typography>

                        <div className="grid grid-cols-2 gap-2">
                            {selectedMenuPhone && (
                                <a
                                    href={`tel:${String(selectedMenuPhone).replace(/\s+/g, '')}`}
                                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-extrabold bg-amber-400 text-slate-950 no-underline"
                                >
                                    <PhoneIcon sx={{ fontSize: 15 }} />
                                    <span>Call {selectedMenuBranchCity}</span>
                                </a>
                            )}
                            {selectedMenuWhatsappDigits && (
                                <a
                                    href={`https://wa.me/${selectedMenuWhatsappDigits}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-extrabold bg-emerald-600 text-white no-underline"
                                >
                                    <WhatsAppIcon sx={{ fontSize: 15 }} />
                                    <span>WhatsApp</span>
                                </a>
                            )}
                        </div>
                    </Box>
                </Box>

                {/* Drawer Footer Theme Switcher */}
                <Box
                    sx={{
                        p: 2,
                        borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E2E8F0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                    }}
                >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        {isDark ? <DarkModeIcon sx={{ fontSize: 18, color: '#FBBF24' }} /> : <LightModeIcon sx={{ fontSize: 18, color: '#F59E0B' }} />}
                        <Typography variant="body2" sx={{ fontWeight: 700, color: isDark ? '#E2E8F0' : '#1E293B', fontSize: '0.85rem' }}>
                            {isDark ? 'Dark Theme' : 'Light Theme'}
                        </Typography>
                    </Box>
                    <Button
                        onClick={toggleColorMode}
                        variant="outlined"
                        size="small"
                        sx={{
                            fontWeight: 750,
                            fontSize: '0.75rem',
                            borderColor: isDark ? 'rgba(255,255,255,0.2)' : '#CBD5E1',
                            color: isDark ? '#FBBF24' : '#0F172A',
                        }}
                    >
                        Switch to {isDark ? 'Light' : 'Dark'}
                    </Button>
                </Box>
            </Drawer>

            {/* Flash notification banner */}
            {flash?.success && (
                <Box sx={{ maxWidth: '1440px', mx: 'auto', px: { xs: 2, sm: 3, md: 4 }, mt: 2, width: '100%' }}>
                    <Alert severity="success" sx={{ borderRadius: 2 }}>
                        {flash.success}
                    </Alert>
                </Box>
            )}
            {flash?.error && (
                <Box sx={{ maxWidth: '1440px', mx: 'auto', px: { xs: 2, sm: 3, md: 4 }, mt: 2, width: '100%' }}>
                    <Alert severity="error" sx={{ borderRadius: 2 }}>
                        {flash.error}
                    </Alert>
                </Box>
            )}

            {activeBranch && activeBranch.accepting_online_bookings === false && (
                <Box sx={{ maxWidth: '1440px', mx: 'auto', px: { xs: 2, sm: 3, md: 4 }, mt: 2, width: '100%' }}>
                    <Alert severity="warning" sx={{ borderRadius: 2, fontWeight: 600 }}>
                        {activeBranch.booking_pause_notice || `${activeBranch.name} online bookings are temporarily paused. Please contact our desk on WhatsApp for assistance.`}
                    </Alert>
                </Box>
            )}

            {/* Main Content Area — Page controls internal container widths */}
            <Box component="main" id="main-content" tabIndex={-1} sx={{ flexGrow: 1, width: '100%', outline: 'none', pb: { xs: 'calc(76px + env(safe-area-inset-bottom, 16px))', md: noFooterMargin ? 0 : 0 } }}>
                {children}
            </Box>

            {/* Dark Coastal Desktop & Mobile Footers */}
            <FooterDesktop
                activeBranch={activeBranch}
                branches={publicBranches}
                primaryPhone={primaryBranchPhone}
                primaryWhatsappDigits={primaryWhatsappDigits}
                siteSettings={siteSettings}
                compactMobileFooter={compactMobileFooter}
                noFooterMargin={noFooterMargin}
            />
            {compactMobileFooter && (
                <FooterMobile
                    activeBranch={activeBranch}
                    branches={publicBranches}
                    primaryPhone={primaryBranchPhone}
                    primaryWhatsappDigits={primaryWhatsappDigits}
                />
            )}

            {/* Native Mobile App Dock (5-Tab Persistent Navigation) */}
            <Box
                component="nav"
                aria-label="Mobile Application Navigation"
                sx={{
                    display: { xs: 'grid', md: 'none' },
                    gridTemplateColumns: 'repeat(5, 1fr)',
                    position: 'fixed',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    zIndex: 1200,
                    bgcolor: isDark ? 'rgba(10, 15, 29, 0.96)' : 'rgba(255, 255, 255, 0.96)',
                    backdropFilter: 'blur(20px)',
                    borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.08)',
                    boxShadow: isDark ? '0 -6px 24px rgba(0, 0, 0, 0.6)' : '0 -4px 20px rgba(0, 0, 0, 0.08)',
                    pt: 0.65,
                    pb: 'calc(env(safe-area-inset-bottom, 8px) + 4px)',
                    px: 0.5,
                    alignItems: 'center',
                }}
            >
                {/* Tab 1: Home */}
                <Box
                    component={Link}
                    href="/"
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textDecoration: 'none',
                        py: 0.4,
                        px: 0.25,
                        position: 'relative',
                        color: isHomeActive ? '#F59E0B' : (isDark ? '#94A3B8' : '#64748B'),
                        transition: 'all 0.15s ease',
                        '&:active': { transform: 'scale(0.92)' },
                    }}
                >
                    <HomeIcon sx={{ fontSize: 22, color: isHomeActive ? '#F59E0B' : 'inherit' }} />
                    <Typography
                        variant="caption"
                        sx={{
                            fontSize: '0.67rem',
                            fontWeight: isHomeActive ? 850 : 600,
                            mt: 0.2,
                            letterSpacing: '-0.01em',
                            color: isHomeActive ? '#F59E0B' : 'inherit',
                        }}
                    >
                        Home
                    </Typography>
                    {isHomeActive && (
                        <Box
                            sx={{
                                width: 4,
                                height: 4,
                                borderRadius: '50%',
                                bgcolor: '#F59E0B',
                                boxShadow: '0 0 6px #F59E0B',
                                position: 'absolute',
                                bottom: -2,
                            }}
                        />
                    )}
                </Box>

                {/* Tab 2: Bikes Fleet */}
                <Box
                    component={Link}
                    href={getServiceHref({ slug: 'bikes' })}
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textDecoration: 'none',
                        py: 0.4,
                        px: 0.25,
                        position: 'relative',
                        color: isBikesActive ? '#F59E0B' : (isDark ? '#94A3B8' : '#64748B'),
                        transition: 'all 0.15s ease',
                        '&:active': { transform: 'scale(0.92)' },
                    }}
                >
                    <TwoWheelerIcon sx={{ fontSize: 22, color: isBikesActive ? '#F59E0B' : 'inherit' }} />
                    <Typography
                        variant="caption"
                        sx={{
                            fontSize: '0.67rem',
                            fontWeight: isBikesActive ? 850 : 600,
                            mt: 0.2,
                            letterSpacing: '-0.01em',
                            color: isBikesActive ? '#F59E0B' : 'inherit',
                        }}
                    >
                        Bikes
                    </Typography>
                    {isBikesActive && (
                        <Box
                            sx={{
                                width: 4,
                                height: 4,
                                borderRadius: '50%',
                                bgcolor: '#F59E0B',
                                boxShadow: '0 0 6px #F59E0B',
                                position: 'absolute',
                                bottom: -2,
                            }}
                        />
                    )}
                </Box>

                {/* Tab 3: Branch Services Bottom Sheet */}
                <Box
                    component="button"
                    type="button"
                    onClick={() => setMobileServicesSheetOpen(true)}
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        bgcolor: 'transparent',
                        border: 0,
                        cursor: 'pointer',
                        py: 0.4,
                        px: 0.25,
                        position: 'relative',
                        color: (isServicesActive || mobileServicesSheetOpen) ? '#F59E0B' : (isDark ? '#94A3B8' : '#64748B'),
                        transition: 'all 0.15s ease',
                        '&:active': { transform: 'scale(0.92)' },
                    }}
                >
                    <ExploreIcon sx={{ fontSize: 22, color: isServicesActive ? '#F59E0B' : 'inherit' }} />
                    <Typography
                        variant="caption"
                        sx={{
                            fontSize: '0.67rem',
                            fontWeight: isServicesActive ? 850 : 600,
                            mt: 0.2,
                            letterSpacing: '-0.01em',
                            color: isServicesActive ? '#F59E0B' : 'inherit',
                        }}
                    >
                        Services
                    </Typography>
                    {isServicesActive && (
                        <Box
                            sx={{
                                width: 4,
                                height: 4,
                                borderRadius: '50%',
                                bgcolor: '#F59E0B',
                                boxShadow: '0 0 6px #F59E0B',
                                position: 'absolute',
                                bottom: -2,
                            }}
                        />
                    )}
                </Box>

                {/* Tab 4: My Trips */}
                <Box
                    component={Link}
                    href={auth?.user ? '/account' : '/login'}
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textDecoration: 'none',
                        py: 0.4,
                        px: 0.25,
                        position: 'relative',
                        color: isTripsActive ? '#F59E0B' : (isDark ? '#94A3B8' : '#64748B'),
                        transition: 'all 0.15s ease',
                        '&:active': { transform: 'scale(0.92)' },
                    }}
                >
                    <ReceiptLongIcon sx={{ fontSize: 22, color: isTripsActive ? '#F59E0B' : 'inherit' }} />
                    <Typography
                        variant="caption"
                        sx={{
                            fontSize: '0.67rem',
                            fontWeight: isTripsActive ? 850 : 600,
                            mt: 0.2,
                            letterSpacing: '-0.01em',
                            color: isTripsActive ? '#F59E0B' : 'inherit',
                        }}
                    >
                        My Trips
                    </Typography>
                    {isTripsActive && (
                        <Box
                            sx={{
                                width: 4,
                                height: 4,
                                borderRadius: '50%',
                                bgcolor: '#F59E0B',
                                boxShadow: '0 0 6px #F59E0B',
                                position: 'absolute',
                                bottom: -2,
                            }}
                        />
                    )}
                </Box>

                {/* Tab 5: WhatsApp Chat */}
                <Box
                    component="a"
                    href={whatsappGeneralUrl}
                    target="_blank"
                    rel="noreferrer"
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textDecoration: 'none',
                        py: 0.4,
                        px: 0.25,
                        position: 'relative',
                        color: '#10B981',
                        transition: 'all 0.15s ease',
                        '&:active': { transform: 'scale(0.92)' },
                    }}
                >
                    <WhatsAppIcon sx={{ fontSize: 22, color: '#10B981' }} />
                    <Typography
                        variant="caption"
                        sx={{
                            fontSize: '0.67rem',
                            fontWeight: 750,
                            mt: 0.2,
                            letterSpacing: '-0.01em',
                            color: isDark ? '#34D399' : '#059669',
                        }}
                    >
                        Chat
                    </Typography>
                </Box>
            </Box>

            {/* Mobile Branch Services Bottom Sheet (Opened by Bottom Nav Services Tab) */}
            <Drawer
                anchor="bottom"
                open={mobileServicesSheetOpen}
                onClose={() => setMobileServicesSheetOpen(false)}
                PaperProps={{
                    sx: {
                        borderTopLeftRadius: 20,
                        borderTopRightRadius: 20,
                        maxHeight: '85vh',
                        bgcolor: isDark ? '#0F172A' : '#FFFFFF',
                        color: isDark ? '#F8FAFC' : '#0F172A',
                        backgroundImage: 'none',
                        overscrollBehavior: 'contain',
                    },
                }}
            >
                <div className="px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] overflow-y-auto">
                    <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mb-3" />
                    <div className="flex items-center justify-between gap-2 mb-3">
                        <div>
                            <p className="m-0 text-sm font-black">Services by Branch</p>
                            <p className={`m-0 text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                Select a coastal hub to view live services
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setMobileServicesSheetOpen(false)}
                            aria-label="Close services sheet"
                            className={`p-1.5 rounded-full border-0 cursor-pointer ${isDark ? 'bg-white/10 text-slate-200' : 'bg-slate-100 text-slate-700'}`}
                        >
                            <CloseIcon sx={{ fontSize: 18 }} />
                        </button>
                    </div>

                    {publicBranches.length > 0 && (
                        <div className={`flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1 rounded-xl mb-3 ${isDark ? 'bg-slate-900 border border-white/10' : 'bg-slate-100 border border-slate-200/80'}`}>
                            {publicBranches.map((b) => {
                                const bCity = getBranchCityName(b);
                                const isSelected = b.slug === selectedMenuBranch?.slug;
                                return (
                                    <button
                                        key={`sheet-${b.id || b.slug}`}
                                        type="button"
                                        onClick={() => handleSelectMenuBranch(b.slug)}
                                        className={`flex-1 shrink-0 px-3 py-1.5 rounded-lg text-xs font-extrabold border-0 cursor-pointer transition ${
                                            isSelected
                                                ? isDark
                                                    ? 'bg-sky-400 text-slate-950 shadow-xs'
                                                    : 'bg-white text-teal-800 shadow-xs'
                                                : isDark
                                                    ? 'bg-transparent text-slate-300'
                                                    : 'bg-transparent text-slate-600'
                                        }`}
                                    >
                                        {bCity}
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-2.5">
                        {selectedMenuBranchServices.map((svc, sIdx) => (
                            <Link
                                key={`sheet-${selectedMenuBranch?.slug}-${svc.slug}-${sIdx}`}
                                href={`/${selectedMenuBranch?.slug || activeBranchSlug}/services/${svc.slug}`}
                                onClick={() => setMobileServicesSheetOpen(false)}
                                className={`rounded-xl border p-3 flex items-center gap-2.5 no-underline active:scale-[0.98] transition ${
                                    isDark
                                        ? 'border-white/10 bg-white/5 text-slate-100'
                                        : 'border-slate-200/90 bg-slate-50/70 text-slate-900'
                                }`}
                            >
                                <span
                                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                        isDark ? 'bg-teal-500/20 text-teal-300' : 'bg-teal-50 text-teal-700'
                                    }`}
                                >
                                    {renderServiceIcon(svc)}
                                </span>
                                <span className="text-xs font-bold line-clamp-1">
                                    {svc.label || svc.title}
                                </span>
                            </Link>
                        ))}
                    </div>

                    <div className="mt-3 rounded-xl bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white p-3.5 border border-white/10">
                        {activePromo ? (
                            <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                    <p className="m-0 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                                        SPECIAL OFFER
                                    </p>
                                    <p className="m-0 text-sm font-black text-white truncate">
                                        {activePromo.discount_label}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (typeof navigator !== 'undefined' && navigator.clipboard) {
                                            navigator.clipboard.writeText(activePromo.code);
                                            setPromoCopied(true);
                                            setTimeout(() => setPromoCopied(false), 1800);
                                        }
                                    }}
                                    className="shrink-0 px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-extrabold border-0 cursor-pointer"
                                >
                                    {promoCopied ? 'Copied! ✓' : `Copy ${activePromo.code}`}
                                </button>
                            </div>
                        ) : (
                            <div className="flex items-center justify-between gap-2">
                                <p className="m-0 text-[11px] font-extrabold text-amber-300">
                                    ₹0 Security Deposit · Instant QR Pass
                                </p>
                                <Link
                                    href={`/${selectedMenuBranch?.slug || activeBranchSlug}/services/bikes`}
                                    onClick={() => setMobileServicesSheetOpen(false)}
                                    className="shrink-0 px-2.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-extrabold no-underline"
                                >
                                    Book in {selectedMenuBranchCity} →
                                </Link>
                            </div>
                        )}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                        <Link
                            href={`/services?branch=${encodeURIComponent(selectedMenuBranch?.slug || activeBranchSlug)}`}
                            onClick={() => setMobileServicesSheetOpen(false)}
                            className={`text-xs font-extrabold no-underline ${isDark ? 'text-sky-400' : 'text-teal-700'}`}
                        >
                            View All Services →
                        </Link>
                        <div className="flex items-center gap-2">
                            {selectedMenuPhone && (
                                <a
                                    href={`tel:${String(selectedMenuPhone).replace(/\s+/g, '')}`}
                                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border no-underline ${
                                        isDark ? 'border-white/15 text-slate-200' : 'border-slate-300 text-slate-800'
                                    }`}
                                >
                                    <PhoneIcon sx={{ fontSize: 14 }} />
                                    <span>Call {selectedMenuBranchCity}</span>
                                </a>
                            )}
                            {selectedMenuWhatsappDigits && (
                                <a
                                    href={`https://wa.me/${selectedMenuWhatsappDigits}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white no-underline"
                                >
                                    <WhatsAppIcon sx={{ fontSize: 14 }} />
                                    <span>WhatsApp</span>
                                </a>
                            )}
                        </div>
                    </div>
                </div>
            </Drawer>
            <BackToTopButton />
            <FloatingWhatsAppWidget />
            <CustomerBottomNav />
            <CookieConsent />
        </Box>
    );
}
