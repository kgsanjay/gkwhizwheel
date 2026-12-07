import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { useQuery } from '@tanstack/react-query';
import {
    Alert,
    Box,
    Breadcrumbs,
    Button,
    Card,
    CardContent,
    Chip,
    CircularProgress,
    Divider,
    Grid,
    MenuItem,
    Paper,
    Stack,
    TextField,
    Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CheckIcon from '@mui/icons-material/Check';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import LocalGasStationIcon from '@mui/icons-material/LocalGasStation';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import SecurityIcon from '@mui/icons-material/Security';
import SettingsIcon from '@mui/icons-material/Settings';
import SportsMotorsportsIcon from '@mui/icons-material/SportsMotorsports';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import PageHead from '../../Components/SEO/PageHead';
import AppLayout from '../../Layouts/MobileAppLayout';
import apiClient from '../../api/client';
import { useColorMode } from '../../theme/ColorModeContext';
import { computeRentalSlot } from '../../utils/rentalSlot';

function getIstDate(offsetDays = 0) {
    const now = new Date();
    const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000 + offsetDays * 86400000);
    return ist.toISOString().slice(0, 10);
}

function formatLabel(val) {
    if (!val) return '';
    return String(val)
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

function FieldLabel({ children, required = false, isDark = false }) {
    return (
        <Typography
            component="label"
            variant="caption"
            sx={{
                display: 'block',
                fontWeight: 750,
                fontSize: '0.75rem',
                color: isDark ? '#CBD5E1' : '#334155',
                mb: 0.6,
                letterSpacing: '0.01em',
            }}
        >
            {children}
            {required && (
                <Box component="span" sx={{ color: '#EF4444', ml: 0.35 }}>
                    *
                </Box>
            )}
        </Typography>
    );
}

/**
 * Anchored bottom-opening point selector for mobile so the option list never
 * pops upward over the sticky header or bike summary card.
 */
function AnchoredPointDropdown({ label, points, value, onChange, feeKey, defaultLabel = 'Main Hub' }) {
    const [open, setOpen] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        if (!open) return undefined;
        const handleOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        const handleEsc = (e) => {
            if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('touchstart', handleOutside);
        document.addEventListener('keydown', handleEsc);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('touchstart', handleOutside);
            document.removeEventListener('keydown', handleEsc);
        };
    }, [open]);

    const selectedPoint = points.find((p) => String(p.id) === String(value)) || null;
    const selectedFee = selectedPoint ? Number(selectedPoint[feeKey] ?? selectedPoint.delivery_fee ?? 0) : 0;

    return (
        <div ref={containerRef} className="relative w-full">
            <span className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                {label}
            </span>
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-between gap-2 text-left text-sm font-semibold text-slate-900 dark:text-white"
            >
                <span className="truncate flex items-center gap-1.5">
                    <LocationOnIcon sx={{ fontSize: 16, color: '#0D9488' }} />
                    {selectedPoint ? selectedPoint.name : defaultLabel}
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                    <span className={`text-xs font-bold ${selectedFee > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                        {selectedFee > 0 ? `+₹${selectedFee}` : 'Free'}
                    </span>
                    <ExpandMoreIcon sx={{ fontSize: 18, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
                </span>
            </button>

            {open && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-50 max-h-60 overflow-y-auto rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl divide-y divide-slate-100 dark:divide-slate-800">
                    <button
                        type="button"
                        onClick={() => {
                            onChange('');
                            setOpen(false);
                        }}
                        className="w-full min-h-[44px] px-3.5 py-2.5 flex items-center justify-between text-sm text-left hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                        <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                            {!value && <CheckIcon sx={{ fontSize: 16, color: '#059669' }} />}
                            {defaultLabel}
                        </span>
                        <span className="text-xs font-bold text-emerald-600">Free</span>
                    </button>
                    {points.map((pt) => {
                        const fee = Number(pt[feeKey] ?? pt.delivery_fee ?? 0);
                        const isSelected = String(pt.id) === String(value);
                        return (
                            <button
                                key={pt.id}
                                type="button"
                                onClick={() => {
                                    onChange(String(pt.id));
                                    setOpen(false);
                                }}
                                className="w-full min-h-[44px] px-3.5 py-2.5 flex items-center justify-between text-sm text-left hover:bg-slate-50 dark:hover:bg-slate-800"
                            >
                                <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5 truncate pr-2">
                                    {isSelected && <CheckIcon sx={{ fontSize: 16, color: '#059669' }} />}
                                    <span className="truncate">{pt.name}</span>
                                </span>
                                <span className={`text-xs font-bold shrink-0 ${fee > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                                    {fee > 0 ? `+₹${fee}` : 'Free'}
                                </span>
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default function ModelShow({ model, stores = [], initialFilters = {}, initialQuote = null }) {
    const { mode } = useColorMode();
    const isDark = mode === 'dark';

    const today = useMemo(() => getIstDate(0), []);
    const tomorrow = useMemo(() => getIstDate(1), []);
    const defaultStoreId = String(initialFilters.pickup_store_id || stores[0]?.id || '');

    const [pickupId, setPickupId] = useState(defaultStoreId);
    const [returnId, setReturnId] = useState(String(initialFilters.return_store_id || defaultStoreId));
    const [pickupPointId, setPickupPointId] = useState(
        initialFilters.pickup_point_id ? String(initialFilters.pickup_point_id) : ''
    );
    const [returnPointId, setReturnPointId] = useState(
        initialFilters.return_point_id ? String(initialFilters.return_point_id) : ''
    );
    const [startDate, setStartDate] = useState(initialFilters.start_date || today);
    const [endDate, setEndDate] = useState(initialFilters.end_date || tomorrow);
    const [pickupTime, setPickupTime] = useState(initialFilters.pickup_time || '09:00');
    const [returnTime, setReturnTime] = useState(initialFilters.return_time || '08:00');

    const pickupStore = useMemo(
        () => stores.find((s) => String(s.id) === pickupId) || null,
        [stores, pickupId]
    );
    const returnStore = useMemo(
        () => stores.find((s) => String(s.id) === returnId) || null,
        [stores, returnId]
    );

    const pickupPoints = useMemo(
        () => (pickupStore?.pickup_points || []).filter((p) => p.supports_pickup !== false),
        [pickupStore]
    );
    const returnPoints = useMemo(
        () => (returnStore?.pickup_points || []).filter((p) => p.supports_return !== false),
        [returnStore]
    );

    const selectedPickupPoint = useMemo(
        () => pickupPoints.find((p) => String(p.id) === pickupPointId) || null,
        [pickupPoints, pickupPointId]
    );
    const selectedReturnPoint = useMemo(
        () => returnPoints.find((p) => String(p.id) === returnPointId) || null,
        [returnPoints, returnPointId]
    );

    const handlePickupStoreChange = (nextStoreId) => {
        setPickupId(nextStoreId);
        if (!returnId) setReturnId(nextStoreId);
        const nextStore = stores.find((s) => String(s.id) === nextStoreId);
        const validIds = new Set((nextStore?.pickup_points || []).map((p) => String(p.id)));
        if (pickupPointId && !validIds.has(pickupPointId)) {
            setPickupPointId('');
        }
    };

    const handleReturnStoreChange = (nextStoreId) => {
        setReturnId(nextStoreId);
        const nextStore = stores.find((s) => String(s.id) === nextStoreId);
        const validIds = new Set((nextStore?.pickup_points || []).map((p) => String(p.id)));
        if (returnPointId && !validIds.has(returnPointId)) {
            setReturnPointId('');
        }
    };

    const handlePreset = (preset) => {
        if (preset === '23h') {
            setStartDate(getIstDate(0));
            setEndDate(getIstDate(1));
            setPickupTime('09:00');
            setReturnTime('08:00');
        } else if (preset === '48h') {
            setStartDate(getIstDate(0));
            setEndDate(getIstDate(2));
            setPickupTime('09:00');
            setReturnTime('08:00');
        } else if (preset === '3d') {
            setStartDate(getIstDate(0));
            setEndDate(getIstDate(3));
            setPickupTime('08:00');
            setReturnTime('19:00');
        }
    };

    const activePreset = useMemo(() => {
        if (startDate === getIstDate(0) && endDate === getIstDate(1) && pickupTime === '09:00' && returnTime === '08:00') return '23h';
        if (startDate === getIstDate(0) && endDate === getIstDate(2) && pickupTime === '09:00' && returnTime === '08:00') return '48h';
        if (startDate === getIstDate(0) && endDate === getIstDate(3) && pickupTime === '08:00' && returnTime === '19:00') return '3d';
        return null;
    }, [startDate, endDate, pickupTime, returnTime]);

    const rentalSlot = useMemo(
        () => computeRentalSlot(startDate, endDate, pickupTime, returnTime),
        [startDate, endDate, pickupTime, returnTime]
    );

    const timeWindowValid = useMemo(() => {
        if (!startDate || !endDate || !pickupTime || !returnTime) return false;
        const startDt = new Date(`${startDate}T${pickupTime}:00`);
        const endDt = new Date(`${endDate}T${returnTime}:00`);
        return !Number.isNaN(startDt.getTime()) && !Number.isNaN(endDt.getTime()) && endDt > startDt;
    }, [startDate, endDate, pickupTime, returnTime]);

    const datesValid = Boolean(pickupId && returnId && startDate && endDate && startDate <= endDate && timeWindowValid);

    const params = {
        pickup_store_id: pickupId,
        return_store_id: returnId,
        start_date: startDate,
        end_date: endDate,
        bike_model_id: model.id,
    };

    const { data, isLoading, isError, error } = useQuery({
        queryKey: ['bike-model-details-availability', params],
        queryFn: () => apiClient.get('/bike-models/availability', { params }),
        enabled: datesValid,
        retry: false,
    });

    const handleStartDateChange = (nextDate) => {
        if (!nextDate) return;
        const clamped = nextDate < today ? today : nextDate;
        setStartDate(clamped);
        if (!endDate || endDate < clamped) {
            setEndDate(clamped);
        }
    };

    const handleEndDateChange = (nextDate) => {
        if (!nextDate) return;
        const minReturn = startDate || today;
        setEndDate(nextDate < minReturn ? minReturn : nextDate);
    };

    const availability = data?.data?.[0] || null;
    const branchPricing = model.branch_prices?.[pickupId] || null;
    const weekdayRate = branchPricing?.weekday_rate ?? model.indicative_daily_rate;
    const weekendRate = branchPricing?.weekend_rate ?? (weekdayRate !== null ? Math.round(weekdayRate * 1.2) : null);

    const daySplit = useMemo(() => {
        if (!startDate || !endDate) return { weekdayDays: 1, weekendDays: 0 };
        const startDt = new Date(`${startDate}T${pickupTime || '09:00'}:00`);
        const endDt = new Date(`${endDate}T${returnTime || '08:00'}:00`);
        const totalDays = rentalSlot.days || 1;
        let weekendDays = 0;
        let weekdayDays = 0;
        for (let i = 0; i < totalDays; i++) {
            const cur = new Date(startDt.getTime() + i * 24 * 60 * 60 * 1000);
            const dayOfWeek = Number.isNaN(cur.getTime()) ? new Date(`${startDate}T12:00:00`).getDay() : cur.getDay();
            if (dayOfWeek === 5 || dayOfWeek === 6 || dayOfWeek === 0) {
                weekendDays += 1;
            } else {
                weekdayDays += 1;
            }
        }
        return { weekdayDays, weekendDays, valid: !Number.isNaN(endDt.getTime()) };
    }, [startDate, endDate, pickupTime, returnTime, rentalSlot.days]);

    const isWeekendApplied = daySplit.weekendDays > 0 && weekendRate !== null;
    const activeDailyRate = isWeekendApplied ? weekendRate : weekdayRate;

    const pickupFee = Number(selectedPickupPoint?.pickup_fee ?? selectedPickupPoint?.delivery_fee ?? 0);
    const returnFee = Number(selectedReturnPoint?.return_fee ?? selectedReturnPoint?.delivery_fee ?? 0);
    const locationSurcharge = pickupFee + returnFee;

    const matchesInitialQuote = Boolean(
        initialQuote &&
        initialQuote.pickup_store_id === pickupId &&
        initialQuote.return_store_id === returnId &&
        initialQuote.pickup_point_id === pickupPointId &&
        initialQuote.return_point_id === returnPointId &&
        initialQuote.start_date === startDate &&
        initialQuote.end_date === endDate &&
        initialQuote.pickup_time === pickupTime &&
        initialQuote.return_time === returnTime
    );

    const estimatedRental = matchesInitialQuote
        ? initialQuote.total_amount
        : weekdayRate !== null
            ? (daySplit.weekdayDays * weekdayRate) + (daySplit.weekendDays * (weekendRate ?? weekdayRate)) + locationSurcharge
            : null;

    const canonical = `https://whizwheels.in${model.canonical_path}`;
    const branchCity = pickupStore?.city || pickupStore?.name || 'Honnavar';
    const branchSlug = pickupStore?.slug || branchCity.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const backToBikesUrl = branchSlug ? `/${branchSlug}/services/bikes` : '/services/bikes';
    const backToBikesLabel = pickupStore?.city ? `Back to ${pickupStore.city} bike rentals` : 'Back to bike rentals';
    const title = `${model.brand} ${model.name} Bike Rental | GK WhizWheel`;
    const description =
        model.description ||
        `Rent a ${model.brand} ${model.name} in ${branchCity} with zero security deposit and ${model.free_helmets ?? 1} complimentary ISI helmet${(model.free_helmets ?? 1) === 1 ? '' : 's'}.`;

    const [quantity, setQuantity] = useState(1);

    const beginBooking = () => {
        if (!datesValid || !availability?.is_available) return;
        const checkoutParams = {
            pickup_store_id: pickupId,
            return_store_id: returnId,
            start_date: startDate,
            end_date: endDate,
            pickup_time: pickupTime,
            return_time: returnTime,
        };
        if (quantity > 1) {
            checkoutParams[`items[${model.id}]`] = quantity;
        } else {
            checkoutParams.bike_model_id = model.id;
        }
        if (pickupPointId) checkoutParams.pickup_point_id = pickupPointId;
        if (returnPointId) checkoutParams.return_point_id = returnPointId;

        router.get('/services/bikes/checkout', checkoutParams);
    };

    const availabilityText = !startDate || !endDate || !pickupId || !returnId
        ? 'Select branches, dates, and times to check live availability.'
        : !timeWindowValid
            ? 'Return date & time must be after pickup date & time.'
            : isLoading
                ? 'Checking live fleet availability…'
                : isError
                    ? 'Availability could not be checked right now.'
                    : availability?.is_available
                        ? `${availability.available_units} unit${availability.available_units === 1 ? '' : 's'} available for your selected slot`
                        : 'No units available for these dates. Try different dates or branch.';

    const surfaceBg = isDark ? 'rgba(15, 23, 42, 0.9)' : '#FFFFFF';
    const subtleBg = isDark ? 'rgba(11, 17, 32, 0.65)' : '#F8FAFC';
    const borderCol = isDark ? 'rgba(255, 255, 255, 0.09)' : '#E2E8F0';
    const accentText = isDark ? '#FBBF24' : '#B45309';
    const priceText = isDark ? '#FBBF24' : '#D97706';
    const liveUnitsBadge = datesValid && !isLoading && availability
        ? availability.available_units
        : (model.available_units_now ?? model.total_units);

    const inputSx = {
        '& .MuiOutlinedInput-root': {
            borderRadius: 2,
            bgcolor: isDark ? 'rgba(15, 23, 42, 0.75)' : '#FFFFFF',
            fontSize: '0.88rem',
            fontWeight: 600,
        },
    };

    return (
        <AppLayout>
            <PageHead
                title={title}
                description={description.slice(0, 160)}
                canonicalUrl={canonical}
                ogType="product"
                ogImage={model.primary_image_url || undefined}
                structuredData={[
                    {
                        '@context': 'https://schema.org',
                        '@type': 'Product',
                        name: `${model.brand} ${model.name}`,
                        description,
                        brand: { '@type': 'Brand', name: model.brand },
                        ...(model.primary_image_url ? { image: model.primary_image_url } : {}),
                        url: canonical,
                        ...(weekdayRate !== null
                            ? {
                                offers: {
                                    '@type': 'Offer',
                                    priceCurrency: 'INR',
                                    price: weekdayRate,
                                    url: canonical,
                                    description: 'Indicative day rate; exact rental and taxes are shown before payment.',
                                },
                            }
                            : {}),
                    },
                    {
                        '@context': 'https://schema.org',
                        '@type': 'BreadcrumbList',
                        itemListElement: [
                            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://whizwheels.in/' },
                            { '@type': 'ListItem', position: 2, name: 'Bike Rentals', item: 'https://whizwheels.in/services/bikes' },
                            { '@type': 'ListItem', position: 3, name: `${model.brand} ${model.name}`, item: canonical },
                        ],
                    },
                ]}
            />

            {/* MOBILE BREADCRUMB BAR (< 768px) */}
            <nav className="md:hidden px-3.5 py-2 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 overflow-x-auto whitespace-nowrap">
                <Link href="/" className="hover:text-slate-800 dark:hover:text-white">Home</Link>
                <span>›</span>
                <Link href={`/${branchSlug || 'honnavar'}`} className="hover:text-slate-800 dark:hover:text-white">{branchCity}</Link>
                <span>›</span>
                <Link href={backToBikesUrl} className="hover:text-slate-800 dark:hover:text-white">Bike Rentals</Link>
                <span>›</span>
                <span className="font-semibold text-slate-900 dark:text-white truncate">{model.brand} {model.name}</span>
            </nav>

            {/* MOBILE APP VIEW (< 768px) */}
            <Box className="md:hidden px-3.5 pt-3 pb-24 space-y-3">
                {/* Compact Bike Header Card */}
                <div className="flex items-center gap-3 p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                    <div className="w-28 h-24 shrink-0 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center overflow-hidden">
                        {model.primary_image_url ? (
                            <img
                                src={model.primary_image_url}
                                alt={`${model.brand} ${model.name}`}
                                className="w-full h-full object-contain"
                            />
                        ) : (
                            <TwoWheelerIcon sx={{ fontSize: 44, color: 'text.disabled' }} />
                        )}
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400 truncate">
                                {model.brand}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${liveUnitsBadge > 0 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' : 'bg-red-100 text-red-700'}`}>
                                {liveUnitsBadge > 0 ? `${liveUnitsBadge} Available` : 'Booked Out'}
                            </span>
                        </div>
                        <h1 className="text-lg font-extrabold text-slate-900 dark:text-white leading-tight truncate">
                            {model.brand} {model.name}
                        </h1>
                        {activeDailyRate !== null && (
                            <div className="mt-1 flex items-baseline gap-1.5">
                                <span className="text-base font-black text-amber-600 dark:text-amber-400">
                                    ₹{Number(activeDailyRate).toLocaleString('en-IN')}
                                </span>
                                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                    / day
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                                    Incl. {Number(model.gst_rate ?? 18)}% GST
                                </span>
                            </div>
                        )}
                        <div className="mt-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 truncate">
                            ₹0 Deposit · {model.free_helmets ?? 1} Free Helmet{(model.free_helmets ?? 1) === 1 ? '' : 's'}
                        </div>
                    </div>
                </div>

                {/* Mobile-Optimized Trip Form */}
                <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                    {/* Quick Slot Pills */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                        {[
                            { id: '23h', label: '1 Day (23h)' },
                            { id: '48h', label: '2 Days' },
                            { id: '3d', label: '3 Days' },
                        ].map((preset) => {
                            const isActive = activePreset === preset.id;
                            return (
                                <button
                                    key={preset.id}
                                    type="button"
                                    onClick={() => handlePreset(preset.id)}
                                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                                        isActive
                                            ? 'bg-amber-500 border-amber-500 text-slate-950'
                                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                                    }`}
                                >
                                    {preset.label}
                                </button>
                            );
                        })}
                    </div>

                    {/* Branch Selectors if multiple hubs */}
                    {stores.length > 1 && (
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                                    Pickup Hub
                                </label>
                                <select
                                    value={pickupId}
                                    onChange={(e) => handlePickupStoreChange(e.target.value)}
                                    className="w-full min-h-[40px] px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                                >
                                    {stores.map((s) => (
                                        <option key={s.id} value={String(s.id)}>{s.city || s.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                                    Return Hub
                                </label>
                                <select
                                    value={returnId}
                                    onChange={(e) => handleReturnStoreChange(e.target.value)}
                                    className="w-full min-h-[40px] px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                                >
                                    {stores.map((s) => (
                                        <option key={s.id} value={String(s.id)}>{s.city || s.name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    )}

                    {/* Anchored Bottom-Opening Pickup & Return Point Dropdowns */}
                    {pickupPoints.length > 0 && (
                        <AnchoredPointDropdown
                            label="Pickup Point"
                            points={pickupPoints}
                            value={pickupPointId}
                            onChange={setPickupPointId}
                            feeKey="pickup_fee"
                            defaultLabel="Main Hub"
                        />
                    )}
                    {returnPoints.length > 0 && (
                        <AnchoredPointDropdown
                            label="Return Point"
                            points={returnPoints}
                            value={returnPointId}
                            onChange={setReturnPointId}
                            feeKey="return_fee"
                            defaultLabel="Main Hub"
                        />
                    )}

                    {/* Start Date & Time */}
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                                Start Date
                            </label>
                            <input
                                type="date"
                                min={today}
                                value={startDate}
                                onChange={(e) => handleStartDateChange(e.target.value)}
                                className="w-full min-h-[42px] px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                                Start Time
                            </label>
                            <input
                                type="time"
                                value={pickupTime}
                                onChange={(e) => setPickupTime(e.target.value)}
                                className="w-full min-h-[42px] px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                            />
                        </div>
                    </div>

                    {/* Return Date & Time */}
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                                Return Date
                            </label>
                            <input
                                type="date"
                                min={startDate || today}
                                value={endDate}
                                onChange={(e) => handleEndDateChange(e.target.value)}
                                className="w-full min-h-[42px] px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                            />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                                Return Time
                            </label>
                            <input
                                type="time"
                                value={returnTime}
                                onChange={(e) => setReturnTime(e.target.value)}
                                className="w-full min-h-[42px] px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                            />
                        </div>
                    </div>

                    {/* Compact Duration & Schedule Confirmation Pill */}
                    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 text-xs">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                            {rentalSlot.days} Day{rentalSlot.days > 1 ? 's' : ''} · {rentalSlot.durationLabel}
                        </span>
                        <span className={`font-bold ${availability?.is_available ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-300'}`}>
                            {isLoading ? 'Checking…' : !timeWindowValid ? 'Invalid time' : availability?.is_available ? 'Ready to book' : 'Unavailable'}
                        </span>
                    </div>

                    {/* Inline Quantity Stepper + Book CTA inside Mobile Trip Form */}
                    <div className="flex items-center gap-2">
                        <div className="h-11 px-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center gap-1.5 shrink-0">
                            <button
                                type="button"
                                aria-label="Decrease bike quantity"
                                disabled={quantity <= 1}
                                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                className="w-7 h-7 rounded-lg font-extrabold text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white disabled:opacity-40 border-0 cursor-pointer"
                            >
                                −
                            </button>
                            <span className="min-w-[20px] text-center text-xs font-extrabold tabular-nums">
                                {quantity}
                            </span>
                            <button
                                type="button"
                                aria-label="Increase bike quantity"
                                disabled={quantity >= Math.max(1, Number(liveUnitsBadge) || 1)}
                                onClick={() => setQuantity((q) => Math.min(Math.max(1, Number(liveUnitsBadge) || 1), q + 1))}
                                className="w-7 h-7 rounded-lg font-extrabold text-sm bg-amber-500 text-slate-950 disabled:opacity-40 border-0 cursor-pointer"
                            >
                                +
                            </button>
                        </div>
                        <button
                            type="button"
                            disabled={!datesValid || isLoading || !availability?.is_available || isError}
                            onClick={beginBooking}
                            className="flex-1 h-11 px-4 rounded-xl font-bold text-sm bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 shadow-sm"
                        >
                            {isLoading ? 'Checking…' : `Book ${quantity > 1 ? `${quantity} Bikes · ` : ''}₹${Number((estimatedRental ?? activeDailyRate ?? 0) * quantity).toLocaleString('en-IN')} →`}
                        </button>
                    </div>
                </div>
            </Box>

            {/* STICKY MOBILE CHECKOUT ACTION BAR (< 768px, positioned above 5-tab AppLayout nav) */}
            <div className="md:hidden fixed bottom-16 left-0 right-0 z-[1190] bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-3 shadow-lg">
                <div>
                    <div className="text-lg font-black text-amber-600 dark:text-amber-400 leading-tight">
                        {estimatedRental !== null ? `₹${Number(estimatedRental).toLocaleString('en-IN')}` : 'Check Fare'}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        Incl. all taxes
                    </div>
                </div>
                <button
                    type="button"
                    disabled={!datesValid || isLoading || !availability?.is_available || isError}
                    onClick={beginBooking}
                    className="h-11 px-5 rounded-xl font-bold text-sm bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 shadow-sm shrink-0"
                >
                    Continue to Checkout →
                </button>
            </div>

            {/* DESKTOP VIEW (>= 768px) */}
            <Box
                component="main"
                className="hidden md:block"
                sx={{
                    maxWidth: 1320,
                    mx: 'auto',
                    px: 4,
                    pt: 3.5,
                    pb: 6,
                }}
            >
                {/* Top Navigation Bar */}
                <Box
                    sx={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1.5,
                        mb: 3,
                    }}
                >
                    <Button
                        component={Link}
                        href={backToBikesUrl}
                        startIcon={<ArrowBackIcon />}
                        size="small"
                        sx={{ fontWeight: 700, textTransform: 'none', borderRadius: 2, color: 'text.primary' }}
                    >
                        {backToBikesLabel}
                    </Button>
                    <Breadcrumbs aria-label="breadcrumb" sx={{ fontSize: '0.82rem' }}>
                        <Link href="/" style={{ color: 'inherit', textDecoration: 'none', opacity: 0.72 }}>
                            Home
                        </Link>
                        <Link href={backToBikesUrl} style={{ color: 'inherit', textDecoration: 'none', opacity: 0.72 }}>
                            {pickupStore?.city ? `${pickupStore.city} Bike Rentals` : 'Bike Rentals'}
                        </Link>
                        <Typography variant="body2" fontWeight={700} color="text.primary">
                            {model.brand} {model.name}
                        </Typography>
                    </Breadcrumbs>
                </Box>

                <Grid container spacing={3.5} alignItems="flex-start">
                    {/* LEFT COLUMN (7 cols): Studio Showcase, Active Tariff & Trust Strip */}
                    <Grid size={{ xs: 12, md: 7 }}>
                        <Card
                            variant="outlined"
                            sx={{
                                borderRadius: 4,
                                overflow: 'hidden',
                                bgcolor: surfaceBg,
                                borderColor: borderCol,
                                boxShadow: isDark
                                    ? '0 18px 40px rgba(0, 0, 0, 0.35)'
                                    : '0 10px 30px rgba(15, 23, 42, 0.06)',
                            }}
                        >
                            {/* Studio Image Stage */}
                            <Box
                                sx={{
                                    position: 'relative',
                                    width: '100%',
                                    aspectRatio: '16 / 10',
                                    maxHeight: 420,
                                    bgcolor: isDark ? '#1E293B' : '#F1F5F9',
                                    overflow: 'hidden',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                <Chip
                                    label={
                                        liveUnitsBadge > 0
                                            ? `${liveUnitsBadge} of ${model.total_units} Available`
                                            : 'Currently Booked Out'
                                    }
                                    size="small"
                                    sx={{
                                        position: 'absolute',
                                        top: 16,
                                        right: 16,
                                        zIndex: 2,
                                        fontWeight: 800,
                                        bgcolor: liveUnitsBadge > 0 ? '#059669' : '#DC2626',
                                        color: '#FFFFFF',
                                        boxShadow: '0 2px 8px rgba(0,0,0,0.18)',
                                    }}
                                />

                                {model.primary_image_url ? (
                                    <Box
                                        component="img"
                                        alt={`${model.brand} ${model.name} rental bike`}
                                        src={model.primary_image_url}
                                        sx={{
                                            width: '100%',
                                            height: '100%',
                                            objectFit: 'cover',
                                            objectPosition: 'center',
                                            display: 'block',
                                        }}
                                    />
                                ) : (
                                    <TwoWheelerIcon
                                        aria-label="Bike model"
                                        sx={{ fontSize: 108, color: 'text.disabled' }}
                                    />
                                )}
                            </Box>

                            <CardContent sx={{ p: 3.5 }}>
                                <Box
                                    sx={{
                                        display: 'flex',
                                        flexWrap: 'wrap',
                                        alignItems: 'flex-start',
                                        justifyContent: 'space-between',
                                        gap: 2,
                                        mb: 2,
                                    }}
                                >
                                    <Box>
                                        <Typography
                                            variant="overline"
                                            sx={{
                                                color: accentText,
                                                fontWeight: 850,
                                                letterSpacing: '0.09em',
                                                display: 'block',
                                                lineHeight: 1.4,
                                            }}
                                        >
                                            {model.brand} · {model.category_name || 'Two-Wheeler'}
                                        </Typography>
                                        <Typography
                                            component="h1"
                                            variant="h3"
                                            sx={{
                                                fontWeight: 900,
                                                fontSize: '2.1rem',
                                                lineHeight: 1.15,
                                                mt: 0.25,
                                            }}
                                        >
                                            {model.brand} {model.name}
                                        </Typography>
                                    </Box>

                                    {activeDailyRate !== null && (
                                        <Box
                                            sx={{
                                                textAlign: 'right',
                                                px: 2,
                                                py: 1,
                                                borderRadius: 2.5,
                                                bgcolor: isDark ? 'rgba(245, 158, 11, 0.12)' : '#FFFBEB',
                                                border: 1,
                                                borderColor: isDark ? 'rgba(245, 158, 11, 0.28)' : '#FDE68A',
                                            }}
                                        >
                                            <Typography variant="h5" fontWeight={900} sx={{ color: priceText, lineHeight: 1.1 }}>
                                                ₹{Number(activeDailyRate).toLocaleString('en-IN')}
                                                <Typography
                                                    component="span"
                                                    variant="caption"
                                                    sx={{ ml: 0.5, fontWeight: 700, color: 'text.secondary' }}
                                                >
                                                    / day
                                                </Typography>
                                            </Typography>
                                            <Typography
                                                variant="caption"
                                                sx={{ display: 'block', mt: 0.25, fontWeight: 700, color: isWeekendApplied ? accentText : 'text.secondary' }}
                                            >
                                                {isWeekendApplied ? 'Weekend Tariff' : 'Weekday Tariff'} · Incl. all taxes
                                            </Typography>
                                        </Box>
                                    )}
                                </Box>

                                {/* Compact Spec Pills */}
                                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                                    <Chip
                                        icon={<LocalGasStationIcon sx={{ fontSize: 16 }} />}
                                        label={formatLabel(model.fuel_type)}
                                        size="small"
                                        variant="outlined"
                                        sx={{ fontWeight: 700 }}
                                    />
                                    <Chip
                                        icon={<SettingsIcon sx={{ fontSize: 16 }} />}
                                        label={formatLabel(model.transmission)}
                                        size="small"
                                        variant="outlined"
                                        sx={{ fontWeight: 700 }}
                                    />
                                </Box>

                                <Typography color="text.secondary" sx={{ lineHeight: 1.65, mb: 2.5, fontSize: '0.95rem' }}>
                                    {description}
                                </Typography>

                                <Divider sx={{ my: 2, borderColor: borderCol }} />

                                {/* Single Compact Horizontal 3-Item Trust Strip */}
                                <Box
                                    sx={{
                                        display: 'flex',
                                        flexWrap: 'wrap',
                                        alignItems: 'center',
                                        gap: 3,
                                        px: 2,
                                        py: 1.25,
                                        borderRadius: 2.5,
                                        bgcolor: subtleBg,
                                        border: 1,
                                        borderColor: borderCol,
                                    }}
                                >
                                    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
                                        <SecurityIcon sx={{ fontSize: 17, color: '#059669' }} />
                                        <Typography variant="caption" fontWeight={800}>₹0 Security Deposit</Typography>
                                    </Box>
                                    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
                                        <SportsMotorsportsIcon sx={{ fontSize: 17, color: '#059669' }} />
                                        <Typography variant="caption" fontWeight={800}>{model.free_helmets ?? 1} Free Helmet{(model.free_helmets ?? 1) === 1 ? '' : 's'}</Typography>
                                    </Box>
                                    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
                                        <VerifiedUserIcon sx={{ fontSize: 17, color: '#059669' }} />
                                        <Typography variant="caption" fontWeight={800}>Active RC &amp; Insurance</Typography>
                                    </Box>
                                </Box>
                            </CardContent>
                        </Card>
                    </Grid>

                    {/* RIGHT COLUMN (5 cols): Streamlined Configure Your Trip Card */}
                    <Grid size={{ xs: 12, md: 5 }}>
                        <Card
                            id="availability-booking-card"
                            variant="outlined"
                            sx={{
                                borderRadius: 4,
                                position: 'sticky',
                                top: 92,
                                bgcolor: surfaceBg,
                                borderColor: borderCol,
                                boxShadow: isDark
                                    ? '0 20px 45px rgba(0, 0, 0, 0.42)'
                                    : '0 14px 36px rgba(15, 23, 42, 0.08)',
                            }}
                        >
                            <CardContent sx={{ p: 3 }}>
                                <Typography variant="h5" fontWeight={900} sx={{ mb: 2 }}>
                                    Configure Your Trip
                                </Typography>

                                <Stack spacing={2}>
                                    {/* Quick Slot Pills */}
                                    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75 }}>
                                        {[
                                            { id: '23h', label: '1 Day (23h)' },
                                            { id: '48h', label: '2 Days' },
                                            { id: '3d', label: '3 Days' },
                                        ].map((preset) => {
                                            const isActive = activePreset === preset.id;
                                            return (
                                                <Chip
                                                    key={preset.id}
                                                    label={preset.label}
                                                    size="small"
                                                    clickable
                                                    onClick={() => handlePreset(preset.id)}
                                                    sx={{
                                                        fontWeight: 750,
                                                        fontSize: '0.75rem',
                                                        bgcolor: isActive
                                                            ? (isDark ? 'rgba(245, 158, 11, 0.2)' : '#FEF3C7')
                                                            : 'transparent',
                                                        color: isActive ? accentText : 'text.primary',
                                                        border: 1,
                                                        borderColor: isActive ? '#F59E0B' : borderCol,
                                                    }}
                                                />
                                            );
                                        })}
                                    </Box>

                                    {/* Pickup & Return Hubs */}
                                    <Grid container spacing={1.5}>
                                        <Grid size={{ xs: 6 }}>
                                            <FieldLabel required isDark={isDark}>Pickup Hub</FieldLabel>
                                            <TextField
                                                select
                                                fullWidth
                                                size="small"
                                                hiddenLabel
                                                value={pickupId}
                                                onChange={(e) => handlePickupStoreChange(e.target.value)}
                                                sx={inputSx}
                                            >
                                                {stores.map((s) => (
                                                    <MenuItem key={s.id} value={String(s.id)}>
                                                        {s.city || s.name}
                                                    </MenuItem>
                                                ))}
                                            </TextField>
                                        </Grid>
                                        <Grid size={{ xs: 6 }}>
                                            <FieldLabel required isDark={isDark}>Return Hub</FieldLabel>
                                            <TextField
                                                select
                                                fullWidth
                                                size="small"
                                                hiddenLabel
                                                value={returnId}
                                                onChange={(e) => handleReturnStoreChange(e.target.value)}
                                                sx={inputSx}
                                            >
                                                {stores.map((s) => (
                                                    <MenuItem key={s.id} value={String(s.id)}>
                                                        {s.city || s.name}
                                                    </MenuItem>
                                                ))}
                                            </TextField>
                                        </Grid>
                                    </Grid>

                                    {/* Pickup & Return Points */}
                                    {(pickupPoints.length > 0 || returnPoints.length > 0) && (
                                        <Grid container spacing={1.5}>
                                            {pickupPoints.length > 0 && (
                                                <Grid size={{ xs: returnPoints.length > 0 ? 6 : 12 }}>
                                                    <FieldLabel isDark={isDark}>Pickup Point</FieldLabel>
                                                    <TextField
                                                        select
                                                        fullWidth
                                                        size="small"
                                                        hiddenLabel
                                                        value={pickupPointId}
                                                        onChange={(e) => setPickupPointId(e.target.value)}
                                                        sx={inputSx}
                                                    >
                                                        <MenuItem value="">Main Hub (Free)</MenuItem>
                                                        {pickupPoints.map((pt) => (
                                                            <MenuItem key={pt.id} value={String(pt.id)}>
                                                                {pt.name}
                                                                {pt.pickup_fee > 0 ? ` (+₹${pt.pickup_fee})` : ' (Free)'}
                                                            </MenuItem>
                                                        ))}
                                                    </TextField>
                                                </Grid>
                                            )}
                                            {returnPoints.length > 0 && (
                                                <Grid size={{ xs: pickupPoints.length > 0 ? 6 : 12 }}>
                                                    <FieldLabel isDark={isDark}>Return Point</FieldLabel>
                                                    <TextField
                                                        select
                                                        fullWidth
                                                        size="small"
                                                        hiddenLabel
                                                        value={returnPointId}
                                                        onChange={(e) => setReturnPointId(e.target.value)}
                                                        sx={inputSx}
                                                    >
                                                        <MenuItem value="">Main Hub (Free)</MenuItem>
                                                        {returnPoints.map((pt) => (
                                                            <MenuItem key={pt.id} value={String(pt.id)}>
                                                                {pt.name}
                                                                {pt.return_fee > 0 ? ` (+₹${pt.return_fee})` : ' (Free)'}
                                                            </MenuItem>
                                                        ))}
                                                    </TextField>
                                                </Grid>
                                            )}
                                        </Grid>
                                    )}

                                    {/* Start Date & Time */}
                                    <Grid container spacing={1.5}>
                                        <Grid size={{ xs: 7 }}>
                                            <FieldLabel required isDark={isDark}>Start Date</FieldLabel>
                                            <TextField
                                                type="date"
                                                fullWidth
                                                size="small"
                                                hiddenLabel
                                                value={startDate}
                                                onChange={(e) => handleStartDateChange(e.target.value)}
                                                slotProps={{ htmlInput: { min: today } }}
                                                sx={inputSx}
                                            />
                                        </Grid>
                                        <Grid size={{ xs: 5 }}>
                                            <FieldLabel required isDark={isDark}>Start Time</FieldLabel>
                                            <TextField
                                                type="time"
                                                fullWidth
                                                size="small"
                                                hiddenLabel
                                                value={pickupTime}
                                                onChange={(e) => setPickupTime(e.target.value)}
                                                sx={inputSx}
                                            />
                                        </Grid>
                                    </Grid>

                                    {/* Return Date & Time */}
                                    <Grid container spacing={1.5}>
                                        <Grid size={{ xs: 7 }}>
                                            <FieldLabel required isDark={isDark}>Return Date</FieldLabel>
                                            <TextField
                                                type="date"
                                                fullWidth
                                                size="small"
                                                hiddenLabel
                                                value={endDate}
                                                onChange={(e) => handleEndDateChange(e.target.value)}
                                                slotProps={{ htmlInput: { min: startDate || today } }}
                                                sx={inputSx}
                                            />
                                        </Grid>
                                        <Grid size={{ xs: 5 }}>
                                            <FieldLabel required isDark={isDark}>Return Time</FieldLabel>
                                            <TextField
                                                type="time"
                                                fullWidth
                                                size="small"
                                                hiddenLabel
                                                value={returnTime}
                                                onChange={(e) => setReturnTime(e.target.value)}
                                                sx={inputSx}
                                            />
                                        </Grid>
                                    </Grid>

                                    {/* Live Estimated Total */}
                                    {estimatedRental !== null && (
                                        <Paper
                                            elevation={0}
                                            sx={{
                                                p: 2,
                                                borderRadius: 2.5,
                                                bgcolor: isDark ? 'rgba(15, 23, 42, 0.7)' : '#FFFBEB',
                                                border: 1,
                                                borderColor: isDark ? 'rgba(245, 158, 11, 0.25)' : '#FDE68A',
                                            }}
                                        >
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                                                <Box>
                                                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontWeight: 700 }}>
                                                        Estimated Total ({rentalSlot.days} day{rentalSlot.days > 1 ? 's' : ''} · {rentalSlot.durationLabel})
                                                    </Typography>
                                                    {locationSurcharge > 0 && (
                                                        <Typography variant="caption" sx={{ color: accentText, fontWeight: 700 }}>
                                                            Includes +₹{locationSurcharge} point fee
                                                        </Typography>
                                                    )}
                                                </Box>
                                                <Box sx={{ textAlign: 'right' }}>
                                                    <Typography variant="h6" fontWeight={900} sx={{ color: priceText, whiteSpace: 'nowrap', lineHeight: 1.1 }}>
                                                        ₹{Number(estimatedRental).toLocaleString('en-IN')}
                                                    </Typography>
                                                    <Typography component="span" variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
                                                        Incl. all taxes
                                                    </Typography>
                                                </Box>
                                            </Box>
                                        </Paper>
                                    )}

                                    {isError && (
                                        <Alert severity="error" sx={{ borderRadius: 2.5 }}>
                                            {error?.message || 'Please check your selected dates and branches.'}
                                        </Alert>
                                    )}

                                    <Alert
                                        severity={
                                            !timeWindowValid
                                                ? 'warning'
                                                : datesValid && availability?.is_available
                                                    ? 'success'
                                                    : datesValid && !isLoading && availability && !availability.is_available
                                                        ? 'warning'
                                                        : 'info'
                                        }
                                        icon={isLoading ? <CircularProgress size={18} aria-label="Checking bike availability" /> : undefined}
                                        sx={{ borderRadius: 2.5, fontWeight: 700 }}
                                    >
                                        {availabilityText}
                                    </Alert>

                                    <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70">
                                        <div>
                                            <div className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                                                Number of Bikes
                                            </div>
                                            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                                Max {Math.max(1, Number(liveUnitsBadge) || 1)} available for these dates
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                aria-label="Decrease bike quantity"
                                                disabled={quantity <= 1}
                                                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                                className="w-8 h-8 rounded-lg font-extrabold text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-600 disabled:opacity-40 cursor-pointer"
                                            >
                                                −
                                            </button>
                                            <span className="min-w-[24px] text-center text-sm font-black tabular-nums">
                                                {quantity}
                                            </span>
                                            <button
                                                type="button"
                                                aria-label="Increase bike quantity"
                                                disabled={quantity >= Math.max(1, Number(liveUnitsBadge) || 1)}
                                                onClick={() => setQuantity((q) => Math.min(Math.max(1, Number(liveUnitsBadge) || 1), q + 1))}
                                                className="w-8 h-8 rounded-lg font-extrabold text-sm bg-amber-500 text-slate-950 border-0 disabled:opacity-40 cursor-pointer"
                                            >
                                                +
                                            </button>
                                        </div>
                                    </div>

                                    <Button
                                        variant="contained"
                                        size="large"
                                        fullWidth
                                        endIcon={<ArrowForwardIcon />}
                                        disabled={!datesValid || isLoading || !availability?.is_available || isError}
                                        onClick={beginBooking}
                                        sx={{
                                            py: 1.5,
                                            borderRadius: 2.5,
                                            fontWeight: 850,
                                            fontSize: '0.98rem',
                                            textTransform: 'none',
                                            color: '#0F172A',
                                            background: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)',
                                            boxShadow: '0 8px 20px rgba(245, 158, 11, 0.35)',
                                            '&:hover': {
                                                background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
                                                boxShadow: '0 10px 24px rgba(217, 119, 6, 0.42)',
                                            },
                                        }}
                                    >
                                        {quantity > 1
                                            ? `Book ${quantity} Bikes · ₹${Number((estimatedRental ?? activeDailyRate ?? 0) * quantity).toLocaleString('en-IN')}`
                                            : 'Continue to Secure Checkout'}
                                    </Button>
                                </Stack>
                            </CardContent>
                        </Card>
                    </Grid>
                </Grid>
            </Box>
        </AppLayout>
    );
}
