import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import apiClient from '../api/client';
import { useTheme } from '@mui/material/styles';
import { Link, router, usePage } from '@inertiajs/react';
import AppLayout from '../Layouts/AppLayout';
import PageHead from '../Components/SEO/PageHead';
import BranchDynamicSections from '../Components/Home/BranchDynamicSections';
import UnifiedServiceSearchDesktop from '../Components/Search/UnifiedServiceSearchDesktop';
import blogArticles from '../data/blogArticles.json';
import {
    Box,
    Typography,
    Button,
    Grid,
    Card,
    CardContent,
    Chip,
    Stack,
    Paper,
    Divider,
    TextField,
    MenuItem,
    Accordion,
    AccordionSummary,
    AccordionDetails,
    Avatar,
    IconButton,
} from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import ElectricBoltIcon from '@mui/icons-material/ElectricBolt';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import SpeedIcon from '@mui/icons-material/Speed';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import SearchIcon from '@mui/icons-material/Search';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import SecurityIcon from '@mui/icons-material/Security';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import LocalGasStationIcon from '@mui/icons-material/LocalGasStation';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import StarIcon from '@mui/icons-material/Star';
import FormatQuoteIcon from '@mui/icons-material/FormatQuote';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import PhoneIcon from '@mui/icons-material/Phone';
import EmailIcon from '@mui/icons-material/Email';
import ExploreIcon from '@mui/icons-material/Explore';
import DirectionsBoatIcon from '@mui/icons-material/DirectionsBoat';
import BeachAccessIcon from '@mui/icons-material/BeachAccess';
import LandscapeIcon from '@mui/icons-material/Landscape';
import CastleIcon from '@mui/icons-material/Castle';
import DirectionsIcon from '@mui/icons-material/Directions';
import AutoStoriesIcon from '@mui/icons-material/AutoStories';
import LocalTaxiIcon from '@mui/icons-material/LocalTaxi';
import ScubaDivingIcon from '@mui/icons-material/Pool';
import HomeWorkIcon from '@mui/icons-material/HomeWork';
import LuggageIcon from '@mui/icons-material/Luggage';
import BuildCircleIcon from '@mui/icons-material/BuildCircle';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import CurrencyRupeeIcon from '@mui/icons-material/CurrencyRupee';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import ServiceBookingModal from '../Components/ServiceBookingModal';
import { getIstDate } from '../utils/istDate';
import { withViewTransition } from '../utils/viewTransition';

const HERO_SLIDES = [
    {
        id: 'bikes',
        badge: '01 • Two-Wheelers',
        shortLabel: 'Bikes & Scooters',
        title: 'Bikes & Scooters on Rent',
        subtitle: 'Browse available bikes from live inventory • No online security deposit',
        image: null,
        href: '/services/bikes',
        cta: 'Browse Live Fleet',
        accent: '#F59E0B',
    },
    {
        id: 'boating',
        badge: '02 • Backwaters',
        shortLabel: 'Backwater Boating',
        title: 'Sharavathi Backwater Boating',
        subtitle: 'Mangrove boardwalk safaris, island cruises & sunset Shikara rides',
        image: '/images/services/honnavar-backwater-boating.webp',
        href: '/services/boating',
        cta: 'Explore Boating',
        accent: '#38BDF8',
    },
    {
        id: 'cabs',
        badge: '03 • Coastal Cabs',
        shortLabel: 'Private AC Cabs',
        title: 'Private AC Cabs & Station Taxis',
        subtitle: 'Punctual railway station pickups, Murudeshwar & Gokarna day tours',
        image: '/images/services/taxi.webp',
        href: '/services/cabs',
        cta: 'Book AC Cab',
        accent: '#0EA5E9',
    },
    {
        id: 'scuba',
        badge: '04 • Water Adventures',
        shortLabel: 'Netrani Scuba',
        title: 'Netrani Island Scuba Diving',
        subtitle: 'PADI certified coral reef dives, GoPro footage & boat transfers',
        image: '/images/services/netrani_scuba_dive.webp',
        href: '/services/scuba',
        cta: 'Dive Netrani',
        accent: '#14B8A6',
    },
    {
        id: 'homestays',
        badge: '05 • Coastal Stays',
        shortLabel: 'Homestays',
        title: 'Riverfront Homestays & Villas',
        subtitle: 'Handpicked Sharavathi cottages & beach rooms with Karavali meals',
        image: '/images/services/homestay.webp',
        href: '/services/homestays',
        cta: 'View Homestays',
        accent: '#10B981',
    },
    {
        id: 'tours',
        badge: '06 • Packages & Guides',
        shortLabel: 'Tours & Guides',
        title: 'Custom Tours & Local Guides',
        subtitle: 'Mirjan Fort, Apsarakonda Falls & Gokarna all-in-one itineraries',
        image: '/images/services/tour.webp',
        href: '/services/tours',
        cta: 'Plan Custom Tour',
        accent: '#A78BFA',
    },
];

const QUICK_BOOK_SERVICES = [
    {
        id: 'two_wheelers',
        tabKey: 'bikes',
        label: 'Bikes & Scooters',
        href: '/services/bikes',
        icon: <TwoWheelerIcon sx={{ fontSize: 18 }} />,
        accent: '#F59E0B',
        note: 'Zero Security Deposit • Reserve online with ₹100 advance',
        usesReturnDate: true,
    },
    {
        id: 'taxi',
        tabKey: 'cabs',
        label: 'Cabs & Taxis',
        href: '/services/cabs',
        icon: <LocalTaxiIcon sx={{ fontSize: 18 }} />,
        accent: '#0284C7',
        note: 'AC Station Pickups, Murudeshwar, Gokarna & Outstation Transfers',
        usesReturnDate: false,
    },
    {
        id: 'homestay',
        tabKey: 'homestays',
        label: 'Homestays',
        href: '/services/homestays',
        icon: <HomeWorkIcon sx={{ fontSize: 18 }} />,
        accent: '#059669',
        note: 'Sharavathi Riverfront Cottages & Beachside Coastal Stays in Honnavar',
        usesReturnDate: true,
    },
    {
        id: 'rooms',
        tabKey: 'rooms',
        label: 'Rooms',
        href: '/services/homestays',
        icon: <HomeWorkIcon sx={{ fontSize: 18 }} />,
        accent: '#059669',
        note: 'Temple-View Rooms & Coastal Stays in Murudeshwar',
        usesReturnDate: true,
    },
    {
        id: 'boating',
        tabKey: 'boating',
        label: 'Backwater Boating',
        href: '/services/boating',
        icon: <DirectionsBoatIcon sx={{ fontSize: 18 }} />,
        accent: '#2563EB',
        note: 'Mangrove Backwater Safaris & Sunset Island Cruises in Honnavar',
        usesReturnDate: false,
    },
    {
        id: 'scuba',
        tabKey: 'scuba',
        label: 'Scuba Diving',
        href: '/services/scuba',
        icon: <ScubaDivingIcon sx={{ fontSize: 18 }} />,
        accent: '#0D9488',
        note: 'Netrani Island PADI Guided Dives, Boat Transfer & Underwater Video in Murudeshwar',
        usesReturnDate: false,
    },
    {
        id: 'guide',
        tabKey: 'guide',
        label: 'Local Guides',
        href: '/services/guide',
        icon: <ExploreIcon sx={{ fontSize: 18 }} />,
        accent: '#D97706',
        note: 'Native Guides for Waterfalls, Mirjan Fort & Coastal Trails',
        usesReturnDate: false,
    },
    {
        id: 'tours',
        tabKey: 'tours',
        label: 'Tour Packages',
        href: '/services/tours',
        icon: <LuggageIcon sx={{ fontSize: 18 }} />,
        accent: '#7C3AED',
        note: 'All-in-One Custom Karavali Bundles (Stay + Ride + Activities)',
        usesReturnDate: true,
    },
];

