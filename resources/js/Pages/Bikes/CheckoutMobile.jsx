import React, { useMemo, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import ComboUpsellEngine from '@/Components/Booking/ComboUpsellEngine';
import { useQuery } from '@tanstack/react-query';
import {
    Alert,
    Box,
    Breadcrumbs,
    Button,
    Chip,
    CircularProgress,
    Collapse,
    Container,
    Divider,
    Grid,
    Paper,
    Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import LockIcon from '@mui/icons-material/Lock';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';

import AppLayout from '../../Layouts/MobileAppLayout';
import CheckoutModal from '../../Components/Booking/CheckoutModal';
import apiClient from '../../api/client';
import { useColorMode } from '../../theme/ColorModeContext';
import { getServicePlaceholder } from '../../utils/placeholder';
import { computeRentalSlot } from '../../utils/rentalSlot';

function formatShortDay(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

function TaxBreakupRows({ quote, isDark }) {
    if (!quote) return null;
    const gst = quote.price_breakdown_json?.bike_gst;
    const taxable = Number(quote.taxable_amount ?? gst?.taxable_amount ?? quote.base_amount ?? 0);
    const gstRate = Number(quote.gst_rate ?? gst?.gst_rate_percent ?? 18);
    const halfRate = (gstRate / 2).toFixed(gstRate % 2 === 0 ? 0 : 1);
    const cgst = Number(quote.cgst_amount ?? gst?.cgst_amount ?? 0);
    const sgst = Number(quote.sgst_amount ?? gst?.sgst_amount ?? 0);
    const breakdown = quote.price_breakdown_json || {};
    const days = Number(breakdown.days || 1);
    const multiDayPct = Number(breakdown.multi_day_discount_percent || 0);
    const multiDaySavings = Number(breakdown.multi_day_discount_amount || 0);
    const baseTariffAmount = Number(quote.base_amount ?? breakdown.base_amount ?? taxable);

    return (
        <Box sx={{ pt: 1.25, display: 'flex', flexDirection: 'column', gap: 0.6 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B' }}>
                    Base Tariff ({days} {days === 1 ? 'Day' : 'Days'})
                </Typography>
                <Typography variant="caption" sx={{ fontWeight: 700, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                    ₹{baseTariffAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </Typography>
            </Box>
            {multiDaySavings > 0 && (
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="caption" sx={{ color: isDark ? '#34D399' : '#059669', fontWeight: 700 }}>
                        Multi-Day Savings ({multiDayPct}% off)
                    </Typography>
                    <Typography variant="caption" sx={{ fontWeight: 800, color: isDark ? '#34D399' : '#059669' }}>
                        -₹{multiDaySavings.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </Typography>
                </Box>
            )}
            {gst?.status === 'configured' && (
                <>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="caption" sx={{ color: isDark ? '#34D399' : '#059669' }}>
                            CGST ({halfRate}%)
                        </Typography>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: isDark ? '#34D399' : '#059669' }}>
                            ₹{cgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="caption" sx={{ color: isDark ? '#34D399' : '#059669' }}>
                            SGST ({halfRate}%)
                        </Typography>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: isDark ? '#34D399' : '#059669' }}>
                            ₹{sgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </Typography>
                    </Box>
                </>
            )}
        </Box>
    );
}

export default function BikeCheckout({
    bike = {},
    bikeModel = null,
    bikeModelId = null,
    groupItems = [],
    isGroupBooking = false,
    totalSelectedBikes = 1,
    advancePerBike = 100,
    pricing = null,
    pickupStore = {},
    returnStore = {},
    startDate,
    endDate,
    pickupTime = '09:00',
    returnTime = '09:00',
    pickupPointId = null,
    returnPointId = null,
    initialCustomPickupLocation = '',
    initialCustomPickupMapsUrl = '',
    initialCustomDropLocation = '',
    initialCustomDropMapsUrl = '',
    couponCode = '',
    selectedAddons = [],
    backUrl = '/services/bikes',
    initialQuote = null,
    comboUpsellOffers = [],
}) {
    const { mode } = useColorMode();
    const isDark = mode === 'dark';
    const [showMobileBreakup, setShowMobileBreakup] = useState(false);
    const [showDesktopBreakup, setShowDesktopBreakup] = useState(false);
    const [modalState, setModalState] = useState({ total: null, payNow: null, heldBooking: null });

    const safeGroupItems = Array.isArray(groupItems)
        ? groupItems
        : Object.values(groupItems || {}).filter(Boolean);
    const safeBike = bike || bikeModel || safeGroupItems[0] || {};
    const safePickupStore = pickupStore || {};
    const safeReturnStore = returnStore || safePickupStore;
    const isModel = Boolean(bikeModelId) || safeGroupItems.length > 0;

    const tripDuration = useMemo(() => {
        const slot = computeRentalSlot(startDate, endDate, pickupTime, returnTime);
        return {
            days: slot.days,
            hours: slot.hours,
            pickupTime12: slot.pickupTime12,
            returnTime12: slot.returnTime12,
            label: slot.durationLabel,
        };
    }, [startDate, endDate, pickupTime, returnTime]);

    const { data, isLoading, isError, error } = useQuery({
        queryKey: [
            'bike-full-page-quote',
            safeBike?.id,
            startDate,
            endDate,
            safePickupStore?.id,
            safeReturnStore?.id,
            couponCode,
            selectedAddons,
        ],
        queryFn: () =>
            apiClient.post(`/bikes/${safeBike?.id}/price-quote`, {
                start_date: startDate,
                end_date: endDate,
                pickup_time: pickupTime,
                return_time: returnTime,
                pickup_store_id: Number(safePickupStore?.id),
                return_store_id: Number(safeReturnStore?.id),
                coupon_code: couponCode || undefined,
                addons: selectedAddons,
            }),
        enabled: !isModel && Boolean(safeBike?.id),
        retry: false,
    });

    const activeQuote = modalState.heldBooking || data?.data || initialQuote || null;
    const ready = isModel || Boolean(activeQuote);

    const branchCity = safePickupStore?.city || safePickupStore?.name || 'Honnavar';
    const branchSlug = branchCity.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const vehicleTitle = isGroupBooking && safeGroupItems.length > 0
        ? `${totalSelectedBikes} Bikes (${safeGroupItems.map((i) => `${i?.quantity || 1}× ${i?.name || 'Bike'}`).join(', ')})`
        : `${safeBike?.brand || 'GK'} ${safeBike?.model_name || safeBike?.name || 'Rental Bike'}`;
    const vehicleImage = safeBike?.primary_image_url || safeBike?.image_url || safeBike?.image || getServicePlaceholder('bikes');
    const whatsappContactUrl = `https://wa.me/91${(safePickupStore?.phone || '8660989586').replace(/\D/g, '')}?text=Hi%20GK%20WhizWheel%20${encodeURIComponent(branchCity)}%20Hub,%20I%20have%20a%20question%20regarding%20my%20checkout%20for%20${encodeURIComponent(vehicleTitle)}.`;
    const displayTotal = modalState.total ?? (activeQuote ? Number(activeQuote.total_amount || 0) : (pricing ? Number(pricing.total_amount || 0) : null));
    const stickyPayAmount = modalState.payNow ?? displayTotal;

    const triggerMobilePay = () => {
        const payBtn = document.getElementById('checkout-primary-pay-btn');
        if (payBtn && !payBtn.disabled) {
            payBtn.click();
            return;
        }
        const panel = document.getElementById('checkout-form-panel');
        if (payBtn) {
            payBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else if (panel) {
            panel.scrollIntoView({ behavior: 'smooth' });
        }
    };

    return (
        <AppLayout>
            <Head title={`Secure Bike Checkout | ${vehicleTitle} | GK WhizWheel`} />

            {/* MOBILE BREADCRUMB BAR (< 768px) */}
            <nav className="md:hidden px-3.5 py-2 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 overflow-x-auto whitespace-nowrap">
                <Link href="/" className="hover:text-slate-800 dark:hover:text-white">Home</Link>
                <span>›</span>
                <Link href={`/${branchSlug || 'honnavar'}`} className="hover:text-slate-800 dark:hover:text-white">{branchCity}</Link>
                <span>›</span>
                <Link href={`/${branchSlug || 'honnavar'}/services/bikes`} className="hover:text-slate-800 dark:hover:text-white">Bike Rentals</Link>
                <span>›</span>
                <span className="font-semibold text-slate-900 dark:text-white">Checkout</span>
            </nav>

            <Box
                component="main"
                sx={{
                    bgcolor: isDark ? '#0B1120' : '#F8FAFC',
                    minHeight: '90vh',
                    pt: { xs: 2, md: 4 },
                    pb: { xs: 14, md: 6 },
                    borderBottom: 1,
                    borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0',
                }}
            >
                <Container maxWidth="xl" sx={{ px: { xs: 1.75, sm: 3, md: 4 } }}>
                    {/* MOBILE COMPACT SUMMARY CARD (< 768px) */}
                    <div className="md:hidden mb-3 p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                        <div className="flex items-center gap-3">
                            <img
                                src={vehicleImage}
                                alt={vehicleTitle}
                                className="w-20 h-16 rounded-xl object-contain bg-slate-50 dark:bg-slate-800 shrink-0"
                                onError={(e) => {
                                    e.currentTarget.onerror = null;
                                    e.currentTarget.src = getServicePlaceholder('bikes');
                                }}
                            />
                            <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                    <h1 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                                        {vehicleTitle}
                                    </h1>
                                    <Link
                                        href={backUrl}
                                        className="text-[11px] font-bold text-teal-700 dark:text-sky-400 shrink-0"
                                    >
                                        Edit
                                    </Link>
                                </div>
                                <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 mt-0.5 truncate">
                                    {formatShortDay(startDate)}, {tripDuration.pickupTime12} → {formatShortDay(endDate)}, {tripDuration.returnTime12} · {tripDuration.days} Day{tripDuration.days > 1 ? 's' : ''}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                    {safePickupStore?.name}
                                </div>
                                {isGroupBooking && safeGroupItems.length > 0 && (
                                    <div className="mt-1.5 flex flex-wrap gap-1">
                                        {safeGroupItems.map((item) => (
                                            <span
                                                key={item?.bike_model_id || item?.model_id}
                                                className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-700 dark:text-slate-200"
                                            >
                                                {item?.quantity || 1}× {item?.brand} {item?.name}
                                            </span>
                                        ))}
                                    </div>
                                )}
                                {displayTotal !== null && (
                                    <div className="mt-1 flex items-center justify-between gap-2">
                                        <span className="text-sm font-black text-amber-600 dark:text-amber-400">
                                            ₹{displayTotal.toLocaleString('en-IN')}{' '}
                                            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                                Incl. all taxes
                                            </span>
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setShowMobileBreakup((v) => !v)}
                                            className="text-[11px] font-bold text-teal-700 dark:text-sky-400"
                                        >
                                            {showMobileBreakup ? 'Hide Breakup' : 'View Fare & Tax Breakup'}
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        <Collapse in={showMobileBreakup}>
                            <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                                <TaxBreakupRows quote={activeQuote} isDark={isDark} />
                            </div>
                        </Collapse>
                    </div>

                    {/* DESKTOP HEADER & BREADCRUMBS (>= 768px) */}
                    <Box className="hidden md:block" sx={{ mb: 3 }}>
                        <Breadcrumbs aria-label="breadcrumb" sx={{ fontSize: '0.85rem', mb: 1.5 }}>
                            <Link href="/" style={{ color: isDark ? '#94A3B8' : '#64748B', textDecoration: 'none' }}>
                                Home
                            </Link>
                            <Link href={`/${branchSlug || 'honnavar'}/services/bikes`} style={{ color: isDark ? '#94A3B8' : '#64748B', textDecoration: 'none' }}>
                                {branchCity} Bike Rentals
                            </Link>
                            <Typography sx={{ fontSize: '0.85rem', color: isDark ? '#38BDF8' : '#0D9488', fontWeight: 750 }}>
                                Checkout
                            </Typography>
                        </Breadcrumbs>

                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
                            <Box>
                                <Button
                                    component={Link}
                                    href={backUrl}
                                    startIcon={<ArrowBackIcon />}
                                    sx={{
                                        textTransform: 'none',
                                        fontWeight: 750,
                                        fontSize: '0.85rem',
                                        p: 0,
                                        mb: 0.5,
                                        color: isDark ? '#38BDF8' : '#0F766E',
                                        '&:hover': { bgcolor: 'transparent', textDecoration: 'underline' },
                                    }}
                                >
                                    Modify dates, location or vehicle model
                                </Button>
                                <Typography
                                    variant="h4"
                                    component="h1"
                                    sx={{
                                        fontWeight: 900,
                                        fontSize: '2.1rem',
                                        color: isDark ? '#F8FAFC' : '#0F172A',
                                        letterSpacing: '-0.025em',
                                    }}
                                >
                                    Complete Your Bike Reservation
                                </Typography>
                            </Box>

                            <Chip
                                icon={<LockIcon sx={{ fontSize: '0.95rem !important', color: '#10B981 !important' }} />}
                                label="256-Bit SSL Encrypted Checkout"
                                size="small"
                                sx={{
                                    fontWeight: 750,
                                    fontSize: '0.75rem',
                                    bgcolor: isDark ? 'rgba(16, 185, 129, 0.12)' : '#ECFDF5',
                                    color: isDark ? '#34D399' : '#059669',
                                    border: 1,
                                    borderColor: isDark ? 'rgba(16, 185, 129, 0.25)' : '#A7F3D0',
                                }}
                            />
                        </Box>

                        {/* 3-Step Express Progress Pill */}
                        <div className="mt-4 inline-flex flex-wrap items-center gap-2 px-3.5 py-2 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-900/60 text-xs font-bold">
                            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                                1. Dates &amp; Hub ✓
                            </span>
                            <span className="text-slate-400">→</span>
                            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                                2. Bike Selected ✓
                            </span>
                            <span className="text-slate-400">→</span>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-700 text-white dark:bg-sky-400 dark:text-slate-950 font-extrabold">
                                3. Instant QR Pass
                            </span>
                        </div>
                    </Box>

                    {/* MAIN CHECKOUT 7/5 GRID */}
                    <Grid container spacing={{ xs: 2.5, md: 4 }} alignItems="flex-start">
                        {/* Left Column (7 cols): Rider Verification & Payment Options */}
                        <Grid size={{ xs: 12, md: 7 }}>
                            {isLoading && (
                                <Paper
                                    elevation={0}
                                    sx={{
                                        p: 5,
                                        borderRadius: 4,
                                        textAlign: 'center',
                                        bgcolor: isDark ? '#131D2F' : '#FFFFFF',
                                        border: 1,
                                        borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0',
                                    }}
                                >
                                    <CircularProgress size={32} sx={{ color: isDark ? '#38BDF8' : '#0F766E', mb: 1.5 }} />
                                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                        Verifying fleet availability and tariffs…
                                    </Typography>
                                </Paper>
                            )}

                            {isError && (
                                <Alert
                                    severity="error"
                                    sx={{ mb: 3, borderRadius: 3, fontWeight: 650 }}
                                    action={
                                        <Button component={Link} href={backUrl} color="inherit" size="small" sx={{ fontWeight: 750 }}>
                                            Edit Selection
                                        </Button>
                                    }
                                >
                                    {error?.message || 'The rental quote could not be loaded. Please check your chosen dates.'}
                                </Alert>
                            )}

                            {ready && (
                                <Box
                                    id="checkout-form-panel"
                                    sx={{
                                        borderRadius: 4,
                                        overflow: 'hidden',
                                        border: 1,
                                        borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : '#E2E8F0',
                                        bgcolor: isDark ? '#131D2F' : '#FFFFFF',
                                        boxShadow: isDark
                                            ? '0 16px 36px -8px rgba(0, 0, 0, 0.5)'
                                            : '0 16px 36px -8px rgba(15, 118, 110, 0.08)',
                                    }}
                                >
                                    <CheckoutModal
                                        key={`${bikeModelId || safeBike?.id || 'group'}-${totalSelectedBikes}-${safePickupStore?.id}-${safeReturnStore?.id}-${startDate}-${endDate}`}
                                        presentation="page"
                                        open
                                        onClose={() => {}}
                                        bike={safeBike}
                                        bikeModelId={bikeModelId}
                                        groupItems={safeGroupItems}
                                        totalSelectedBikes={totalSelectedBikes}
                                        advancePerBike={advancePerBike}
                                        startDate={startDate}
                                        endDate={endDate}
                                        pickupStore={safePickupStore}
                                        returnStore={safeReturnStore}
                                        selectedAddons={selectedAddons}
                                        couponCode={couponCode}
                                        quote={activeQuote}
                                        initialPickupPointId={pickupPointId}
                                        initialReturnPointId={returnPointId}
                                        initialCustomPickupLocation={initialCustomPickupLocation}
                                        initialCustomPickupMapsUrl={initialCustomPickupMapsUrl}
                                        initialCustomDropLocation={initialCustomDropLocation}
                                        initialCustomDropMapsUrl={initialCustomDropMapsUrl}
                                        pickupTime={pickupTime}
                                        returnTime={returnTime}
                                        onStateChange={setModalState}
                                    />
                                </Box>
                            )}
                        </Grid>

                        {/* Right Column (5 cols, Desktop >= 768px): Sticky Trip & Fare Summary */}
                        <Grid size={{ xs: 12, md: 5 }} className="hidden md:block">
                            <Paper
                                elevation={0}
                                sx={{
                                    position: 'sticky',
                                    top: 95,
                                    borderRadius: 4,
                                    overflow: 'hidden',
                                    bgcolor: isDark ? '#131D2F' : '#FFFFFF',
                                    border: 1,
                                    borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#E2E8F0',
                                    boxShadow: isDark
                                        ? '0 12px 28px -6px rgba(0, 0, 0, 0.4)'
                                        : '0 12px 28px -6px rgba(15, 118, 110, 0.08)',
                                }}
                            >
                                <Box
                                    sx={{
                                        width: '100%',
                                        aspectRatio: '16 / 10',
                                        overflow: 'hidden',
                                        bgcolor: isDark ? '#0B1120' : '#F1F5F9',
                                        borderBottom: 1,
                                        borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0',
                                    }}
                                >
                                    <Box
                                        component="img"
                                        src={vehicleImage}
                                        alt={vehicleTitle}
                                        sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                        onError={(e) => {
                                            e.currentTarget.onerror = null;
                                            e.currentTarget.src = getServicePlaceholder('bikes');
                                        }}
                                    />
                                </Box>

                                <Box sx={{ p: 3 }}>
                                    <Typography variant="caption" sx={{ textTransform: 'uppercase', fontWeight: 850, color: isDark ? '#94A3B8' : '#64748B' }}>
                                        {isGroupBooking
                                            ? `Group Booking · ${totalSelectedBikes} ${totalSelectedBikes === 1 ? 'Bike' : 'Bikes'}`
                                            : `${safeBike?.brand || 'GK Fleet'} · ${safeBike?.category_name || 'Scooter'}`}
                                    </Typography>
                                    <Typography variant="h6" sx={{ fontWeight: 900, color: isDark ? '#F8FAFC' : '#0F172A', mb: isGroupBooking ? 1.5 : 2 }}>
                                        {isGroupBooking && safeGroupItems.length > 0
                                            ? safeGroupItems.map((i) => `${i?.quantity || 1}× ${i?.name || 'Bike'}`).join(', ')
                                            : (safeBike?.model_name || safeBike?.name || 'Rental Bike')}
                                    </Typography>

                                    {isGroupBooking && safeGroupItems.length > 0 && (
                                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, mb: 2, p: 1.5, borderRadius: 2, bgcolor: isDark ? 'rgba(255,255,255,0.04)' : '#F8FAFC', border: 1, borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0' }}>
                                            {safeGroupItems.map((item) => (
                                                <Box key={item?.bike_model_id || item?.model_id} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem' }}>
                                                    <span style={{ fontWeight: 700, color: isDark ? '#E2E8F0' : '#0F172A' }}>
                                                        {item?.quantity || 1}× {item?.brand} {item?.name}
                                                    </span>
                                                    <span style={{ fontWeight: 800, color: isDark ? '#38BDF8' : '#0F766E' }}>
                                                        ₹{Math.round(item?.line_total ?? item?.subtotal ?? 0).toLocaleString('en-IN')}
                                                    </span>
                                                </Box>
                                            ))}
                                        </Box>
                                    )}

                                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, mb: 2.5 }}>
                                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.2 }}>
                                            <LocationOnIcon sx={{ color: isDark ? '#38BDF8' : '#0F766E', fontSize: 20, mt: 0.2 }} />
                                            <Box>
                                                <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B', display: 'block' }}>
                                                    Pickup
                                                </Typography>
                                                <Typography variant="body2" sx={{ fontWeight: 800, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                                    {safePickupStore?.name} ({safePickupStore?.city})
                                                </Typography>
                                                <Typography variant="caption" sx={{ color: isDark ? '#CBD5E1' : '#475569', fontWeight: 650 }}>
                                                    {formatShortDay(startDate)} at {tripDuration.pickupTime12}
                                                </Typography>
                                            </Box>
                                        </Box>

                                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.2 }}>
                                            <LocationOnIcon sx={{ color: '#F59E0B', fontSize: 20, mt: 0.2 }} />
                                            <Box>
                                                <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B', display: 'block' }}>
                                                    Return
                                                </Typography>
                                                <Typography variant="body2" sx={{ fontWeight: 800, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                                    {safeReturnStore?.name} ({safeReturnStore?.city})
                                                </Typography>
                                                <Typography variant="caption" sx={{ color: isDark ? '#CBD5E1' : '#475569', fontWeight: 650 }}>
                                                    {formatShortDay(endDate)} at {tripDuration.returnTime12} · {tripDuration.label}
                                                </Typography>
                                            </Box>
                                        </Box>
                                    </Box>

                                    {activeQuote && (
                                        <Paper
                                            elevation={0}
                                            sx={{
                                                p: 2,
                                                borderRadius: 2.5,
                                                bgcolor: isDark ? 'rgba(245, 158, 11, 0.08)' : '#FFFBEB',
                                                border: 1,
                                                borderColor: isDark ? 'rgba(245, 158, 11, 0.25)' : '#FDE68A',
                                            }}
                                        >
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <Box>
                                                    <Typography variant="body2" sx={{ fontWeight: 850, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                                        Total Payable
                                                    </Typography>
                                                    <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B' }}>
                                                        Incl. all taxes
                                                    </Typography>
                                                </Box>
                                                <Typography variant="h5" sx={{ fontWeight: 900, color: '#F59E0B' }}>
                                                    ₹{Number(activeQuote.total_amount).toLocaleString('en-IN')}
                                                </Typography>
                                            </Box>

                                            <Button
                                                size="small"
                                                onClick={() => setShowDesktopBreakup((v) => !v)}
                                                endIcon={
                                                    <ExpandMoreIcon
                                                        sx={{
                                                            transform: showDesktopBreakup ? 'rotate(180deg)' : 'none',
                                                            transition: 'transform 0.2s',
                                                        }}
                                                    />
                                                }
                                                sx={{ px: 0, mt: 0.75, textTransform: 'none', fontWeight: 750, fontSize: '0.78rem' }}
                                            >
                                                Tax &amp; Fare Breakup
                                            </Button>

                                            <Collapse in={showDesktopBreakup}>
                                                <TaxBreakupRows quote={activeQuote} isDark={isDark} />
                                            </Collapse>
                                        </Paper>
                                    )}

                                    <Divider sx={{ my: 2, borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F1F5F9' }} />

                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <Typography variant="caption" sx={{ fontWeight: 700, color: isDark ? '#94A3B8' : '#64748B' }}>
                                            ₹0 Deposit · 1 Free ISI Helmet
                                        </Typography>
                                        <Button
                                            component="a"
                                            href={whatsappContactUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            size="small"
                                            startIcon={<WhatsAppIcon sx={{ color: '#10B981 !important' }} />}
                                            sx={{ textTransform: 'none', fontWeight: 800, fontSize: '0.78rem', color: '#10B981' }}
                                        >
                                            Need Help?
                                        </Button>
                                    </Box>
                                </Box>
                            </Paper>

                            <ComboUpsellEngine
                                offers={comboUpsellOffers}
                                bikeTotalAmount={activeQuote?.total_amount ?? pricing?.total_amount ?? 0}
                                branchName={safePickupStore?.city || safePickupStore?.name || 'Honnavar'}
                            />
                        </Grid>
                    </Grid>
                </Container>
            </Box>

            {/* STICKY MOBILE PAY BAR (< 768px, positioned above 5-tab AppLayout nav) */}
            <div className="md:hidden fixed bottom-16 left-0 right-0 z-[1190] bg-white/95 dark:bg-slate-900/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-3 shadow-lg">
                <div>
                    <div className="text-lg font-black text-amber-600 dark:text-amber-400 leading-tight">
                        {stickyPayAmount !== null ? `₹${Number(stickyPayAmount).toLocaleString('en-IN')}` : 'Check Fare'}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        Incl. all taxes
                    </div>
                </div>
                <button
                    type="button"
                    onClick={triggerMobilePay}
                    className="h-11 px-6 rounded-xl font-bold text-sm bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-sm shrink-0"
                >
                    Reserve &amp; Pay →
                </button>
            </div>
        </AppLayout>
    );
}
