import React, { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import apiClient from '../api/client';
import { useTheme } from '@mui/material/styles';
import { Link, router, usePage } from '@inertiajs/react';
import AppLayout from '../Layouts/AppLayout';
import PageHead from '../Components/SEO/PageHead';
import BranchDynamicSections from '../Components/Home/BranchDynamicSections';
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
}) {
    const { public_branches: publicBranches = [], site_settings: siteSettings = {} } = usePage().props;
    const dynamicPrimaryPhone = siteSettings.primary_phone || publicBranches[0]?.phone || stores[0]?.phone || '+918660989586';
    const dynamicPrimaryEmail = siteSettings.support_email || publicBranches[0]?.email || 'contact@whizwheels.in';
    const dynamicPrimaryWhatsapp = (siteSettings.whatsapp_number || publicBranches[0]?.whatsapp || dynamicPrimaryPhone).replace(/\D/g, '') || '918660989586';
    const dynamicOperatingHours = siteSettings.operating_hours_label || publicBranches[0]?.operating_hours_label || 'Open 24/7';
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
    const dayAfter = getIstDate(2);

    const branchList = (publicBranches.length > 0 ? publicBranches : stores)
        .slice()
        .sort((a, b) => a.id - b.id);
    const branchCities = [...new Set(branchList.map((s) => s.city).filter(Boolean))];
    const branchCitiesLabel = branchCities.length ? branchCities.join(' & ') : 'Coastal Karnataka';
    const primaryBranch = branchList[0] || null;

    const [activeBranchId, setActiveBranchId] = useState(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem('customer_active_branch_id');
            if (saved && branchList.some((b) => String(b.id) === String(saved))) {
                return saved;
            }
        }
        return branchList[0]?.id ? String(branchList[0].id) : '';
    });

    const [searchStore, setSearchStore] = useState(() => activeBranchId);
    const [searchCategory, setSearchCategory] = useState('');
    const [activeBookingTab, setActiveBookingTab] = useState('two_wheelers');
    const [selectedServiceOption, setSelectedServiceOption] = useState('');
    const [guestCount, setGuestCount] = useState('2 Guests');
    const [startDate, setStartDate] = useState(today);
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

    const activeBranch = branchList.find((b) => String(b.id) === String(activeBranchId)) || branchList[0] || null;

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

    useEffect(() => {
        if (visibleQuickBookServices.length > 0 && !visibleQuickBookServices.some((s) => s.id === activeBookingTab)) {
            setActiveBookingTab(visibleQuickBookServices[0].id);
        }
    }, [activeBranchId, visibleQuickBookServices]);

    useEffect(() => {
        if (isPaused) return;
        const timer = setInterval(() => {
            setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
        }, 8000);
        return () => clearInterval(timer);
    }, [isPaused]);

    const handlePrevSlide = () => {
        setCurrentSlide((prev) => (prev === 0 ? HERO_SLIDES.length - 1 : prev - 1));
    };

    const handleNextSlide = () => {
        setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    };

    const currentHeroSlide = HERO_SLIDES[currentSlide % HERO_SLIDES.length];
    const heroServiceType = ({
        boating: 'boating', cabs: 'taxi', scuba: 'scuba',
        homestays: 'homestay', tours: 'tours',
    })[currentHeroSlide.id];
    const heroService = publishedServices.find((item) => item.service_type === heroServiceType);
    const activeSlide = {
        ...currentHeroSlide,
        image: currentHeroSlide.id === 'bikes'
            ? featuredBikeImage
            : heroService?.primary_image_url || heroService?.image_url || null,
        subtitle: currentHeroSlide.id === 'bikes'
            ? (apiBikes.length
                ? `Browse ${apiBikes.length} listed bike(s) from live inventory. Choose dates for exact rates.`
                : 'Check the live bike catalog for current availability and pricing.')
            : heroService?.description || 'Explore published service options and confirm pricing before booking.',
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
        const branchObj = branchList.find((b) => String(b.id) === String(searchStore)) || activeBranch;
        const branchSlug = (branchObj?.slug || branchObj?.city || 'honnavar').toLowerCase();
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
        "name": "GK WhizWheel - Travel, Rentals & Coastal Experiences",
        "alternateName": ["GK WhizWheels", "G.K. WhizWheel", "Whizwheels Honnavar"],
        "sameAs": [siteSettings.google_maps_reviews_url || "https://share.google/GoM4iOgiuUIa7ZfwV"],
        "description": "Travel and rental services across coastal Karnataka, including scooters, motorcycles, cabs, boating, scuba diving, homestays, local guides and tour packages.",
        "image": "https://whizwheels.in/images/logo.png",
        "telephone": "+918660989586",
        "email": dynamicPrimaryEmail,
        "url": "https://whizwheels.in/",
        "priceRange": "Contact for current rates",
        "address": {
            "@type": "PostalAddress",
            "streetAddress": "Palya Main Rd, near Honnavar Railway Station",
            "addressLocality": "Honnavar",
            "addressRegion": "Karnataka",
            "postalCode": "581334",
            "addressCountry": "IN"
        },
        "geo": {
            "@type": "GeoCoordinates",
            "latitude": 14.2802,
            "longitude": 74.4437
        },
        "openingHoursSpecification": [
            {
                "@type": "OpeningHoursSpecification",
                "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
                "opens": "06:00",
                "closes": "23:00"
            }
        ],
        "areaServed": [
            { "@type": "City", "name": "Honnavar" },
            { "@type": "City", "name": "Kumta" },
            { "@type": "City", "name": "Bhatkal" },
            { "@type": "City", "name": "Murudeshwar" },
            { "@type": "City", "name": "Gokarna" }
        ],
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
            answer: `We operate 24/7 across ${branchHelplineText || branchCitiesLabel}. Pick up directly at our Honnavar or Murudeshwar hubs, request railway station or bus stand handovers, and select cross-branch returns while booking.`,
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
            <Box
                component="section"
                sx={{
                    width: '100%',
                    position: 'relative',
                    pt: { xs: 4, sm: 5.5, md: 7 },
                    pb: { xs: 6.5, sm: 8, md: 10 },
                    mb: 0,
                    background: isDark
                        ? 'radial-gradient(125% 115% at 88% 12%, #132238 0%, #09101D 58%, #050912 100%)'
                        : 'linear-gradient(135deg, #FFFDF7 0%, #F8FAFC 52%, #E0F2FE 100%)',
                    borderBottom: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E2E8F0',
                    boxShadow: isDark ? '0 24px 48px -12px rgba(0, 0, 0, 0.5)' : '0 10px 30px -10px rgba(15, 23, 42, 0.05)',
                    overflow: 'hidden',
                }}
            >
                        {/* Ambient Coastal Glows */}
                        <Box
                            sx={{
                                position: 'absolute',
                                top: -140,
                                right: -120,
                                width: 560,
                                height: 560,
                                borderRadius: '50%',
                                background: 'radial-gradient(circle, rgba(245, 158, 11, 0.16) 0%, rgba(245, 158, 11, 0) 70%)',
                                pointerEvents: 'none',
                            }}
                        />
                        <Box
                            sx={{
                                position: 'absolute',
                                bottom: -160,
                                left: -120,
                                width: 520,
                                height: 520,
                                borderRadius: '50%',
                                background: 'radial-gradient(circle, rgba(14, 165, 233, 0.14) 0%, rgba(14, 165, 233, 0) 70%)',
                                pointerEvents: 'none',
                            }}
                        />

                        <Box sx={{ maxWidth: '1440px', mx: 'auto', width: '100%', px: { xs: 2, sm: 3, md: 4 }, position: 'relative', zIndex: 1 }}>
                            <Grid container spacing={{ xs: 3.5, md: 5 }} alignItems="center">
                                {/* Left Hero Column — Brand Promise, Multi-Service Positioning & Action Controls */}
                                <Grid size={{ xs: 12, lg: 6.5 }}>
                                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center" sx={{ mb: 2.25 }}>
                                        <Chip
                                            icon={<AccessTimeIcon sx={{ color: isDark ? '#34D399 !important' : '#059669 !important', fontSize: 15 }} />}
                                            label={`Open 24/7 • ${branchCitiesLabel}`}
                                            size="small"
                                            sx={{
                                                bgcolor: isDark ? 'rgba(16, 185, 129, 0.14)' : '#ECFDF5',
                                                color: isDark ? '#34D399' : '#047857',
                                                fontWeight: 700,
                                                fontSize: { xs: '0.72rem', sm: '0.78rem' },
                                                border: '1px solid rgba(16, 185, 129, 0.3)',
                                                height: 30,
                                            }}
                                        />
                                        <Box
                                            component="a"
                                            href="https://share.google/GoM4iOgiuUIa7ZfwV"
                                            target="_blank"
                                            rel="noreferrer"
                                            sx={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: 0.6,
                                                px: 1.4,
                                                height: 30,
                                                borderRadius: 9999,
                                                bgcolor: isDark ? 'rgba(245, 158, 11, 0.14)' : '#FEF3C7',
                                                border: '1px solid rgba(245, 158, 11, 0.32)',
                                                color: isDark ? '#FBBF24' : '#B45309',
                                                textDecoration: 'none',
                                                fontSize: { xs: '0.72rem', sm: '0.78rem' },
                                                fontWeight: 800,
                                                '&:hover': { filter: 'brightness(0.96)' },
                                            }}
                                        >
                                            <StarIcon sx={{ fontSize: 15, color: '#F59E0B' }} />
                                            {reviewMeta.total > 0 ? `${reviewMeta.average_rating}/5 · ${reviewMeta.total} published bike reviews` : 'Explore customer experiences'}
                                        </Box>
                                    </Stack>

                                    <Typography
                                        variant="h1"
                                        component="h1"
                                        sx={{
                                            color: isDark ? '#FFFFFF' : '#0F172A',
                                            fontSize: { xs: '2.15rem', sm: '2.9rem', md: '3.45rem' },
                                            fontWeight: 950,
                                            lineHeight: 1.12,
                                            letterSpacing: '-0.03em',
                                            mb: 2,
                                        }}
                                    >
                                        Explore Coastal Karnataka{' '}
                                        <Box
                                            component="span"
                                            sx={{
                                                display: 'block',
                                                background: 'linear-gradient(90deg, #F59E0B 0%, #FB923C 32%, #0284C7 72%, #10B981 100%)',
                                                WebkitBackgroundClip: 'text',
                                                WebkitTextFillColor: 'transparent',
                                            }}
                                        >
                                            Rides, Stays &amp; Experiences.
                                        </Box>
                                    </Typography>

                                    <Typography
                                        variant="body1"
                                        sx={{
                                            color: isDark ? '#CBD5E1' : '#334155',
                                            fontSize: { xs: '0.96rem', md: '1.08rem' },
                                            lineHeight: 1.7,
                                            mb: { xs: 2, md: 3 },
                                            maxWidth: 640,
                                        }}
                                    >
                                        One trusted local platform for <strong>two-wheeler rentals</strong>, <strong>private AC cabs</strong>, <strong>Sharavathi backwater boating</strong>, <strong>riverfront homestays</strong>, <strong>Netrani scuba diving</strong>, <strong>trail guides</strong>, and <strong>custom tours</strong> — with transparent pricing and zero hidden fees.
                                    </Typography>

                                    {/* Dedicated Mobile Stories / 7 Verticals App Rail (xs & sm) */}
                                    <Box
                                        sx={{
                                            display: { xs: 'flex', md: 'none' },
                                            alignItems: 'center',
                                            gap: 1.75,
                                            overflowX: 'auto',
                                            WebkitOverflowScrolling: 'touch',
                                            scrollbarWidth: 'none',
                                            '&::-webkit-scrollbar': { display: 'none' },
                                            py: 0.5,
                                            mb: 2.5,
                                            mx: { xs: -1, sm: 0 },
                                            px: { xs: 1, sm: 0 },
                                        }}
                                    >
                                        {MOBILE_STORIES.map((svc) => (
                                            <Box
                                                key={svc.id}
                                                component={Link}
                                                href={svc.href}
                                                sx={{
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    alignItems: 'center',
                                                    textDecoration: 'none',
                                                    flexShrink: 0,
                                                    width: 60,
                                                    transition: 'transform 0.15s ease',
                                                    '&:active': { transform: 'scale(0.92)' },
                                                }}
                                            >
                                                <Box
                                                    sx={{
                                                        width: 52,
                                                        height: 52,
                                                        borderRadius: '50%',
                                                        p: '2px',
                                                        background: svc.ringGradient,
                                                        boxShadow: isDark
                                                            ? '0 4px 14px rgba(0, 0, 0, 0.45)'
                                                            : '0 4px 14px rgba(15, 23, 42, 0.1)',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        mb: 0.5,
                                                    }}
                                                >
                                                    <Box
                                                        sx={{
                                                            width: '100%',
                                                            height: '100%',
                                                            borderRadius: '50%',
                                                            bgcolor: isDark ? '#0F172A' : '#FFFFFF',
                                                            display: 'grid',
                                                            placeItems: 'center',
                                                        }}
                                                    >
                                                        {svc.icon}
                                                    </Box>
                                                </Box>
                                                <Typography
                                                    variant="caption"
                                                    sx={{
                                                        fontSize: '0.68rem',
                                                        fontWeight: 800,
                                                        color: isDark ? '#E2E8F0' : '#1E293B',
                                                        textAlign: 'center',
                                                        lineHeight: 1.1,
                                                    }}
                                                >
                                                    {svc.label}
                                                </Typography>
                                            </Box>
                                        ))}
                                    </Box>

                                    {/* Quick Service Pill Selector — syncs live with the showcase stage */}
                                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.9, mb: 3.25 }}>
                                        {HERO_SLIDES.map((slide, idx) => {
                                            const isSelected = currentSlide % HERO_SLIDES.length === idx;
                                            return (
                                                <Chip
                                                    key={slide.id}
                                                    label={slide.shortLabel}
                                                    size="small"
                                                    clickable
                                                    onClick={() => {
                                                        setCurrentSlide(idx);
                                                        setIsPaused(true);
                                                    }}
                                                    sx={{
                                                        fontWeight: isSelected ? 800 : 600,
                                                        fontSize: '0.76rem',
                                                        height: 30,
                                                        bgcolor: isSelected
                                                            ? (isDark ? 'rgba(245, 158, 11, 0.2)' : '#0F172A')
                                                            : (isDark ? 'rgba(255, 255, 255, 0.05)' : '#FFFFFF'),
                                                        color: isSelected
                                                            ? (isDark ? '#FBBF24' : '#FFFFFF')
                                                            : (isDark ? '#CBD5E1' : '#334155'),
                                                        border: isSelected
                                                            ? `1px solid ${isDark ? '#F59E0B' : '#0F172A'}`
                                                            : (isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #CBD5E1'),
                                                        '&:hover': {
                                                            borderColor: '#F59E0B',
                                                        },
                                                    }}
                                                />
                                            );
                                        })}
                                    </Box>

                                    {/* Hero Primary Action Buttons */}
                                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mb: 3.5 }}>
                                        <Button
                                            variant="contained"
                                            component="a"
                                            href="#service-offerings"
                                            size="large"
                                            endIcon={<ArrowForwardIcon />}
                                            sx={{
                                                bgcolor: '#F59E0B',
                                                color: '#0F172A',
                                                fontWeight: 800,
                                                py: 1.4,
                                                px: 3.2,
                                                borderRadius: 2.5,
                                                fontSize: '0.96rem',
                                                boxShadow: '0 8px 20px -4px rgba(245, 158, 11, 0.42)',
                                                '&:hover': { bgcolor: '#D97706' },
                                            }}
                                        >
                                            Explore All 7 Services
                                        </Button>
                                        <Button
                                            variant="contained"
                                            component={Link}
                                            href="/services/bikes"
                                            size="large"
                                            startIcon={<TwoWheelerIcon />}
                                            sx={{
                                                bgcolor: isDark ? '#1E293B' : '#0F172A',
                                                color: '#FFFFFF',
                                                fontWeight: 700,
                                                py: 1.4,
                                                px: 3,
                                                borderRadius: 2.5,
                                                fontSize: '0.96rem',
                                                border: isDark ? '1px solid rgba(255,255,255,0.14)' : 'none',
                                                '&:hover': { bgcolor: isDark ? '#334155' : '#1E293B' },
                                            }}
                                        >
                                            Rent a Bike
                                        </Button>
                                        <Button
                                            variant="outlined"
                                            onClick={() => handleOpenServiceModal(activeSlide.id === 'bikes' ? 'tours' : activeSlide.id)}
                                            size="large"
                                            startIcon={<ExploreIcon />}
                                            sx={{
                                                borderColor: isDark ? 'rgba(255, 255, 255, 0.22)' : '#CBD5E1',
                                                color: isDark ? '#F8FAFC' : '#0F172A',
                                                fontWeight: 700,
                                                py: 1.4,
                                                px: 2.6,
                                                borderRadius: 2.5,
                                                fontSize: '0.94rem',
                                                '&:hover': { borderColor: '#F59E0B', bgcolor: 'rgba(245, 158, 11, 0.08)' },
                                            }}
                                        >
                                            Quick Enquiry
                                        </Button>
                                    </Stack>

                                    {/* Compact Coastal Key Facts Bar */}
                                    <Grid container spacing={1.5}>
                                        {[
                                            { label: 'Zero Security Deposit', sub: 'Book bikes with ₹100 advance', color: '#10B981' },
                                            { label: '7 Travel Services', sub: 'Bikes, Cabs, Stays, Water & Tours', color: '#F59E0B' },
                                            { label: `${dynamicOperatingHours} Local Desk`, sub: `Call or WhatsApp ${formatBranchPhone(dynamicPrimaryPhone)}`, color: '#38BDF8' },
                                        ].map((item, i) => (
                                            <Grid key={i} size={{ xs: 12, sm: 4 }}>
                                                <Box
                                                    sx={{
                                                        p: 1.5,
                                                        borderRadius: 2.5,
                                                        bgcolor: isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(255, 255, 255, 0.85)',
                                                        border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E2E8F0',
                                                    }}
                                                >
                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.35 }}>
                                                        <CheckCircleIcon sx={{ color: item.color, fontSize: 16 }} />
                                                        <Typography variant="subtitle2" sx={{ color: isDark ? '#FFFFFF' : '#0F172A', fontWeight: 800, fontSize: '0.82rem' }}>
                                                            {item.label}
                                                        </Typography>
                                                    </Box>
                                                    <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#475569', fontSize: '0.73rem', display: 'block' }}>
                                                        {item.sub}
                                                    </Typography>
                                                </Box>
                                            </Grid>
                                        ))}
                                    </Grid>
                                </Grid>

                                {/* Right Hero Column — Interactive Coastal Experience Showcase + Direct Contact Dock */}
                                <Grid size={{ xs: 12, lg: 5.5 }}>
                                    <Paper
                                        elevation={0}
                                        onMouseEnter={() => setIsPaused(true)}
                                        onMouseLeave={() => setIsPaused(false)}
                                        sx={{
                                            p: { xs: 1.5, sm: 2 },
                                            bgcolor: isDark ? 'rgba(15, 23, 42, 0.8)' : '#FFFFFF',
                                            backdropFilter: 'blur(16px)',
                                            border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #E2E8F0',
                                            boxShadow: isDark
                                                ? '0 24px 48px -15px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.08)'
                                                : '0 24px 48px -15px rgba(15, 23, 42, 0.12)',
                                            borderRadius: 4,
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: 1.5,
                                        }}
                                    >
                                        {/* Interactive Photo Stage */}
                                        <Box
                                            sx={{
                                                position: 'relative',
                                                borderRadius: 3,
                                                overflow: 'hidden',
                                                height: { xs: 280, sm: 330, md: 360 },
                                                bgcolor: '#0F172A',
                                            }}
                                        >
                                            {activeSlide.image ? (
                                                <Box component="img" key={activeSlide.image} src={activeSlide.image}
                                                    alt={`${activeSlide.title} — GK WhizWheel`}
                                                    sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform 0.6s ease' }}
                                                />
                                            ) : (
                                                <Box sx={{ height: '100%', display: 'grid', placeItems: 'center' }}>
                                                    {activeSlide.id === 'bikes'
                                                        ? <TwoWheelerIcon sx={{ fontSize: 110, color: '#94A3B8' }} aria-hidden="true" />
                                                        : <ExploreIcon sx={{ fontSize: 110, color: '#94A3B8' }} aria-hidden="true" />}
                                                </Box>
                                            )}
                                            <Box
                                                sx={{
                                                    position: 'absolute',
                                                    inset: 0,
                                                    background: 'linear-gradient(180deg, rgba(6, 11, 22, 0.25) 0%, rgba(6, 11, 22, 0.15) 40%, rgba(6, 11, 22, 0.92) 100%)',
                                                }}
                                            />

                                            {/* Top Bar inside Photo Stage */}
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
                                                        bgcolor: 'rgba(15, 23, 42, 0.78)',
                                                        backdropFilter: 'blur(8px)',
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
                                                            bgcolor: 'rgba(15, 23, 42, 0.7)',
                                                            color: '#FFFFFF',
                                                            backdropFilter: 'blur(8px)',
                                                            border: '1px solid rgba(255,255,255,0.18)',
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
                                                            bgcolor: 'rgba(15, 23, 42, 0.7)',
                                                            color: '#FFFFFF',
                                                            backdropFilter: 'blur(8px)',
                                                            border: '1px solid rgba(255,255,255,0.18)',
                                                            '&:hover': { bgcolor: '#F59E0B', color: '#0F172A' },
                                                        }}
                                                    >
                                                        <ChevronRightIcon fontSize="small" />
                                                    </IconButton>
                                                </Stack>
                                            </Box>

                                            {/* Bottom Caption & Direct Service Link inside Photo Stage */}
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
                                                    <Typography variant="h6" sx={{ color: '#FFFFFF', fontWeight: 900, fontSize: { xs: '1.1rem', sm: '1.25rem' }, lineHeight: 1.2, mb: 0.4 }}>
                                                        {activeSlide.title}
                                                    </Typography>
                                                    <Typography variant="caption" sx={{ color: '#CBD5E1', fontSize: '0.8rem', display: 'block', lineHeight: 1.4 }}>
                                                        {activeSlide.subtitle}
                                                    </Typography>
                                                </Box>
                                                <Button
                                                    component={Link}
                                                    href={activeSlide.href}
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

                                        {/* Compact Contact & Directions Dock */}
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
                                                py: 1.35,
                                                borderRadius: 2.5,
                                            }}
                                        >
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.9, minWidth: 0 }}>
                                                <LocationOnIcon sx={{ color: '#F59E0B', fontSize: 18, flexShrink: 0 }} />
                                                <Box sx={{ minWidth: 0 }}>
                                                    <Typography variant="caption" sx={{ color: isDark ? '#F1F5F9' : '#0F172A', fontWeight: 700, fontSize: '0.77rem', display: 'block' }}>
                                                        {branchList.length > 0
                                                            ? `${branchList.length} Active ${branchList.length === 1 ? 'Branch' : 'Branches'}: ${branchCitiesLabel}`
                                                            : branchCitiesLabel}
                                                    </Typography>
                                                    <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.72rem', display: 'block' }}>
                                                        {dynamicOperatingHours} Helpline: {formatBranchPhone(dynamicPrimaryPhone)}
                                                    </Typography>
                                                </Box>
                                            </Box>
                                            <Stack direction="row" spacing={1} alignItems="center" sx={{ flexShrink: 0 }}>
                                                <Button
                                                    component="a"
                                                    href={`https://wa.me/${dynamicPrimaryWhatsapp}?text=Hi%20GK%20WhizWheels,%20I%20would%20like%20to%20enquire%20about%20your%20coastal%20travel%20services.`}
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
                                                    href={getBranchMapUrl(primaryBranch)}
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
                                                    <DirectionsIcon sx={{ fontSize: 14 }} /> Map ↗
                                                </Box>
                                            </Stack>
                                        </Box>
                                    </Paper>
                                </Grid>
                            </Grid>
                        </Box>
                    </Box>

            {/* =========================================================================
                1.5 ALL-IN-ONE SEARCH & INSTANT BOOKING HUB (Directly Bridging Hero)
            ========================================================================== */}
            {(() => {
                const activeServiceTab = visibleQuickBookServices.find((s) => s.id === activeBookingTab) || visibleQuickBookServices[0] || QUICK_BOOK_SERVICES[0];
                const isBikeTab = activeServiceTab.id === 'two_wheelers';
                const tabItems = publishedServices.filter((item) => item.service_type === activeServiceTab.id);

                const handleUnifiedSubmit = (e) => {
                    e.preventDefault();
                    if (isBikeTab) {
                        handleSearch(e);
                        return;
                    }
                    handleOpenServiceModal(activeServiceTab.id);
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
                            mb: { xs: 5, md: 7.5 },
                            position: 'relative',
                            zIndex: 2,
                        }}
                    >
                        <Paper
                            elevation={0}
                            sx={{
                                borderRadius: 4,
                                overflow: 'hidden',
                                bgcolor: isDark ? 'rgba(15, 23, 42, 0.96)' : '#FFFFFF',
                                backdropFilter: 'blur(16px)',
                                border: isDark ? '1px solid rgba(255, 255, 255, 0.14)' : '1px solid #CBD5E1',
                                boxShadow: isDark
                                    ? '0 24px 48px -12px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.08)'
                                    : '0 22px 48px -14px rgba(15, 23, 42, 0.14)',
                            }}
                        >
                            {/* Top Coastal Accent Bar */}
                            <Box
                                sx={{
                                    height: 4,
                                    width: '100%',
                                    background: 'linear-gradient(90deg, #F59E0B 0%, #FB923C 32%, #0284C7 68%, #10B981 100%)',
                                }}
                            />

                            {/* Row 1: Branch-Aware Services Selector Tabs */}
                            <Box
                                sx={{
                                    px: { xs: 1.5, sm: 2.5, md: 3 },
                                    py: 1.4,
                                    borderBottom: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E2E8F0',
                                    bgcolor: isDark ? 'rgba(7, 13, 25, 0.55)' : '#F8FAFC',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: 1.5,
                                }}
                            >
                                <Box
                                    role="tablist"
                                    aria-label="Choose a service to search or book"
                                    sx={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 0.85,
                                        overflowX: 'auto',
                                        WebkitOverflowScrolling: 'touch',
                                        scrollbarWidth: 'none',
                                        '&::-webkit-scrollbar': { display: 'none' },
                                        flex: 1,
                                    }}
                                >
                                    {visibleQuickBookServices.map((svc) => {
                                        const active = activeServiceTab.id === svc.id;
                                        return (
                                            <Button
                                                key={svc.id}
                                                role="tab"
                                                aria-selected={active}
                                                onClick={() => {
                                                    setActiveBookingTab(svc.id);
                                                    setSelectedServiceOption('');
                                                }}
                                                startIcon={svc.icon}
                                                size="small"
                                                sx={{
                                                    flexShrink: 0,
                                                    whiteSpace: 'nowrap',
                                                    borderRadius: 9999,
                                                    px: 1.6,
                                                    py: 0.75,
                                                    fontSize: '0.8rem',
                                                    fontWeight: active ? 800 : 600,
                                                    textTransform: 'none',
                                                    bgcolor: active
                                                        ? (isDark ? 'rgba(245, 158, 11, 0.18)' : '#0F172A')
                                                        : (isDark ? 'rgba(255, 255, 255, 0.04)' : '#FFFFFF'),
                                                    color: active
                                                        ? (isDark ? '#FBBF24' : '#FFFFFF')
                                                        : (isDark ? '#CBD5E1' : '#334155'),
                                                    border: active
                                                        ? `1px solid ${isDark ? '#F59E0B' : '#0F172A'}`
                                                        : (isDark ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #CBD5E1'),
                                                    '& .MuiButton-startIcon': {
                                                        color: active ? (isDark ? '#FBBF24' : '#F59E0B') : svc.accent,
                                                        mr: 0.75,
                                                    },
                                                    '&:hover': {
                                                        borderColor: '#F59E0B',
                                                        bgcolor: active
                                                            ? (isDark ? 'rgba(245, 158, 11, 0.24)' : '#1E293B')
                                                            : (isDark ? 'rgba(245, 158, 11, 0.08)' : '#FFFBEB'),
                                                    },
                                                }}
                                            >
                                                {svc.label}
                                            </Button>
                                        );
                                    })}
                                </Box>

                                <Chip
                                    icon={<LocationOnIcon sx={{ fontSize: '15px !important', color: '#F59E0B !important' }} />}
                                    label={`${activeBranch?.city || 'Coastal'} Hub Active`}
                                    size="small"
                                    sx={{
                                        display: { xs: 'none', sm: 'inline-flex' },
                                        flexShrink: 0,
                                        fontWeight: 800,
                                        fontSize: '0.75rem',
                                        bgcolor: isDark ? 'rgba(245, 158, 11, 0.14)' : '#FEF3C7',
                                        color: isDark ? '#FBBF24' : '#B45309',
                                        border: '1px solid rgba(245, 158, 11, 0.3)',
                                    }}
                                />
                            </Box>

                            {/* Row 2: Dynamic All-in-One Search & Book Form */}
                            <Box
                                component="form"
                                onSubmit={handleUnifiedSubmit}
                                sx={{ p: { xs: 2, sm: 2.5, md: 3 } }}
                            >
                                <Grid container spacing={1.75} alignItems="center">
                                    {/* Field 1: Branch / Pickup Hub */}
                                    <Grid size={{ xs: 12, sm: 6, lg: 2.75 }}>
                                        <TextField
                                            select
                                            fullWidth
                                            size="small"
                                            label={isBikeTab ? 'Pickup Branch' : 'Location / Hub'}
                                            value={searchStore || activeBranchId}
                                            onChange={(e) => {
                                                setSearchStore(e.target.value);
                                                if (e.target.value) handleBranchSwitch(e.target.value);
                                            }}
                                        >
                                            {branchList.map((store) => (
                                                <MenuItem key={store.id} value={store.id}>
                                                    {store.public_name || store.name}{store.city ? ` · ${store.city}` : ''}
                                                </MenuItem>
                                            ))}
                                        </TextField>
                                    </Grid>

                                    {/* Field 2: Vehicle Category (Bikes) OR Package / Option (Other Services) */}
                                    <Grid size={{ xs: 12, sm: 6, lg: 2.75 }}>
                                        {isBikeTab ? (
                                            <TextField
                                                select
                                                fullWidth
                                                size="small"
                                                label="Scooter / Bike Type"
                                                value={searchCategory}
                                                onChange={(e) => setSearchCategory(e.target.value)}
                                            >
                                                <MenuItem value="">All Scooters &amp; Bikes</MenuItem>
                                                {categories.map((cat) => (
                                                    <MenuItem key={cat.id} value={cat.id}>
                                                        {cat.name}
                                                    </MenuItem>
                                                ))}
                                            </TextField>
                                        ) : (
                                            <TextField
                                                select
                                                fullWidth
                                                size="small"
                                                label={`${activeServiceTab.label} Option`}
                                                value={selectedServiceOption}
                                                onChange={(e) => setSelectedServiceOption(e.target.value)}
                                            >
                                                <MenuItem value="">All {activeServiceTab.label} Options</MenuItem>
                                                {tabItems.map((item) => (
                                                    <MenuItem key={item.id} value={item.id}>
                                                        {item.name}
                                                    </MenuItem>
                                                ))}
                                            </TextField>
                                        )}
                                    </Grid>

                                    {/* Field 3: Start / Trip Date */}
                                    <Grid size={{ xs: 6, lg: 2 }}>
                                        <TextField
                                            type="date"
                                            fullWidth
                                            size="small"
                                            label={isBikeTab ? 'Pickup Date' : (activeServiceTab.id === 'homestay' ? 'Check-In' : 'Preferred Date')}
                                            value={startDate}
                                            onChange={(e) => {
                                                const next = e.target.value;
                                                setStartDate(next);
                                                if (endDate && next > endDate) {
                                                    setEndDate(next);
                                                }
                                            }}
                                            InputLabelProps={{ shrink: true }}
                                            inputProps={{ min: today }}
                                        />
                                    </Grid>

                                    {/* Field 4: Return Date (Bikes/Stays/Tours) OR Group Size (Day Experiences) */}
                                    <Grid size={{ xs: 6, lg: 2 }}>
                                        {activeServiceTab.usesReturnDate ? (
                                            <TextField
                                                type="date"
                                                fullWidth
                                                size="small"
                                                label={activeServiceTab.id === 'homestay' ? 'Check-Out' : 'Return Date'}
                                                value={endDate}
                                                onChange={(e) => setEndDate(e.target.value)}
                                                InputLabelProps={{ shrink: true }}
                                                inputProps={{ min: startDate || today }}
                                            />
                                        ) : (
                                            <TextField
                                                select
                                                fullWidth
                                                size="small"
                                                label="Travelers"
                                                value={guestCount}
                                                onChange={(e) => setGuestCount(e.target.value)}
                                            >
                                                {['1 Guest', '2 Guests', '3–4 Guests', '5–8 Group', '9+ Group'].map((opt) => (
                                                    <MenuItem key={opt} value={opt}>
                                                        {opt}
                                                    </MenuItem>
                                                ))}
                                            </TextField>
                                        )}
                                    </Grid>

                                    {/* Field 5: Submit / Action CTAs */}
                                    <Grid size={{ xs: 12, lg: 2.5 }}>
                                        <Stack direction="row" spacing={1}>
                                            <Button
                                                type="submit"
                                                fullWidth
                                                variant="contained"
                                                startIcon={isBikeTab ? <SearchIcon /> : <CalendarMonthIcon />}
                                                sx={{
                                                    py: 1.05,
                                                    px: 2,
                                                    fontWeight: 800,
                                                    fontSize: '0.88rem',
                                                    borderRadius: 2,
                                                    bgcolor: '#F59E0B',
                                                    color: '#0F172A',
                                                    boxShadow: '0 6px 18px -4px rgba(245, 158, 11, 0.45)',
                                                    whiteSpace: 'nowrap',
                                                    '&:hover': { bgcolor: '#D97706' },
                                                }}
                                            >
                                                {isBikeTab ? 'Search Bikes' : 'Book Now'}
                                            </Button>
                                            {!isBikeTab && (
                                                <Button
                                                    component={Link}
                                                    href={activeServiceTab.href}
                                                    variant="outlined"
                                                    sx={{
                                                        py: 1.05,
                                                        px: 1.6,
                                                        fontWeight: 700,
                                                        fontSize: '0.82rem',
                                                        borderRadius: 2,
                                                        whiteSpace: 'nowrap',
                                                        flexShrink: 0,
                                                        borderColor: isDark ? 'rgba(255,255,255,0.22)' : '#CBD5E1',
                                                        color: isDark ? '#F8FAFC' : '#0F172A',
                                                        '&:hover': { borderColor: '#F59E0B' },
                                                    }}
                                                >
                                                    Explore
                                                </Button>
                                            )}
                                        </Stack>
                                    </Grid>
                                </Grid>
                            </Box>

                            {/* Row 3: Compact Dynamic Highlight & Direct Desk Strip */}
                            <Box
                                sx={{
                                    px: { xs: 2, sm: 3 },
                                    py: 1.15,
                                    bgcolor: isDark ? 'rgba(7, 13, 25, 0.65)' : '#F8FAFC',
                                    borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E2E8F0',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: 1.25,
                                }}
                            >
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.9, minWidth: 0 }}>
                                    <VerifiedUserIcon sx={{ fontSize: 16, color: '#10B981', flexShrink: 0 }} />
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            color: isDark ? '#CBD5E1' : '#334155',
                                            fontWeight: 600,
                                            fontSize: { xs: '0.73rem', sm: '0.78rem' },
                                        }}
                                    >
                                        {activeServiceTab.note}
                                    </Typography>
                                </Box>

                                <Stack direction="row" spacing={1.75} alignItems="center" sx={{ flexShrink: 0 }}>
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            color: isDark ? '#34D399' : '#047857',
                                            fontWeight: 800,
                                            fontSize: '0.74rem',
                                        }}
                                    >
                                        ● {dynamicOperatingHours}
                                    </Typography>
                                    <Box
                                        component="a"
                                        href={`tel:${dynamicPrimaryPhone}`}
                                        sx={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: 0.45,
                                            color: isDark ? '#FBBF24' : '#B45309',
                                            fontSize: '0.76rem',
                                            fontWeight: 700,
                                            textDecoration: 'none',
                                            '&:hover': { textDecoration: 'underline' },
                                        }}
                                    >
                                        <PhoneIcon sx={{ fontSize: 13.5 }} />
                                        {formatBranchPhone(dynamicPrimaryPhone)}
                                    </Box>
                                    <Box
                                        component="a"
                                        href={`https://wa.me/${dynamicPrimaryWhatsapp}?text=Hi%20GK%20WhizWheels,%20I%20would%20like%20help%20booking%20a%20coastal%20service.`}
                                        target="_blank"
                                        rel="noreferrer"
                                        sx={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: 0.45,
                                            color: isDark ? '#34D399' : '#047857',
                                            fontSize: '0.76rem',
                                            fontWeight: 700,
                                            textDecoration: 'none',
                                            '&:hover': { textDecoration: 'underline' },
                                        }}
                                    >
                                        <WhatsAppIcon sx={{ fontSize: 14 }} />
                                        WhatsApp Desk
                                    </Box>
                                </Stack>
                            </Box>
                        </Paper>
                    </Box>
                );
            })()}

            {/* Live Available Fleet Units Preview (Unit-Level Cards with Registration Badges & Rates) */}
            {activeBookingTab === 'two_wheelers' && apiBikes.length > 0 && (
                <Box sx={{ maxWidth: '1440px', width: '100%', mx: 'auto', px: { xs: 2, sm: 3, md: 4 }, mb: 7, mt: -2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2.5, flexWrap: 'wrap', gap: 1 }}>
                        <Box>
                            <Typography variant="h5" component="h3" sx={{ fontWeight: 900, color: isDark ? '#FFFFFF' : '#0F172A', letterSpacing: '-0.02em' }}>
                                Available {activeBranch?.city || 'Coastal'} Fleet Units
                            </Typography>
                            <Typography variant="body2" sx={{ color: isDark ? '#94A3B8' : '#64748B', mt: 0.2 }}>
                                Verified units ready for immediate booking with zero deposit &amp; transparent tariffs.
                            </Typography>
                        </Box>
                        <Button
                            component={Link}
                            href={`/services/bikes?store_id=${searchStore || activeBranchId}&start_date=${startDate}&end_date=${endDate}`}
                            endIcon={<ArrowForwardIcon />}
                            sx={{ fontWeight: 700, color: '#F59E0B', textTransform: 'none' }}
                        >
                            View All {apiBikes.length} Bikes →
                        </Button>
                    </Box>

                    <Grid container spacing={2.5}>
                        {(() => {
                            const branchBikes = apiBikes.filter((b) => !searchStore || String(b.current_store_id) === String(searchStore) || String(b.home_store_id) === String(searchStore));
                            const bikesToShow = branchBikes.length > 0 ? branchBikes : apiBikes;
                            return bikesToShow.slice(0, 4).map((bike) => {
                                const weekday = bike.daily_rate ?? bike.weekday_rate ?? bike.category?.base_daily_rate ?? 500;
                                const weekend = bike.weekend_rate ?? weekday;
                                const img = bike.primary_image_url || bike.images?.[0]?.image_url || '/images/services/bike-placeholder.jpg';
                                const bookHref = `/bikes/${bike.id}?start_date=${startDate}&end_date=${endDate}&pickup_store_id=${searchStore || activeBranchId}`;

                                return (
                                    <Grid size={{ xs: 12, sm: 6, md: 3 }} key={bike.id}>
                                        <Card
                                            sx={{
                                                borderRadius: 3,
                                                overflow: 'hidden',
                                                bgcolor: isDark ? '#111827' : '#FFFFFF',
                                                border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E2E8F0',
                                                transition: 'all 0.2s ease',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                height: '100%',
                                                '&:hover': {
                                                    transform: 'translateY(-4px)',
                                                    borderColor: '#F59E0B',
                                                    boxShadow: '0 12px 24px rgba(0,0,0,0.12)',
                                                },
                                            }}
                                        >
                                            <Box
                                                component={Link}
                                                href={bookHref}
                                                sx={{ position: 'relative', height: 160, bgcolor: isDark ? '#1F2937' : '#E2E8F0', display: 'block', textDecoration: 'none' }}
                                            >
                                                <Box
                                                    component="img"
                                                    src={img}
                                                    alt={`${bike.brand || ''} ${bike.model_name || 'Bike'}`}
                                                    sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                                />
                                                {/* Registration Number badge */}
                                                <Chip
                                                    label={bike.registration_number || 'KA-47-REG'}
                                                    size="small"
                                                    sx={{
                                                        position: 'absolute',
                                                        bottom: 8,
                                                        left: 8,
                                                        bgcolor: 'rgba(15, 23, 42, 0.92)',
                                                        backdropFilter: 'blur(6px)',
                                                        color: '#F8FAFC',
                                                        fontSize: '0.72rem',
                                                        fontFamily: 'monospace',
                                                        fontWeight: 800,
                                                        letterSpacing: '0.04em',
                                                        border: '1px solid rgba(255, 255, 255, 0.2)',
                                                    }}
                                                />
                                                <Chip
                                                    label={bike.fuel_type === 'electric' ? 'EV' : 'Petrol'}
                                                    size="small"
                                                    sx={{
                                                        position: 'absolute',
                                                        top: 8,
                                                        right: 8,
                                                        bgcolor: 'rgba(15, 23, 42, 0.9)',
                                                        color: bike.fuel_type === 'electric' ? '#F59E0B' : '#FFFFFF',
                                                        fontWeight: 800,
                                                        fontSize: '0.68rem',
                                                    }}
                                                />
                                            </Box>
                                            <CardContent sx={{ p: 2, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                                                <Typography variant="caption" sx={{ color: isDark ? '#38BDF8' : '#0284C7', fontWeight: 800, textTransform: 'uppercase', fontSize: '0.7rem' }}>
                                                    {bike.category?.name || 'Two-Wheeler'}
                                                </Typography>
                                                <Typography
                                                    variant="subtitle1"
                                                    component={Link}
                                                    href={bookHref}
                                                    sx={{
                                                        display: 'block',
                                                        textDecoration: 'none',
                                                        fontWeight: 800,
                                                        color: isDark ? '#FFFFFF' : '#0F172A',
                                                        lineHeight: 1.3,
                                                        mb: 1.5,
                                                        '&:hover': { color: '#F59E0B' },
                                                    }}
                                                >
                                                    {bike.brand} {bike.model_name}
                                                </Typography>

                                                <Box sx={{ mt: 'auto', pt: 1.5, borderTop: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #F1F5F9' }}>
                                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 1.25 }}>
                                                        <Box>
                                                            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.4 }}>
                                                                <Typography variant="h5" component="span" sx={{ fontWeight: 900, fontSize: '1.5rem', color: isDark ? '#F8FAFC' : '#0F172A', lineHeight: 1.1 }}>
                                                                    ₹{Number(weekday).toLocaleString('en-IN')}
                                                                </Typography>
                                                                <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B', fontWeight: 600 }}>
                                                                    / day
                                                                </Typography>
                                                            </Box>
                                                            <Typography variant="caption" sx={{ display: 'block', color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.7rem', fontWeight: 600 }}>
                                                                Incl. all taxes
                                                            </Typography>
                                                        </Box>
                                                        {Number(weekend) !== Number(weekday) && (
                                                            <Chip
                                                                size="small"
                                                                label={`Weekend: ₹${Number(weekend).toLocaleString('en-IN')}/day`}
                                                                sx={{
                                                                    height: 22,
                                                                    fontSize: '0.68rem',
                                                                    fontWeight: 700,
                                                                    bgcolor: isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9',
                                                                    color: isDark ? '#CBD5E1' : '#475569',
                                                                }}
                                                            />
                                                        )}
                                                    </Box>
                                                    <Box
                                                        sx={{
                                                            display: 'flex',
                                                            justifyContent: 'center',
                                                            width: '100%',
                                                            px: 1,
                                                            py: 0.6,
                                                            mb: 1.25,
                                                            borderRadius: 1.5,
                                                            bgcolor: isDark ? 'rgba(16, 185, 129, 0.12)' : '#ECFDF5',
                                                            border: 1,
                                                            borderColor: isDark ? 'rgba(16, 185, 129, 0.25)' : '#A7F3D0',
                                                        }}
                                                    >
                                                        <Typography variant="caption" sx={{ fontWeight: 750, color: isDark ? '#34D399' : '#065F46', fontSize: '0.72rem' }}>
                                                            ✓ ₹0 Deposit · Free Cancellation
                                                        </Typography>
                                                    </Box>
                                                </Box>

                                                <Button
                                                    component={Link}
                                                    href={bookHref}
                                                    variant="contained"
                                                    fullWidth
                                                    size="small"
                                                    sx={{
                                                        bgcolor: '#F59E0B',
                                                        color: '#0F172A',
                                                        fontWeight: 800,
                                                        borderRadius: 2,
                                                        py: 0.9,
                                                        '&:hover': { bgcolor: '#D97706' },
                                                    }}
                                                >
                                                    Book This Unit
                                                </Button>
                                            </CardContent>
                                        </Card>
                                    </Grid>
                                );
                            });
                        })()}
                    </Grid>
                </Box>
            )}


            {/* Dynamic Branch-Scoped Sections Below Hero */}
            <BranchDynamicSections
                activeBranch={serverActiveBranch || activeBranch}
                branches={branches}
                branchServices={branchServices}
                featuredBikes={featuredBikes}
                featuredOtherServices={featuredOtherServices}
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