const MOBILE_STORIES = [
    {
        id: 'two_wheelers',
        label: 'Bikes',
        icon: <TwoWheelerIcon sx={{ fontSize: 24, color: '#F59E0B' }} />,
        href: '/services/bikes',
        ringGradient: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
    },
    {
        id: 'taxi',
        label: 'Cabs',
        icon: <LocalTaxiIcon sx={{ fontSize: 24, color: '#0284C7' }} />,
        href: '/services/cabs',
        ringGradient: 'linear-gradient(135deg, #0284C7 0%, #0369A1 100%)',
    },
    {
        id: 'boating',
        label: 'Boats',
        icon: <DirectionsBoatIcon sx={{ fontSize: 24, color: '#2563EB' }} />,
        href: '/services/boating',
        ringGradient: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
    },
    {
        id: 'scuba',
        label: 'Scuba',
        icon: <ScubaDivingIcon sx={{ fontSize: 24, color: '#0D9488' }} />,
        href: '/services/scuba',
        ringGradient: 'linear-gradient(135deg, #0D9488 0%, #0F766E 100%)',
    },
    {
        id: 'homestay',
        label: 'Stays',
        icon: <HomeWorkIcon sx={{ fontSize: 24, color: '#059669' }} />,
        href: '/services/homestays',
        ringGradient: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
    },
    {
        id: 'guide',
        label: 'Guides',
        icon: <ExploreIcon sx={{ fontSize: 24, color: '#D97706' }} />,
        href: '/services/guide',
        ringGradient: 'linear-gradient(135deg, #D97706 0%, #B45309 100%)',
    },
    {
        id: 'tours',
        label: 'Packages',
        icon: <LuggageIcon sx={{ fontSize: 24, color: '#7C3AED' }} />,
        href: '/services/tours',
        ringGradient: 'linear-gradient(135deg, #7C3AED 0%, #6D28D9 100%)',
    },
];

export default function Welcome({
    categories = [],
    stores = [],
    availableItems = [],
    activeBranch: serverActiveBranch = null,
    branches = [],
    branchServices = [],
    featuredBikes = [],
    featuredOtherServices = [],
    pickupPoints = [],
}) {
    const { public_branches: publicBranches = [], site_settings: siteSettings = {} } = usePage().props;
    const activeBranchContact = serverActiveBranch || publicBranches[0] || stores[0] || {};
    const dynamicPrimaryPhone = activeBranchContact?.phone || siteSettings.primary_phone || '';
    const dynamicPrimaryEmail = activeBranchContact?.email || siteSettings.support_email || '';
    const dynamicPrimaryWhatsapp = (activeBranchContact?.whatsapp_number || activeBranchContact?.whatsapp || siteSettings.whatsapp_number || dynamicPrimaryPhone).replace(/\D/g, '');
    const dynamicOperatingHours = activeBranchContact?.operating_hours_label || siteSettings.operating_hours_label || 'Open 24/7';
    const dynamicTagline = siteSettings.tagline || 'Coastal Travel Hub • Rides, Stays & Experiences';

    const { data: bikeCatalogResponse } = useQuery({
        queryKey: ['public-bikes-home'],
        queryFn: () => apiClient.get('/bikes'),
        retry: false,
    });
    const { data: publicServicesResponse } = useQuery({
        queryKey: ['public-services-home'],
        queryFn: () => apiClient.get('/services'),
        retry: false,
    });
    const publishedServices = publicServicesResponse?.data ?? availableItems;
    const featuredTour = publishedServices.find((item) => item.service_type === 'tours') || null;
    const featuredTourImage = featuredTour?.primary_image_url || featuredTour?.image_url || null;
    const enhanceHomeService = (source) => {
        const isBike = source.id === 'bikes';
        const serviceType = ({ bikes: 'two_wheelers', cabs: 'taxi', homestays: 'homestay' })[source.id] || source.id;
        const item = publishedServices.find((record) => record.service_type === serviceType);
        const dailyRates = apiBikes.map((bike) => Number(bike.weekday_rate ?? bike.daily_rate))
            .filter((rate) => Number.isFinite(rate) && rate > 0);
        return {
            ...source,
            image: isBike
                ? featuredBikeImage
                : item?.primary_image_url || item?.image_url || null,
            tagline: isBike
                ? `Browse ${apiBikes.length} listed bikes and check live rental dates and rates.`
                : item?.description || 'View published service details and confirm availability before booking.',
            rate: isBike
                ? (dailyRates.length
                    ? `From ₹${Math.min(...dailyRates).toLocaleString('en-IN')} / day`
                    : 'Check Live Rates')
                : item?.price_base != null && Number(item.price_base) > 0
                    ? `From ₹${Number(item.price_base).toLocaleString('en-IN')}${item.price_unit ? ` / ${item.price_unit}` : ''}`
                    : 'Check Published Rates',
            highlights: isBike
                ? [`${apiBikes.length} listed bikes`, 'Select pickup and return branches', 'Review the server-calculated price']
                : Array.isArray(item?.features) && item.features.length
                    ? item.features.slice(0, 3)
                    : ['View published service details', 'Confirm availability before booking'],
            tag: item?.badge || (isBike ? 'Live Bike Inventory' : 'Service Information'),
        };
    };
    const { data: publicReviewResponse } = useQuery({
        queryKey: ['approved-public-bike-reviews'],
        queryFn: () => apiClient.get('/reviews'),
        retry: false,
    });
    const publicReviews = publicReviewResponse?.data || [];
    const reviewMeta = publicReviewResponse?.meta || { total: 0, average_rating: null };
    const apiBikes = bikeCatalogResponse?.data || [];
    const featuredBike = apiBikes.find((bike) => bike.primary_image_url || bike.images?.[0]?.image_url) || null;
    const featuredBikeImage = featuredBike?.primary_image_url || featuredBike?.images?.[0]?.image_url || null;
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';

    // Quick search form state (IST to match server timezone)
    const today = getIstDate(0);
    const tomorrow = getIstDate(1);
    const dayAfter = getIstDate(2);

    const branchList = (publicBranches.length > 0 ? publicBranches : stores)
        .toSorted((a, b) => a.id - b.id);
    const branchCities = [...new Set(branchList.map((s) => s.city).filter(Boolean))];
    const branchCitiesLabel = branchCities.length ? branchCities.join(' & ') : 'Coastal Karnataka';
    const primaryBranch = branchList[0] || null;

    const [activeBranchId, setActiveBranchId] = useState(() => {
        if (serverActiveBranch?.id) {
            return String(serverActiveBranch.id);
        }
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem('customer_active_branch_id');
            if (saved && branchList.some((b) => String(b.id) === String(saved))) {
                return saved;
            }
        }
        return branchList[0]?.id ? String(branchList[0].id) : '';
    });

    useEffect(() => {
        if (serverActiveBranch?.id && String(serverActiveBranch.id) !== String(activeBranchId)) {
            const nextId = String(serverActiveBranch.id);
            setActiveBranchId(nextId);
            setSearchStore(nextId);
        }
    }, [serverActiveBranch?.id]);

    const [searchStore, setSearchStore] = useState(() => activeBranchId);
    const [pickupPointId, setPickupPointId] = useState('');
    const [returnPointId, setReturnPointId] = useState('');
    const [customPickupLocation, setCustomPickupLocation] = useState('');
    const [customPickupMapsUrl, setCustomPickupMapsUrl] = useState('');
    const [customDropLocation, setCustomDropLocation] = useState('');
    const [customDropMapsUrl, setCustomDropMapsUrl] = useState('');
    const [searchCategory, setSearchCategory] = useState('');
    const [activeBookingTab, setActiveBookingTab] = useState('bikes');
    const [selectedServiceOption, setSelectedServiceOption] = useState('');
    const [guestCount, setGuestCount] = useState('2');
    const [stayType, setStayType] = useState('all');
    const [timeSlot, setTimeSlot] = useState('morning');
    const [cabTripType, setCabTripType] = useState('local');
    const [cabDrop, setCabDrop] = useState('');
    const [pickupTime, setPickupTime] = useState('09:00');
    const [returnTime, setReturnTime] = useState('08:00');
    const [startDate, setStartDate] = useState(tomorrow);
    const [endDate, setEndDate] = useState(dayAfter);
    const [currentSlide, setCurrentSlide] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [serviceModalOpen, setServiceModalOpen] = useState(false);
    const [serviceModalId, setServiceModalId] = useState('boating');
    const [bookingFlowTab, setBookingFlowTab] = useState('bikes');
    const [reviewFilter, setReviewFilter] = useState('all');
    const [selectedHubIndex, setSelectedHubIndex] = useState(0);
    const [faqCategory, setFaqCategory] = useState('all');
    const [expandedFaq, setExpandedFaq] = useState('faq-docs');
    const [activeGuideTab, setActiveGuideTab] = useState('all');

    useEffect(() => {
        const handleBranchSync = (e) => {
            if (e.detail?.branchId) {
                const newId = String(e.detail.branchId);
                setActiveBranchId(newId);
                setSearchStore(newId);
            }
        };
        window.addEventListener('customerBranchChanged', handleBranchSync);
        return () => window.removeEventListener('customerBranchChanged', handleBranchSync);
    }, []);

    const activeBranch = serverActiveBranch || branchList.find((b) => String(b.id) === String(activeBranchId)) || branchList[0] || null;

    const handleBranchSwitch = (branchId) => {
        const idStr = String(branchId);
        setActiveBranchId(idStr);
        setSearchStore(idStr);
        if (typeof window !== 'undefined') {
            localStorage.setItem('customer_active_branch_id', idStr);
            const foundBranch = branchList.find((b) => String(b.id) === idStr);
            window.dispatchEvent(new CustomEvent('customerBranchChanged', {
                detail: { branchId: idStr, branch: foundBranch },
            }));
        }
    };

    const activeBranchServices = activeBranch?.services || ['two_wheelers', 'taxi', 'homestay', 'boating', 'guide'];
    const visibleQuickBookServices = QUICK_BOOK_SERVICES.filter((svc) => activeBranchServices.includes(svc.id));

    const enabledHeroSlugs = (activeBranch?.enabled_services || []).map((s) => s.slug);
    const branchHeroSlides = useMemo(() => {
        const filtered = HERO_SLIDES.filter((slide) => enabledHeroSlugs.includes(slide.id));
        return filtered.length > 0 ? filtered : HERO_SLIDES.slice(0, 1);
    }, [enabledHeroSlugs.join(',')]);
    const enabledServiceCount = activeBranch?.enabled_services?.length || branchHeroSlides.length;
    const activeBranchPhone = activeBranch?.phone || dynamicPrimaryPhone;
    const activeBranchWhatsapp = (activeBranch?.whatsapp_number || activeBranch?.whatsapp || activeBranchPhone || dynamicPrimaryWhatsapp).replace(/\D/g, '');
    const activeBranchHours = activeBranch?.operating_hours_label || dynamicOperatingHours;

    useEffect(() => {
        const enabledSlugs = (serverActiveBranch?.enabled_services || activeBranch?.enabled_services || []).map((s) => s.slug);
        if (enabledSlugs.length > 0 && !enabledSlugs.includes(activeBookingTab)) {
            setActiveBookingTab(enabledSlugs[0]);
        }
    }, [serverActiveBranch?.id, activeBranchId]);

    useEffect(() => {
        if (isPaused) return;
        const timer = setInterval(() => {
            setCurrentSlide((prev) => (prev + 1) % branchHeroSlides.length);
        }, 8000);
        return () => clearInterval(timer);
    }, [isPaused, branchHeroSlides.length]);

    const handlePrevSlide = () => {
        setCurrentSlide((prev) => (prev === 0 ? branchHeroSlides.length - 1 : prev - 1));
    };

    const handleNextSlide = () => {
        setCurrentSlide((prev) => (prev + 1) % branchHeroSlides.length);
    };

    const currentHeroSlide = branchHeroSlides[currentSlide % branchHeroSlides.length] || branchHeroSlides[0];
    const heroServiceType = ({
        boating: 'boating', cabs: 'taxi', scuba: 'scuba',
        homestays: 'homestay', tours: 'tours',
    })[currentHeroSlide.id];
    const heroService = publishedServices.find(
        (item) => item.service_type === heroServiceType && (!activeBranch?.id || Number(item.store_id) === Number(activeBranch.id))
    ) || publishedServices.find((item) => item.service_type === heroServiceType);
    const branchHeroService = (branchServices || []).find((s) => s.slug === currentHeroSlide.id);
    const activeSlide = {
        ...currentHeroSlide,
        image: currentHeroSlide.id === 'bikes'
            ? featuredBikeImage
            : (currentHeroSlide.id === 'scuba'
                ? (currentHeroSlide.image || branchHeroService?.image_url || heroService?.primary_image_url)
                : (branchHeroService?.image_url || heroService?.primary_image_url || heroService?.image_url || currentHeroSlide.image || null)),
        subtitle: currentHeroSlide.id === 'bikes'
            ? (apiBikes.length
                ? `Browse ${apiBikes.length} listed bike(s) from live inventory. Choose dates for exact rates.`
                : 'Check the live bike catalog for current availability and pricing.')
            : branchHeroService?.description || heroService?.description || currentHeroSlide.subtitle || 'Explore published service options and confirm pricing before booking.',
    };
    const getBranchMapUrl = (store) => (
        store?.google_maps_url
        || `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
            [store?.address_line, store?.city, store?.state, store?.pincode].filter(Boolean).join(', ') || branchCitiesLabel,
        )}`
    );
    const getBranchEmbedUrl = (store) => {
        const lat = Number(store?.latitude);
        const lng = Number(store?.longitude);
        const query = (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0)
            ? `${lat},${lng}`
            : [store?.address_line, store?.city, store?.state, store?.pincode].filter(Boolean).join(', ') || branchCitiesLabel;
        return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=15&output=embed`;
    };
    const getBranchPhone = (store) => store?.phone || dynamicPrimaryPhone;
    const formatBranchPhone = (raw) => {
        const digits = String(raw || dynamicPrimaryPhone).replace(/\D/g, '');
        return digits.length === 12 && digits.startsWith('91')
            ? `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`
            : (raw || dynamicPrimaryPhone);
    };

    const handleOpenServiceModal = (id) => {
        setServiceModalId(id);
        setServiceModalOpen(true);
    };

    const handleSearch = (e) => {
        e.preventDefault();
        const branchObj = branchList.find((b) => String(b.id) === String(searchStore)) || activeBranch || branchList[0];
        const branchSlug = (branchObj?.slug || branchObj?.city || '').toLowerCase();
        const params = new URLSearchParams();
        if (searchStore) params.append('store_id', searchStore);
        if (searchCategory) params.append('category_id', searchCategory);
        if (startDate) params.append('start_date', startDate);
        if (endDate) params.append('end_date', endDate);
        router.visit(`/${branchSlug}/services/bikes?${params.toString()}`);
    };


    // Structured JSON-LD for local SEO & search engine rich snippets
    const structuredData = {
        "@context": "https://schema.org",
        "@type": "LocalBusiness",
        "name": `GK WhizWheel - ${activeBranchContact?.name || 'Travel, Rentals & Coastal Experiences'}`,
        "alternateName": ["GK WhizWheels", "G.K. WhizWheel"],
        ...(siteSettings.google_maps_reviews_url ? { "sameAs": [siteSettings.google_maps_reviews_url] } : {}),
        "description": "Travel and rental services across coastal Karnataka, including scooters, motorcycles, cabs, boating, scuba diving, homestays, local guides and tour packages.",
        "image": "https://whizwheels.in/images/logo.png",
        ...(dynamicPrimaryPhone ? { "telephone": dynamicPrimaryPhone } : {}),
        ...(dynamicPrimaryEmail ? { "email": dynamicPrimaryEmail } : {}),
        "url": "https://whizwheels.in/",
        "priceRange": "Contact for current rates",
        "address": {
            "@type": "PostalAddress",
            "streetAddress": activeBranchContact?.address_line || '',
            "addressLocality": activeBranchContact?.city || '',
            "addressRegion": activeBranchContact?.state || 'Karnataka',
            "postalCode": activeBranchContact?.pincode || '',
            "addressCountry": "IN"
        },
        ...(activeBranchContact?.latitude && activeBranchContact?.longitude ? {
            "geo": {
                "@type": "GeoCoordinates",
                "latitude": Number(activeBranchContact.latitude),
                "longitude": Number(activeBranchContact.longitude)
            }
        } : {}),
        "openingHoursSpecification": [
            {
                "@type": "OpeningHoursSpecification",
                "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
                "opens": "06:00",
                "closes": "23:00"
            }
        ],
        "areaServed": (branches.length > 0
            ? branches.map((b) => ({ "@type": "City", "name": b.city || b.name }))
            : [{ "@type": "City", "name": "Honnavar" }, { "@type": "City", "name": "Murudeshwar" }]
        ),
        "hasOfferCatalog": {
            "@type": "OfferCatalog",
            "name": "Honnavar Travel & Mobility Services Catalog",
            "itemListElement": [
                {
                    "@type": "Offer",
                    "itemOffered": {
                        "@type": "Service",
                        "name": "Bike & Scooter Rentals in Honnavar",
                        "description": "Self-drive scooter and motorcycle rentals with live model availability and deposit-free online booking for exploring the Karnataka coast"
                    },
                    "price": "350",
                    "priceCurrency": "INR"
                },
                {
                    "@type": "Offer",
                    "itemOffered": {
                        "@type": "Service",
                        "name": "Honnavar Coastal Cabs & Station Taxi Transfers",
                        "description": "Private sanitized AC cabs for Honnavar Railway Station pickups, Gokarna day trips, and Murudeshwar sightseeing"
                    },
                    "price": "1499",
                    "priceCurrency": "INR"
                },
                {
                    "@type": "Offer",
                    "itemOffered": {
                        "@type": "Service",
                        "name": "Honnavar Homestays & Coastal Rooms",
                        "description": "Riverside and beachfront authentic homestays in Honnavar with authentic Karavali meals and serene backwater views"
                    },
                    "price": "1200",
                    "priceCurrency": "INR"
                },
                {
                    "@type": "Offer",
                    "itemOffered": {
                        "@type": "Service",
                        "name": "Sharavathi Backwater Boating & Mangrove Cruises",
                        "description": "Guided motorboat and Shikara boat cruises through the pristine Sharavathi river estuary and mangrove trails in Honnavar"
                    },
                    "price": "350",
                    "priceCurrency": "INR"
                },
                {
                    "@type": "Offer",
                    "itemOffered": {
                        "@type": "Service",
                        "name": "Netrani Island Scuba Diving & Snorkeling",
                        "description": "PADI certified underwater scuba diving and snorkeling expeditions at Netrani Island with boat transfer and HD footage"
                    },
                    "price": "3499",
                    "priceCurrency": "INR"
                },
                {
                    "@type": "Offer",
                    "itemOffered": {
                        "@type": "Service",
                        "name": "Local Travel Guides & Heritage Trails",
                        "description": "Certified local storytelling guides for Mirjan Fort, Apsarakonda, hidden waterfalls, and coastal heritage walks"
                    },
                    "price": "799",
                    "priceCurrency": "INR"
                },
                {
                    "@type": "Offer",
                    "itemOffered": {
                        "@type": "Service",
                        "name": "Custom Honnavar Vacation Tour Packages",
                        "description": "All-in-one customized Karavali vacation packages combining stays, rides, boating, and scuba with 24/7 coordinator"
                    },
                    "price": "2999",
                    "priceCurrency": "INR"
                }
            ]
        }
    };

    const branchHelplineText = branchList
        .map((s) => `${s.city || s.name} (${formatBranchPhone(getBranchPhone(s))})`)
        .join(' and ');

    const faqItems = [
        {
            id: 'faq-docs',
            category: 'rentals',
            categoryLabel: 'KYC & Docs',
            accent: '#F59E0B',
            icon: VerifiedUserIcon,
            question: 'What documents are required to rent a bike or scooter?',
            answer: 'Bring your original, valid Indian Driving License (two-wheeler) and one government ID proof (Aadhaar Card, Voter ID, or Passport). Digital KYC can be completed online in advance or in 3 minutes at pickup.',
        },
        {
            id: 'faq-deposit',
            category: 'rentals',
            categoryLabel: 'Zero Deposit',
            accent: '#10B981',
            icon: CurrencyRupeeIcon,
            question: 'Is a security deposit required for online bike bookings?',
            answer: 'No refundable security deposit is charged on online bike rental bookings. Confirm your slot with a ₹100 advance or pay online in full, with any remaining rental balance settled at vehicle handover.',
        },
        {
            id: 'faq-payment',
            category: 'rentals',
            categoryLabel: 'PhonePe & UPI',
            accent: '#8B5CF6',
            icon: AccountBalanceWalletIcon,
            question: 'Which payment methods are accepted for bookings?',
            answer: 'We accept PhonePe, Google Pay, Paytm, all UPI apps, Visa, MasterCard, RuPay cards, and Net Banking. You can lock any bike with just ₹100 advance or pay in full online. For travel services (cabs, scuba, boating, stays), pay via PhonePe/UPI or pay on arrival per service policy.',
        },
        {
            id: 'faq-account',
            category: 'services',
            categoryLabel: 'Zero Friction',
            accent: '#10B981',
            icon: VerifiedUserIcon,
            question: 'Do I need to create an account or remember a password to book?',
            answer: 'No password required! Book instantly using Google 1-Tap login or by entering your WhatsApp phone number. Our system auto-provisions your verified account in the background and sends your confirmed voucher with QR code straight to your WhatsApp.',
        },
        {
            id: 'faq-cancel',
            category: 'rentals',
            categoryLabel: 'Cancellation',
            accent: '#0EA5E9',
            icon: AccessTimeIcon,
            question: 'What is your cancellation and rescheduling policy?',
            answer: 'Cancel up to 12 hours before your scheduled pickup for a full refund. Rescheduling dates or shifting pickup timings is free of charge, subject to fleet and slot availability.',
        },
        {
            id: 'faq-roadside',
            category: 'rentals',
            categoryLabel: '24/7 Support',
            accent: '#8B5CF6',
            icon: BuildCircleIcon,
            question: 'What happens if a bike breaks down or gets a flat tire?',
            answer: 'Every vehicle completes a pre-ride mechanical check before handover. In case of a puncture or breakdown along the coastal circuit, our 24/7 mobile roadside team arranges on-site repair or an immediate replacement.',
        },
        {
            id: 'faq-branches',
            category: 'services',
            categoryLabel: '24/7 Branches',
            accent: '#F59E0B',
            icon: LocationOnIcon,
            question: `Where are your ${branchCitiesLabel} branches located, and are you open 24/7?`,
            answer: `We operate 24/7 across ${branchHelplineText || branchCitiesLabel}. Pick up directly at our ${branchCitiesLabel} hubs, request railway station or bus stand handovers, and select cross-branch returns while booking.`,
        },
        {
            id: 'faq-services',
            category: 'services',
            categoryLabel: 'All 7 Services',
            accent: '#0284C7',
            icon: ExploreIcon,
            question: 'Can I book AC cabs, boating, Netrani scuba, homestays, or tours here?',
            answer: 'Yes. Use the Quick Search & Booking Hub above or contact our 24/7 desk to combine two-wheeler rentals, private AC cabs, Sharavathi backwater boating, Netrani Island scuba diving, riverfront homestays, local guides, and custom tours.',
        },
    ];

    const welcomeFaqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqItems.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
                '@type': 'Answer',
                text: item.answer,
            },
        })),
    };

    return (
        <AppLayout>
            <PageHead
                title="GK WhizWheel | Bike Rentals, Cabs, Boating, Stays & Tours"
                description="Explore coastal Karnataka with GK WhizWheel: bike rentals, cabs, backwater boating, scuba diving, homestays, guides and customizable tour packages."
                canonicalUrl="https://whizwheels.in/"
                ogImage="/images/logo.png"
                ogType="website"
                structuredData={[structuredData, welcomeFaqSchema]}
            />

            {/* =========================================================================
                1. MASTER HERO SECTION (COASTAL KARNATAKA TRAVEL & MOBILITY HUB)
            ========================================================================== */}
            {(() => {
                const activeBranchCity = (activeBranch?.city || activeBranch?.name || branchCitiesLabel || 'Coastal Karnataka').replace(/\s*Hub$/i, '');
                const activeBranchSlug = activeBranch?.slug || branchList[0]?.slug || '';
                const enabledServiceNames = (activeBranch?.enabled_services || []).map((s) => s.label).slice(0, 4).join(', ');
                const slideHref = activeSlide.href?.startsWith(`/${activeBranchSlug}/`)
                    ? activeSlide.href
                    : `/${activeBranchSlug}${activeSlide.href || '/services/bikes'}`;

                return (
                    <Box
                        component="section"
                        className={isDark ? '' : 'bg-gradient-to-b from-amber-50/60 via-white to-slate-50/40'}
                        sx={{
                            width: '100%',
                            position: 'relative',
                            pt: { xs: 4, sm: 5.5, md: 7 },
                            pb: { xs: 6.5, sm: 8, md: 9 },
                            mb: 0,
                            ...(isDark ? { background: 'linear-gradient(180deg, #0B1120 0%, #0F172A 100%)' } : {}),
                            borderBottom: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E2E8F0',
                        }}
                    >
                        <Box sx={{ maxWidth: '1440px', mx: 'auto', width: '100%', px: { xs: 2, sm: 3, md: 4 } }}>
                            <Grid container spacing={{ xs: 3.5, md: 5 }} alignItems="center">
                                {/* Left Hero Column — Crisp Positioning, Branch-Scoped Pills & CTAs */}
                                <Grid size={{ xs: 12, lg: 6.5 }}>
                                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center" sx={{ mb: 2.25 }}>
                                        <Chip
                                            icon={<AccessTimeIcon sx={{ color: isDark ? '#34D399 !important' : '#0F766E !important', fontSize: 15 }} />}
                                            label={`${activeBranchHours} · ${activeBranchCity} Hub`}
                                            size="small"
                                            sx={{
                                                bgcolor: isDark ? 'rgba(16, 185, 129, 0.14)' : '#F0FDFA',
                                                color: isDark ? '#34D399' : '#0F766E',
                                                fontWeight: 700,
                                                fontSize: { xs: '0.72rem', sm: '0.78rem' },
                                                border: isDark ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid #CCFBF1',
                                                height: 30,
                                            }}
                                        />
                                        <Box
                                            component="a"
                                            href={siteSettings.google_maps_reviews_url || 'https://share.google/GoM4iOgiuUIa7ZfwV'}
                                            target="_blank"
                                            rel="noreferrer"
                                            sx={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: 0.6,
                                                px: 1.4,
                                                height: 30,
                                                borderRadius: 9999,
                                                bgcolor: isDark ? 'rgba(245, 158, 11, 0.14)' : '#FFFBEB',
                                                border: isDark ? '1px solid rgba(245, 158, 11, 0.32)' : '1px solid #FDE68A',
                                                color: isDark ? '#FBBF24' : '#B45309',
                                                textDecoration: 'none',
                                                fontSize: { xs: '0.72rem', sm: '0.78rem' },
                                                fontWeight: 700,
                                                '&:hover': { filter: 'brightness(0.97)' },
                                            }}
                                        >
                                            <StarIcon sx={{ fontSize: 15, color: '#F59E0B' }} />
                                            {reviewMeta.total > 0 ? `${reviewMeta.average_rating} ★ · ${reviewMeta.total} Verified Reviews` : '5.0 ★ Google Rated'}
                                        </Box>
                                    </Stack>

                                    <Typography
                                        variant="h1"
                                        component="h1"
                                        sx={{
                                            color: isDark ? '#FFFFFF' : '#0F172A',
                                            fontSize: { xs: '2.1rem', sm: '2.85rem', md: '3.4rem' },
                                            fontWeight: 900,
                                            lineHeight: 1.12,
                                            letterSpacing: '-0.03em',
                                            mb: 2,
                                        }}
                                    >
                                        Explore Coastal Karnataka
                                        <Box
                                            component="span"
                                            sx={{
                                                display: 'block',
                                                color: isDark ? '#2DD4BF' : '#0F766E',
                                                fontWeight: 900,
                                            }}
                                        >
                                            Rides, Stays &amp; Experiences.
                                        </Box>
                                    </Typography>

                                    <Typography
                                        variant="body1"
                                        sx={{
                                            color: isDark ? '#CBD5E1' : '#475569',
                                            fontSize: { xs: '0.96rem', md: '1.06rem' },
                                            lineHeight: 1.65,
                                            mb: { xs: 2.25, md: 3 },
                                            maxWidth: 600,
                                        }}
                                    >
                                        Book verified {enabledServiceNames ? enabledServiceNames.toLowerCase() : 'two-wheelers, cabs, and coastal experiences'} in <strong>{activeBranchCity}</strong> with transparent pricing, instant QR pass, and zero hidden fees.
                                    </Typography>

                                    {/* Dynamic Service Pill Selector — strictly scoped to activeBranch.enabled_services */}
                                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.9, mb: 3.25 }}>
                                        {branchHeroSlides.map((slide, idx) => {
                                            const isSelected = currentSlide % branchHeroSlides.length === idx;
                                            return (
                                                <Chip
                                                    key={slide.id}
                                                    label={slide.shortLabel}
                                                    size="small"
                                                    clickable
                                                    onClick={() => {
                                                        setCurrentSlide(idx);
                                                        setIsPaused(true);
                                                        const enabledSlugs = (activeBranch?.enabled_services || []).map((s) => s.slug);
                                                        if (enabledSlugs.includes(slide.id)) {
                                                            setActiveBookingTab(slide.id);
                                                        }
                                                    }}
                                                    sx={{
                                                        fontWeight: isSelected ? 800 : 600,
                                                        fontSize: '0.78rem',
                                                        height: 32,
                                                        bgcolor: isSelected
                                                            ? (isDark ? 'rgba(20, 184, 166, 0.2)' : '#0F172A')
                                                            : (isDark ? 'rgba(255, 255, 255, 0.05)' : '#FFFFFF'),
                                                        color: isSelected
                                                            ? (isDark ? '#2DD4BF' : '#FFFFFF')
                                                            : (isDark ? '#CBD5E1' : '#334155'),
                                                        border: isSelected
                                                            ? `1px solid ${isDark ? '#2DD4BF' : '#0F172A'}`
                                                            : (isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #CBD5E1'),
                                                        '&:hover': {
                                                            borderColor: '#0F766E',
                                                        },
                                                    }}
                                                />
                                            );
                                        })}
                                    </Box>

                                    {/* Clean Primary & Secondary CTAs */}
                                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 3.25 }}>
                                        <Button
                                            variant="contained"
                                            component={Link}
                                            href={`/${activeBranchSlug}/services/bikes`}
                                            size="large"
                                            endIcon={<ArrowForwardIcon />}
                                            sx={{
                                                bgcolor: '#F59E0B',
                                                color: '#0F172A',
                                                fontWeight: 800,
                                                py: 1.35,
                                                px: 3,
                                                borderRadius: 2.5,
                                                fontSize: '0.95rem',
                                                boxShadow: '0 6px 16px -4px rgba(245, 158, 11, 0.35)',
                                                '&:hover': { bgcolor: '#D97706' },
                                            }}
                                        >
                                            Book a Ride in {activeBranchCity}
                                        </Button>
                                        <Button
                                            variant="outlined"
                                            component="a"
                                            href={`https://wa.me/${activeBranchWhatsapp}?text=${encodeURIComponent(`Hi GK WhizWheel ${activeBranchCity}, I would like to enquire about booking.`)}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            size="large"
                                            startIcon={<WhatsAppIcon sx={{ color: isDark ? '#34D399' : '#059669' }} />}
                                            sx={{
                                                borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : '#CBD5E1',
                                                bgcolor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#FFFFFF',
                                                color: isDark ? '#F8FAFC' : '#0F172A',
                                                fontWeight: 700,
                                                py: 1.35,
                                                px: 2.75,
                                                borderRadius: 2.5,
                                                fontSize: '0.94rem',
                                                '&:hover': { borderColor: '#059669', bgcolor: isDark ? 'rgba(16, 185, 129, 0.08)' : '#F0FDF4' },
                                            }}
                                        >
                                            WhatsApp Desk
                                        </Button>
                                    </Stack>

                                    {/* 3 Crisp Trust Badges */}
                                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
                                        {[
                                            { label: '₹0 Security Deposit', color: '#059669' },
                                            { label: 'Instant QR Pass', color: '#0284C7' },
                                            { label: '5.0 ★ Google Rated', color: '#D97706' },
                                        ].map((badge) => (
                                            <Box
                                                key={badge.label}
                                                sx={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: 0.7,
                                                    px: 1.5,
                                                    py: 0.7,
                                                    borderRadius: 2,
                                                    bgcolor: isDark ? 'rgba(255, 255, 255, 0.04)' : '#FFFFFF',
                                                    border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E2E8F0',
                                                }}
                                            >
                                                <CheckCircleIcon sx={{ color: badge.color, fontSize: 16 }} />
                                                <Typography variant="caption" sx={{ color: isDark ? '#E2E8F0' : '#1E293B', fontWeight: 700, fontSize: '0.78rem' }}>
                                                    {badge.label}
                                                </Typography>
                                            </Box>
                                        ))}
                                    </Box>
                                </Grid>

                                {/* Right Hero Column — Clean Rounded Coastal Showcase Card */}
                                <Grid size={{ xs: 12, lg: 5.5 }}>
                                    <Paper
                                        elevation={0}
                                        onMouseEnter={() => setIsPaused(true)}
                                        onMouseLeave={() => setIsPaused(false)}
                                        className="rounded-3xl shadow-lg"
                                        sx={{
                                            p: { xs: 1.5, sm: 2 },
                                            bgcolor: isDark ? 'rgba(15, 23, 42, 0.9)' : '#FFFFFF',
                                            border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid rgba(226, 232, 240, 0.85)',
                                            borderRadius: 4,
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: 1.5,
                                        }}
                                    >
                                        {/* Showcase Image Stage */}
                                        <Box
                                            sx={{
                                                position: 'relative',
                                                borderRadius: 3,
                                                overflow: 'hidden',
                                                height: { xs: 280, sm: 330, md: 355 },
                                                bgcolor: '#0F172A',
                                            }}
                                        >
                                            {activeSlide.image ? (
                                                <Box
                                                    component="img"
                                                    key={activeSlide.image}
                                                    src={activeSlide.image}
                                                    alt={`${activeSlide.title} — GK WhizWheel ${activeBranchCity}`}
                                                    fetchPriority="high"
                                                    decoding="async"
                                                    sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                                />
                                            ) : (
                                                <Box sx={{ height: '100%', display: 'grid', placeItems: 'center', bgcolor: '#0F172A' }}>
                                                    {activeSlide.id === 'bikes'
                                                        ? <TwoWheelerIcon sx={{ fontSize: 100, color: '#94A3B8' }} aria-hidden="true" />
                                                        : <ExploreIcon sx={{ fontSize: 100, color: '#94A3B8' }} aria-hidden="true" />}
                                                </Box>
                                            )}
                                            <Box
                                                sx={{
                                                    position: 'absolute',
                                                    inset: 0,
                                                    background: 'linear-gradient(180deg, rgba(6, 11, 22, 0.2) 0%, rgba(6, 11, 22, 0.12) 42%, rgba(6, 11, 22, 0.9) 100%)',
                                                }}
                                            />

                                            {/* Top Controls */}
                                            <Box
                                                sx={{
                                                    position: 'absolute',
                                                    top: 14,
                                                    left: 14,
                                                    right: 14,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'space-between',
                                                    gap: 1,
                                                }}
                                            >
                                                <Chip
                                                    size="small"
                                                    label={activeSlide.badge}
                                                    sx={{
                                                        bgcolor: 'rgba(15, 23, 42, 0.82)',
                                                        color: '#FFFFFF',
                                                        border: `1px solid ${activeSlide.accent}`,
                                                        fontWeight: 800,
                                                        fontSize: '0.73rem',
                                                    }}
                                                />
                                                <Stack direction="row" spacing={0.75}>
                                                    <IconButton
                                                        size="small"
                                                        aria-label="Previous featured service"
                                                        onClick={handlePrevSlide}
                                                        sx={{
                                                            bgcolor: 'rgba(15, 23, 42, 0.72)',
                                                            color: '#FFFFFF',
                                                            border: '1px solid rgba(255,255,255,0.2)',
                                                            '&:hover': { bgcolor: '#F59E0B', color: '#0F172A' },
                                                        }}
                                                    >
                                                        <ChevronLeftIcon fontSize="small" />
                                                    </IconButton>
                                                    <IconButton
                                                        size="small"
                                                        aria-label="Next featured service"
                                                        onClick={handleNextSlide}
                                                        sx={{
                                                            bgcolor: 'rgba(15, 23, 42, 0.72)',
                                                            color: '#FFFFFF',
                                                            border: '1px solid rgba(255,255,255,0.2)',
                                                            '&:hover': { bgcolor: '#F59E0B', color: '#0F172A' },
                                                        }}
                                                    >
                                                        <ChevronRightIcon fontSize="small" />
                                                    </IconButton>
                                                </Stack>
                                            </Box>

                                            {/* Bottom Caption & Direct Service Link */}
                                            <Box
                                                sx={{
                                                    position: 'absolute',
                                                    bottom: 0,
                                                    left: 0,
                                                    right: 0,
                                                    p: { xs: 2, sm: 2.5 },
                                                    display: 'flex',
                                                    flexDirection: { xs: 'column', sm: 'row' },
                                                    alignItems: { xs: 'flex-start', sm: 'flex-end' },
                                                    justifyContent: 'space-between',
                                                    gap: 1.5,
                                                }}
                                            >
                                                <Box sx={{ minWidth: 0 }}>
                                                    <Typography variant="h6" sx={{ color: '#FFFFFF', fontWeight: 900, fontSize: { xs: '1.1rem', sm: '1.22rem' }, lineHeight: 1.2, mb: 0.4 }}>
                                                        {activeSlide.title}
                                                    </Typography>
                                                    <Typography variant="caption" sx={{ color: '#CBD5E1', fontSize: '0.8rem', display: 'block', lineHeight: 1.4 }}>
                                                        {activeSlide.subtitle}
                                                    </Typography>
                                                </Box>
                                                <Button
                                                    component={Link}
                                                    href={slideHref}
                                                    size="small"
                                                    variant="contained"
                                                    endIcon={<ArrowForwardIcon sx={{ fontSize: 16 }} />}
                                                    sx={{
                                                        bgcolor: '#F59E0B',
                                                        color: '#0F172A',
                                                        fontWeight: 800,
                                                        fontSize: '0.78rem',
                                                        px: 1.8,
                                                        py: 0.75,
                                                        borderRadius: 2,
                                                        whiteSpace: 'nowrap',
                                                        flexShrink: 0,
                                                        '&:hover': { bgcolor: '#FBBF24' },
                                                    }}
                                                >
                                                    {activeSlide.cta}
                                                </Button>
                                            </Box>
                                        </Box>

                                        {/* Clean Bottom Bar: Branch Name, Phone, WhatsApp & Directions */}
                                        <Box
                                            sx={{
                                                display: 'flex',
                                                flexWrap: 'wrap',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                gap: 1.25,
                                                bgcolor: isDark ? 'rgba(15, 23, 42, 0.65)' : '#F8FAFC',
                                                border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E2E8F0',
                                                px: 1.75,
                                                py: 1.25,
                                                borderRadius: 2.5,
                                            }}
                                        >
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.9, minWidth: 0 }}>
                                                <LocationOnIcon sx={{ color: '#F59E0B', fontSize: 18, flexShrink: 0 }} />
                                                <Typography variant="caption" sx={{ color: isDark ? '#F1F5F9' : '#0F172A', fontWeight: 700, fontSize: '0.79rem' }}>
                                                    {activeBranchCity} Hub · {formatBranchPhone(activeBranchPhone)}
                                                </Typography>
                                            </Box>
                                            <Stack direction="row" spacing={1} alignItems="center" sx={{ flexShrink: 0 }}>
                                                <Button
                                                    component="a"
                                                    href={`https://wa.me/${activeBranchWhatsapp}?text=${encodeURIComponent(`Hi GK WhizWheel ${activeBranchCity}, I would like to enquire about your services.`)}`}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    size="small"
                                                    startIcon={<WhatsAppIcon sx={{ fontSize: 15 }} />}
                                                    sx={{
                                                        bgcolor: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5',
                                                        color: isDark ? '#34D399' : '#047857',
                                                        border: '1px solid rgba(16, 185, 129, 0.35)',
                                                        fontWeight: 800,
                                                        fontSize: '0.74rem',
                                                        px: 1.25,
                                                        py: 0.45,
                                                        borderRadius: 1.5,
                                                    }}
                                                >
                                                    WhatsApp
                                                </Button>
                                                <Box
                                                    component="a"
                                                    href={getBranchMapUrl(activeBranch || primaryBranch)}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    sx={{
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: 0.3,
                                                        color: isDark ? '#38BDF8' : '#0284C7',
                                                        fontSize: '0.74rem',
                                                        fontWeight: 700,
                                                        textDecoration: 'none',
                                                        '&:hover': { textDecoration: 'underline' },
                                                    }}
                                                >
                                                    <DirectionsIcon sx={{ fontSize: 14 }} /> Directions ↗
                                                </Box>
                                            </Stack>
                                        </Box>
                                    </Paper>
                                </Grid>
                            </Grid>
                        </Box>
                    </Box>
                );
            })()}

            {/* =========================================================================
                1.5 UNIFIED MULTI-SERVICE SEARCH & BRANCH SELECTOR (Directly Bridging Hero)
            ========================================================================== */}
            {(() => {
                const effectiveBranch = serverActiveBranch || activeBranch;
                const effectiveBranchSlug = effectiveBranch?.slug || branches?.[0]?.slug || '';
                const branchPickupPoints = pickupPoints.filter(
                    (p) => !effectiveBranch?.id || Number(p.store_id) === Number(effectiveBranch.id)
                );
                const currentSlug = ({ two_wheelers: 'bikes', taxi: 'cabs', homestay: 'homestays' }[activeBookingTab] || activeBookingTab || 'bikes');
                const enabledSlugs = (effectiveBranch?.enabled_services || []).map((s) => s.slug);
                const resolvedSlug = enabledSlugs.includes(currentSlug) ? currentSlug : (enabledSlugs[0] || 'bikes');

                const handleBranchSelect = (targetBranch) => {
                    if (!targetBranch) return;
                    const targetSlug = targetBranch.slug || String(targetBranch.city || targetBranch.name || '').toLowerCase();
                    withViewTransition(() => {
                        setSearchStore(targetBranch.id);
                        handleBranchSwitch(targetBranch.id);
                        router.get('/', {
                            branch: targetSlug,
                            start_date: startDate || today,
                            end_date: endDate || today,
                        }, {
                            preserveScroll: true,
                            preserveState: true,
                            only: ['activeBranch', 'branches', 'branchServices', 'featuredBikes', 'featuredOtherServices', 'filters'],
                        });
                    });
                };

                const effectivePickupPointId = branchPickupPoints.some((p) => String(p.id) === String(pickupPointId))
                    ? pickupPointId
                    : (branchPickupPoints[0]?.id || '');
                const effectiveReturnPointId = branchPickupPoints.some((p) => String(p.id) === String(returnPointId))
                    ? returnPointId
                    : (branchPickupPoints[0]?.id || '');

                const handleSearchSubmit = () => {
                    withViewTransition(() => {
                        if (resolvedSlug === 'bikes') {
                            const params = {
                                start_date: startDate || today,
                                end_date: endDate && endDate >= (startDate || today) ? endDate : (startDate || today),
                                pickup_time: pickupTime,
                                return_time: returnTime,
                            };
                            if (effectivePickupPointId) params.pickup_point_id = effectivePickupPointId;
                            if (effectiveReturnPointId) params.return_point_id = effectiveReturnPointId;
                            if (customPickupLocation.trim()) params.custom_pickup_location = customPickupLocation.trim();
                            if (customPickupMapsUrl.trim()) params.custom_pickup_maps_url = customPickupMapsUrl.trim();
                            if (customDropLocation.trim()) params.custom_drop_location = customDropLocation.trim();
                            if (customDropMapsUrl.trim()) params.custom_drop_maps_url = customDropMapsUrl.trim();
                            router.get(`/${effectiveBranchSlug}/services/bikes`, params);
                            return;
                        }
                        if (resolvedSlug === 'cabs') {
                            const params = {
                                trip_type: cabTripType,
                                pickup: `${effectiveBranch?.city || effectiveBranch?.name || 'Hub'} Hub`,
                                start_date: startDate || today,
                                date: startDate || today,
                                pickup_time: pickupTime,
                                time: pickupTime,
                            };
                            if (cabDrop) params.drop = cabDrop;
                            router.get(`/${effectiveBranchSlug}/services/cabs`, params);
                            return;
                        }
                        if (resolvedSlug === 'homestays' || resolvedSlug === 'rooms') {
                            router.get(`/${effectiveBranchSlug}/services/${resolvedSlug}`, {
                                start_date: startDate || today,
                                end_date: endDate && endDate >= (startDate || today) ? endDate : (startDate || today),
                                check_in: startDate || today,
                                check_out: endDate && endDate >= (startDate || today) ? endDate : (startDate || today),
                                guests: guestCount || '2',
                                room_type: stayType || 'all',
                                stay_type: stayType || 'all',
                            });
                            return;
                        }
                        router.get(`/${effectiveBranchSlug}/services/${resolvedSlug}`, {
                            start_date: startDate || today,
                            date: startDate || today,
                            time_slot: timeSlot || 'morning',
                            slot: timeSlot || 'morning',
                            guests: guestCount || '2',
                        });
                    });
                };

                return (
                    <Box
                        id="quick-search"
                        component="section"
                        aria-label="All-in-One Search and Booking Hub"
                        sx={{
                            maxWidth: '1440px',
                            width: '100%',
                            mx: 'auto',
                            px: { xs: 2, sm: 3, md: 4 },
                            mt: { xs: -3.5, md: -5 },
                            mb: { xs: 5, md: 6 },
                            position: 'relative',
                            zIndex: 2,
                        }}
                    >
                        <UnifiedServiceSearchDesktop
                            activeBranch={effectiveBranch}
                            branches={branches.length > 0 ? branches : branchList}
                            activeServiceSlug={resolvedSlug}
                            onSelectService={(slug) => setActiveBookingTab(slug)}
                            onSelectBranch={handleBranchSelect}
                            showServiceTabs={true}
                            showBranchSelector={true}
                            pickupPoints={branchPickupPoints}
                            selectedPickupPointId={branchPickupPoints.some((p) => String(p.id) === String(pickupPointId)) ? pickupPointId : (branchPickupPoints[0]?.id || '')}
                            setSelectedPickupPointId={setPickupPointId}
                            selectedReturnPointId={branchPickupPoints.some((p) => String(p.id) === String(returnPointId)) ? returnPointId : (branchPickupPoints[0]?.id || '')}
                            setSelectedReturnPointId={setReturnPointId}
                            customPickupLocation={customPickupLocation}
                            setCustomPickupLocation={setCustomPickupLocation}
                            customPickupMapsUrl={customPickupMapsUrl}
                            setCustomPickupMapsUrl={setCustomPickupMapsUrl}
                            customDropLocation={customDropLocation}
                            setCustomDropLocation={setCustomDropLocation}
                            customDropMapsUrl={customDropMapsUrl}
                            setCustomDropMapsUrl={setCustomDropMapsUrl}
                            pickupDate={startDate}
                            onPickupDateChange={(next) => {
                                setStartDate(next);
                                if (endDate && next > endDate) setEndDate(next);
                            }}
                            returnDate={endDate}
                            onReturnDateChange={(next) => setEndDate(next)}
                            pickupTime={pickupTime}
                            setPickupTime={setPickupTime}
                            returnTime={returnTime}
                            setReturnTime={setReturnTime}
                            rentalDuration={{ label: startDate && endDate ? `${Math.max(1, Math.ceil((new Date(endDate) - new Date(startDate)) / 86400000) || 1)} Day(s)` : '1 Day' }}
                            totalLocationFee={0}
                            cabTripType={cabTripType}
                            setCabTripType={setCabTripType}
                            cabPickupLocation={`${effectiveBranch?.city || effectiveBranch?.name || 'Hub'} Hub`}
                            cabDropLocation={cabDrop}
                            setCabDropLocation={setCabDrop}
                            cabPickupDate={startDate}
                            setCabPickupDate={setStartDate}
                            cabPickupTime={pickupTime}
                            setCabPickupTime={setPickupTime}
                            serviceDate={startDate}
                            setServiceDate={setStartDate}
                            serviceEndDate={endDate}
                            setServiceEndDate={setEndDate}
                            guests={guestCount}
                            setGuests={setGuestCount}
                            stayType={stayType}
                            setStayType={setStayType}
                            timeSlot={timeSlot}
                            setTimeSlot={setTimeSlot}
                            searchQuery={selectedServiceOption}
                            setSearchQuery={setSelectedServiceOption}
                            onSubmit={handleSearchSubmit}
                        />
                    </Box>
                );
            })()}

            {/* Dynamic Branch-Scoped Sections Below Hero */}
            <BranchDynamicSections
                activeBranch={serverActiveBranch || activeBranch}
                branches={branches.length > 0 ? branches : branchList}
                branchServices={branchServices}
                onSelectBranch={(targetBranch) => {
                    if (!targetBranch) return;
                    const targetSlug = targetBranch.slug || String(targetBranch.city || targetBranch.name || '').toLowerCase();
                    setSearchStore(targetBranch.id);
                    handleBranchSwitch(targetBranch.id);
                    router.get('/', {
                        branch: targetSlug,
                        start_date: startDate || today,
                        end_date: endDate || today,
                    }, {
                        preserveScroll: true,
                        preserveState: true,
                        only: ['activeBranch', 'branches', 'branchServices', 'featuredBikes', 'featuredOtherServices', 'filters'],
                    });
                }}
            />

            {/* Universal Service Booking & Inquiry Modal */}
            <ServiceBookingModal
                key={serviceModalId}
                open={serviceModalOpen}
                onClose={() => setServiceModalOpen(false)}
                initialServiceId={serviceModalId}
                availableItems={publishedServices}
            />
        </AppLayout>
    );
}
