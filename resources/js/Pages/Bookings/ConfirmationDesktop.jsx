import React, { useEffect, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import { trackPurchaseConversion } from '@/utils/analytics';
import SharePassButton from '@/Components/Common/SharePassButton';
import AddToCalendarButton from '@/Components/Common/AddToCalendarButton';
import InstallAppButton from '@/Components/InstallAppButton';
import {
    Box,
    Button,
    Chip,
    Collapse,
    Container,
    Divider,
    Grid,
    Paper,
    Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DirectionsIcon from '@mui/icons-material/Directions';
import DownloadIcon from '@mui/icons-material/Download';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import AppLayout from '../../Layouts/AppLayout';
import { useColorMode } from '../../theme/ColorModeContext';
import { computeRentalSlot } from '../../utils/rentalSlot';

const formatInr = (value, decimals = 2) =>
    `₹${Number(value || 0).toLocaleString('en-IN', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    })}`;

const formatShortDay = (dateStr) => {
    if (!dateStr) return '—';
    const d = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
};

const formatStoreAddress = (store) => {
    const parts = [store?.address_line, store?.city].filter(Boolean);
    const deduped = parts.filter((part, idx) => idx === 0 || !parts[0].toLowerCase().includes(part.toLowerCase()));
    const base = deduped.join(', ');
    if (store?.pincode && !base.includes(String(store.pincode))) {
        return `${base} - ${store.pincode}`;
    }
    return base || 'Honnavar, Karnataka';
};

export default function BookingConfirmation({ booking, qrDataUri }) {
    const { mode } = useColorMode();
    const isDark = mode === 'dark';
    const [copied, setCopied] = useState(false);
    const [showMobileTax, setShowMobileTax] = useState(false);
    const [showDesktopTax, setShowDesktopTax] = useState(false);

    const bike = booking.bike || {};
    const pickupStore = booking.pickup_store || {};
    const returnStore = booking.return_store || {};
    const breakdown = booking.price_breakdown_json || {};
    const gst = booking.bike_gst || breakdown.bike_gst || null;
    const billing = booking.billing || breakdown.checkout_billing || null;

    const isConfirmed = ['confirmed', 'handed_over', 'returned', 'completed'].includes(booking.status);
    const isAwaitingPayment = ['held', 'pending_payment'].includes(booking.status);

    const rentalSlot = computeRentalSlot(
        booking.start_date,
        booking.end_date,
        breakdown.pickup_time || '09:00',
        breakdown.return_time || '08:00'
    );
    const days = rentalSlot.days;
    const pickupTime = rentalSlot.pickupTime12;
    const returnTime = rentalSlot.returnTime12;

    const totalAmount = Number(booking.total_amount || 0);
    const paidAmount = Number(booking.paid_amount || 0);

    useEffect(() => {
        if (isConfirmed) {
            trackPurchaseConversion({
                reference: booking.booking_reference || booking.reference || booking.id,
                value: paidAmount || booking.advance_paid || 100,
            });
        }
    }, [isConfirmed, booking.booking_reference, booking.reference, booking.id, paidAmount, booking.advance_paid]);
    const balanceDue = Number(booking.balance_due ?? Math.max(0, totalAmount - paidAmount));
    const depositAmount = Number(booking.deposit_amount || 0);
    const hasConfiguredGst = gst?.status === 'configured';
    const gstRate = Number(gst?.gst_rate_percent || 18);
    const halfGstRate = (gstRate / 2).toFixed(gstRate % 2 === 0 ? 0 : 1);
    const taxableAmount = Number(gst?.taxable_amount ?? breakdown.base_amount ?? totalAmount);
    const cgstAmount = Number(gst?.cgst_amount ?? 0);
    const sgstAmount = Number(gst?.sgst_amount ?? 0);

    const bookingItems = Array.isArray(booking.items) ? booking.items : [];
    const totalBikesCount = Math.max(1, bookingItems.length || Number(booking.items_count || 1));
    const isGroupBooking = totalBikesCount > 1;
    const vehicleName = isGroupBooking
        ? `${totalBikesCount} Bikes Reserved`
        : `${bike.brand || 'GK'} ${bike.model_name || bike.name || 'Rental Bike'}`;
    const regNumber = bike.registration_number || 'RTO Verified';
    const dlPickupInstruction = isGroupBooking
        ? `All ${totalBikesCount} riders: Carry original physical Driving Licence for hub verification.`
        : 'Carry original physical Driving Licence for hub verification.';
    const pickupCity = pickupStore.city || pickupStore.name || 'Honnavar Hub';
    const directionsUrl = booking.custom_pickup_maps_url
        ? booking.custom_pickup_maps_url
        : booking.pickup_point?.google_maps_url
        ? booking.pickup_point.google_maps_url
        : pickupStore.latitude && pickupStore.longitude
            ? `https://www.google.com/maps/dir/?api=1&destination=${pickupStore.latitude},${pickupStore.longitude}`
        : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(formatStoreAddress(pickupStore))}`;
    const whatsappUrl = `https://wa.me/91${(pickupStore.phone || '8660989586').replace(/\D/g, '')}?text=${encodeURIComponent(`Hi GK WhizWheel ${pickupCity} Hub, regarding my booking ${booking.booking_reference}.`)}`;
    const sharePassWhatsappUrl = `https://wa.me/?text=${encodeURIComponent([
        'GK WhizWheel Digital Hub Pickup Pass',
        `Booking Ref: #${booking.booking_reference}`,
        `Vehicle: ${vehicleName}`,
        `Pickup Hub: ${pickupStore.name || pickupCity} (${formatStoreAddress(pickupStore)})`,
        `Dates: ${formatShortDay(booking.start_date)} ${pickupTime} -> ${formatShortDay(booking.end_date)} ${returnTime} (${days}d)`,
        `Directions: ${directionsUrl}`,
        'Carry original physical Driving Licence for hub verification.',
    ].join('\n'))}`;

    const handleCopyRef = () => {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
            navigator.clipboard.writeText(booking.booking_reference || '');
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        }
    };

    const surfaceBg = isDark ? '#131D2F' : '#FFFFFF';
    const subtleBg = isDark ? 'rgba(255, 255, 255, 0.03)' : '#F8FAFC';
    const borderCol = isDark ? 'rgba(255, 255, 255, 0.1)' : '#E2E8F0';
    const textPrimary = isDark ? '#F8FAFC' : '#0F172A';
    const textSecondary = isDark ? '#94A3B8' : '#64748B';

    return (
        <AppLayout>
            <Head title={`Booking ${booking.booking_reference} | GK WhizWheel`} />

            {/* MOBILE BREADCRUMB BAR (< 768px) */}
            <nav className="md:hidden px-3.5 py-2 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 overflow-x-auto whitespace-nowrap">
                <Link href="/" className="hover:text-slate-800 dark:hover:text-white">Home</Link>
                <span>›</span>
                <Link href="/account" className="hover:text-slate-800 dark:hover:text-white">My Bookings</Link>
                <span>›</span>
                <span className="font-semibold text-slate-900 dark:text-white">{booking.booking_reference}</span>
            </nav>

            {/* MOBILE BOARDING PASS VIEW (< 768px) */}
            <Box className="md:hidden px-3.5 pt-3 pb-24 space-y-3 bg-slate-50 dark:bg-[#0B1120] min-h-screen">
                {/* Unified Mobile Boarding Pass Card */}
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
                    {/* Emerald Status Header */}
                    <div className={`px-4 py-3 flex items-center justify-between gap-2 ${isConfirmed ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-slate-950'}`}>
                        <div className="flex items-center gap-2 min-w-0">
                            <CheckCircleIcon sx={{ fontSize: 20 }} />
                            <span className="font-extrabold text-sm truncate">
                                {isConfirmed ? 'Booking Confirmed' : isAwaitingPayment ? 'Payment Pending' : 'Booking Update'}
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={handleCopyRef}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/20 hover:bg-white/30 text-xs font-extrabold shrink-0"
                        >
                            <span>#{booking.booking_reference}</span>
                            <ContentCopyIcon sx={{ fontSize: 13 }} />
                            {copied && <span className="text-[10px]">Copied!</span>}
                        </button>
                    </div>

                    {/* Centered Handover QR Code */}
                    <div className="p-4 flex flex-col items-center text-center border-b border-dashed border-slate-200 dark:border-slate-800">
                        <div className="w-40 h-40 p-2.5 bg-white rounded-2xl border border-slate-200 flex items-center justify-center">
                            {qrDataUri ? (
                                <img
                                    src={qrDataUri}
                                    alt={`Pickup QR for ${booking.booking_reference}`}
                                    className="w-full h-full object-contain"
                                />
                            ) : (
                                <QrCode2Icon sx={{ fontSize: 72, color: '#94A3B8' }} />
                            )}
                        </div>
                        <p className="mt-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                            Show at {pickupCity} for instant key handover
                        </p>
                        <p className="mt-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                            {dlPickupInstruction}
                        </p>
                    </div>

                    {/* Compact Vehicle & Trip Strip */}
                    <div className="p-3.5 space-y-2 border-b border-slate-100 dark:border-slate-800">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                                {vehicleName}
                            </span>
                            {!isGroupBooking && (
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200 shrink-0">
                                    {regNumber}
                                </span>
                            )}
                        </div>
                        {isGroupBooking && bookingItems.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                                {bookingItems.map((unit) => (
                                    <span
                                        key={unit.id || unit.bike_id}
                                        className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200"
                                    >
                                        {unit.model_name || 'Bike'} · {unit.registration_number || 'RTO Verified'}
                                    </span>
                                ))}
                            </div>
                        )}
                        <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                            {formatShortDay(booking.start_date)}, {pickupTime} → {formatShortDay(booking.end_date)}, {returnTime} ({days} Day{days > 1 ? 's' : ''})
                        </div>
                        <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="text-slate-500 dark:text-slate-400 truncate flex items-center gap-1">
                                <LocationOnIcon sx={{ fontSize: 15, color: '#0D9488' }} />
                                {pickupStore.name || pickupCity}
                            </span>
                            <a
                                href={directionsUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="font-bold text-teal-700 dark:text-sky-400 shrink-0"
                            >
                                Directions ↗
                            </a>
                        </div>
                    </div>

                    {/* 2-Column Payment Summary Footer */}
                    <div className="grid grid-cols-2 divide-x divide-slate-100 dark:divide-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
                        <div className="p-3 text-center">
                            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Paid Online</div>
                            <div className="text-base font-black text-emerald-600 dark:text-emerald-400">
                                {formatInr(paidAmount, 0)}
                            </div>
                        </div>
                        <div className="p-3 text-center">
                            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Balance at Pickup</div>
                            <div className="text-base font-black text-amber-600 dark:text-amber-400">
                                {formatInr(balanceDue, 0)}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Collapsible Tax Breakup & Invoice */}
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <button
                        type="button"
                        onClick={() => setShowMobileTax((v) => !v)}
                        className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200"
                    >
                        <span>View Tax Breakup &amp; Invoice</span>
                        <ExpandMoreIcon sx={{ fontSize: 18, transform: showMobileTax ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                    </button>
                    <Collapse in={showMobileTax}>
                        <div className="px-4 pb-3.5 pt-1 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
                            <div className="flex justify-between">
                                <span className="text-slate-500 dark:text-slate-400">Taxable Base</span>
                                <span className="font-bold text-slate-900 dark:text-white">{formatInr(taxableAmount)}</span>
                            </div>
                            {hasConfiguredGst && (
                                <>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500 dark:text-slate-400">CGST ({halfGstRate}%)</span>
                                        <span className="font-bold text-emerald-600 dark:text-emerald-400">{formatInr(cgstAmount)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500 dark:text-slate-400">SGST ({halfGstRate}%)</span>
                                        <span className="font-bold text-emerald-600 dark:text-emerald-400">{formatInr(sgstAmount)}</span>
                                    </div>
                                </>
                            )}
                            <div className="flex justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                                <span className="font-bold text-slate-700 dark:text-slate-200">Total Fare</span>
                                <span className="font-black text-slate-900 dark:text-white">{formatInr(totalAmount)}</span>
                            </div>
                            {billing?.name && (
                                <div className="flex justify-between pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                    <span>Billed To</span>
                                    <span className="font-semibold text-slate-700 dark:text-slate-200">{billing.name}</span>
                                </div>
                            )}
                        </div>
                    </Collapse>
                </div>

                {/* Mobile Action Buttons */}
                <div className="grid grid-cols-2 gap-2.5">
                    {isConfirmed && (
                        <a
                            href={`/bookings/${booking.id}/voucher`}
                            download
                            className="h-11 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm"
                        >
                            <DownloadIcon sx={{ fontSize: 16 }} />
                            Download Voucher PDF
                        </a>
                    )}
                    <a
                        href={sharePassWhatsappUrl}
                        target="_blank"
                        rel="noreferrer"
                        className={`h-11 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm ${!isConfirmed ? 'col-span-2' : ''}`}
                    >
                        <WhatsAppIcon sx={{ fontSize: 16 }} />
                        Share Pass on WhatsApp
                    </a>
                    <div className="col-span-2 grid grid-cols-2 gap-2">
                        <SharePassButton
                            fullWidth
                            bookingReference={booking.booking_reference}
                            vehicleOrServiceName={vehicleName}
                            pickupDateTime={`${formatShortDay(booking.start_date)} ${pickupTime}`}
                            hubLocation={booking.pickup_location_details ? `${booking.pickup_point?.name || pickupStore.name || pickupCity}: ${booking.pickup_location_details}` : (booking.pickup_point?.name || pickupStore.name || pickupCity)}
                            mapsUrl={directionsUrl}
                        />
                        <AddToCalendarButton
                            fullWidth
                            bookingReference={booking.booking_reference}
                            vehicleOrServiceName={vehicleName}
                            startDate={booking.start_date}
                            pickupTime={pickupTime}
                            endDate={booking.end_date}
                            returnTime={returnTime}
                            hubLocation={booking.pickup_location_details ? `${booking.pickup_point?.name || pickupStore.name || pickupCity}: ${booking.pickup_location_details}` : (booking.pickup_point?.name || pickupStore.name || pickupCity)}
                        />
                    </div>
                    <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="col-span-2 h-10 px-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5"
                    >
                        <WhatsAppIcon sx={{ fontSize: 15 }} />
                        WhatsApp Hub Support
                    </a>
                </div>
            </Box>

            {/* DESKTOP VIEW (>= 768px) */}
            <Box
                component="main"
                className="hidden md:block"
                sx={{
                    bgcolor: isDark ? '#0B1120' : '#F8FAFC',
                    minHeight: '90vh',
                    py: 4.5,
                }}
            >
                <Container maxWidth="lg" sx={{ px: 3 }}>
                    {/* Clean Action Bar */}
                    <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
                        <Button
                            component={Link}
                            href="/account"
                            startIcon={<ArrowBackIcon />}
                            size="small"
                            sx={{ color: textPrimary, fontWeight: 750, textTransform: 'none', borderRadius: 2 }}
                        >
                            My Bookings
                        </Button>

                        <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                            {isConfirmed && (
                                <Button
                                    variant="contained"
                                    size="small"
                                    component="a"
                                    href={`/bookings/${booking.id}/voucher`}
                                    download
                                    startIcon={<DownloadIcon />}
                                    sx={{
                                        bgcolor: '#F59E0B',
                                        color: '#0F172A',
                                        '&:hover': { bgcolor: '#D97706' },
                                        fontWeight: 800,
                                        textTransform: 'none',
                                        px: 2.2,
                                        py: 0.9,
                                        borderRadius: 2,
                                    }}
                                >
                                    Download Voucher (PDF)
                                </Button>
                            )}
                            <Button
                                variant="outlined"
                                size="small"
                                component="a"
                                href={`/bookings/${booking.id}/billing-statement`}
                                startIcon={<ReceiptLongIcon />}
                                sx={{
                                    borderColor: isDark ? 'rgba(255,255,255,0.2)' : '#CBD5E1',
                                    color: textPrimary,
                                    fontWeight: 700,
                                    textTransform: 'none',
                                    px: 2,
                                    py: 0.9,
                                    borderRadius: 2,
                                }}
                            >
                                Billing Statement (PDF)
                            </Button>
                        </Box>
                    </Box>

                    {/* Crisp Status Banner */}
                    <Paper
                        elevation={0}
                        sx={{
                            p: 3,
                            mb: 3,
                            bgcolor: surfaceBg,
                            border: 1,
                            borderColor: isConfirmed ? (isDark ? 'rgba(16, 185, 129, 0.3)' : '#A7F3D0') : borderCol,
                            borderRadius: 3.5,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 2,
                        }}
                    >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                            <Box
                                sx={{
                                    width: 48,
                                    height: 48,
                                    borderRadius: 2.5,
                                    bgcolor: isConfirmed ? (isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5') : '#FFFBEB',
                                    color: isConfirmed ? '#10B981' : '#F59E0B',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                {isConfirmed ? <CheckCircleIcon sx={{ fontSize: 28 }} /> : <ReceiptLongIcon sx={{ fontSize: 28 }} />}
                            </Box>
                            <Box>
                                <Typography variant="h5" component="h1" sx={{ fontWeight: 900, color: textPrimary }}>
                                    {isConfirmed ? 'Booking Confirmed!' : isAwaitingPayment ? 'Payment Verification Pending' : 'Booking Update'}
                                </Typography>
                                <Typography variant="body2" sx={{ color: textSecondary }}>
                                    {isConfirmed
                                        ? 'Your scooter is reserved. Present this QR pass at pickup.'
                                        : 'Your reservation status will update automatically once payment is confirmed.'}
                                </Typography>
                            </Box>
                        </Box>

                        <Chip
                            label={`#${booking.booking_reference}`}
                            onClick={handleCopyRef}
                            icon={<ContentCopyIcon sx={{ fontSize: '15px !important' }} />}
                            sx={{ fontWeight: 850, fontSize: '0.85rem', cursor: 'pointer' }}
                        />
                    </Paper>

                    {/* 7/5 Grid */}
                    <Grid container spacing={3.5} alignItems="flex-start">
                        {/* Left Column (7 cols): Unified Express Pickup Pass */}
                        <Grid size={{ xs: 12, md: 7 }}>
                            <Paper
                                elevation={0}
                                sx={{
                                    p: 3.5,
                                    borderRadius: 4,
                                    bgcolor: surfaceBg,
                                    border: 1,
                                    borderColor: borderCol,
                                }}
                            >
                                <Typography variant="subtitle1" sx={{ fontWeight: 900, color: textPrimary, mb: 2.5 }}>
                                    Express Pickup Pass
                                </Typography>

                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, mb: 3 }}>
                                    <Box
                                        sx={{
                                            width: 140,
                                            height: 140,
                                            p: 1.5,
                                            borderRadius: 3,
                                            bgcolor: '#FFFFFF',
                                            border: '1px solid #E2E8F0',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            flexShrink: 0,
                                        }}
                                    >
                                        {qrDataUri ? (
                                            <Box component="img" src={qrDataUri} alt={`Pickup QR for ${booking.booking_reference}`} sx={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                        ) : (
                                            <QrCode2Icon sx={{ fontSize: 64, color: '#94A3B8' }} />
                                        )}
                                    </Box>

                                    <Box>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.75 }}>
                                            <TwoWheelerIcon sx={{ color: '#F59E0B', fontSize: 20 }} />
                                            <Typography variant="h6" sx={{ fontWeight: 900, color: textPrimary }}>
                                                {vehicleName}
                                            </Typography>
                                        </Box>
                                        {isGroupBooking && bookingItems.length > 0 ? (
                                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mb: 1.5 }}>
                                                {bookingItems.map((unit) => (
                                                    <Chip
                                                        key={unit.id || unit.bike_id}
                                                        label={`${unit.brand || ''} ${unit.model_name || 'Bike'} · ${unit.registration_number || 'RTO Verified'}`.trim()}
                                                        size="small"
                                                        sx={{ fontWeight: 800 }}
                                                    />
                                                ))}
                                            </Box>
                                        ) : (
                                            <Chip label={regNumber} size="small" sx={{ fontWeight: 800, mb: 1.5 }} />
                                        )}
                                        <Typography variant="body2" sx={{ color: textSecondary }}>
                                            Show this QR code at <strong>{booking.pickup_location_details ? `${booking.pickup_point?.name || pickupCity} (${booking.pickup_location_details})` : (booking.pickup_point?.name || pickupStore.name || pickupCity)}</strong> for instant key handover.
                                            {' '}
                                            <a href={directionsUrl} target="_blank" rel="noreferrer" className="underline font-bold text-teal-600 dark:text-sky-400">
                                                Open in Google Maps ↗
                                            </a>
                                        </Typography>
                                        <Typography variant="caption" sx={{ display: 'block', mt: 0.75, fontWeight: 700, color: '#059669' }}>
                                            {dlPickupInstruction}
                                        </Typography>
                                        <InstallAppButton variant="qr-pass" />
                                    </Box>
                                </Box>

                                <Divider sx={{ my: 2.5, borderColor: borderCol }} />

                                {/* Side-by-side Pickup & Return Hub Schedules */}
                                <Grid container spacing={2.5}>
                                    <Grid size={{ xs: 6 }}>
                                        <Box sx={{ p: 2, borderRadius: 2.5, bgcolor: subtleBg, border: 1, borderColor: borderCol, height: '100%' }}>
                                            <Typography variant="caption" sx={{ fontWeight: 850, color: '#059669', textTransform: 'uppercase' }}>
                                                Pickup
                                            </Typography>
                                            <Typography variant="body2" sx={{ fontWeight: 850, color: textPrimary, mt: 0.5 }}>
                                                {pickupStore.name || pickupCity}
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: textSecondary, display: 'block', mb: 1 }}>
                                                {formatShortDay(booking.start_date)} at {pickupTime}
                                            </Typography>
                                            <Button
                                                component="a"
                                                href={directionsUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                                size="small"
                                                startIcon={<DirectionsIcon fontSize="small" />}
                                                sx={{ px: 0, textTransform: 'none', fontWeight: 800, fontSize: '0.78rem' }}
                                            >
                                                Get Directions ↗
                                            </Button>
                                        </Box>
                                    </Grid>
                                    <Grid size={{ xs: 6 }}>
                                        <Box sx={{ p: 2, borderRadius: 2.5, bgcolor: subtleBg, border: 1, borderColor: borderCol, height: '100%' }}>
                                            <Typography variant="caption" sx={{ fontWeight: 850, color: '#D97706', textTransform: 'uppercase' }}>
                                                Return
                                            </Typography>
                                            <Typography variant="body2" sx={{ fontWeight: 850, color: textPrimary, mt: 0.5 }}>
                                                {returnStore.name || pickupStore.name || pickupCity}
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: textSecondary, display: 'block' }}>
                                                {formatShortDay(booking.end_date)} at {returnTime}
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: textSecondary, display: 'block', mt: 0.5, fontWeight: 700 }}>
                                                Duration: {days} Day{days > 1 ? 's' : ''} ({rentalSlot.durationLabel})
                                            </Typography>
                                        </Box>
                                    </Grid>
                                </Grid>
                            </Paper>
                        </Grid>

                        {/* Right Column (5 cols): Clean Payment Summary */}
                        <Grid size={{ xs: 12, md: 5 }}>
                            <Paper
                                elevation={0}
                                sx={{
                                    p: 3.5,
                                    borderRadius: 4,
                                    bgcolor: surfaceBg,
                                    border: 1,
                                    borderColor: borderCol,
                                }}
                            >
                                <Typography variant="subtitle1" sx={{ fontWeight: 900, color: textPrimary, mb: 2 }}>
                                    Payment Summary
                                </Typography>

                                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <Typography variant="body2" sx={{ color: textSecondary }}>
                                            Total Fare (Incl. all taxes)
                                        </Typography>
                                        <Typography variant="h6" sx={{ fontWeight: 900, color: textPrimary }}>
                                            {formatInr(totalAmount)}
                                        </Typography>
                                    </Box>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <Typography variant="body2" sx={{ color: textSecondary }}>
                                            Paid Online
                                        </Typography>
                                        <Typography variant="body1" sx={{ fontWeight: 850, color: '#10B981' }}>
                                            {formatInr(paidAmount)}
                                        </Typography>
                                    </Box>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <Typography variant="body2" sx={{ color: textSecondary }}>
                                            Balance Due at Pickup
                                        </Typography>
                                        <Typography variant="body1" sx={{ fontWeight: 850, color: '#F59E0B' }}>
                                            {formatInr(balanceDue)}
                                        </Typography>
                                    </Box>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <Typography variant="body2" sx={{ color: textSecondary }}>
                                            Security Deposit
                                        </Typography>
                                        <Typography variant="body2" sx={{ fontWeight: 800, color: '#10B981' }}>
                                            {depositAmount > 0 ? formatInr(depositAmount) : '₹0'}
                                        </Typography>
                                    </Box>
                                </Box>

                                <Divider sx={{ my: 2, borderColor: borderCol }} />

                                {/* Collapsible GST Tax Breakup */}
                                <Button
                                    size="small"
                                    onClick={() => setShowDesktopTax((v) => !v)}
                                    endIcon={<ExpandMoreIcon sx={{ transform: showDesktopTax ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />}
                                    sx={{ px: 0, textTransform: 'none', fontWeight: 800, fontSize: '0.82rem' }}
                                >
                                    GST Tax Breakup (SAC {gst?.sac_code || '9973'})
                                </Button>
                                <Collapse in={showDesktopTax}>
                                    <Box sx={{ pt: 1.25, display: 'flex', flexDirection: 'column', gap: 0.75 }}>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <Typography variant="caption" sx={{ color: textSecondary }}>Taxable Base</Typography>
                                            <Typography variant="caption" sx={{ fontWeight: 700, color: textPrimary }}>{formatInr(taxableAmount)}</Typography>
                                        </Box>
                                        {hasConfiguredGst && (
                                            <>
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                    <Typography variant="caption" sx={{ color: textSecondary }}>CGST ({halfGstRate}%)</Typography>
                                                    <Typography variant="caption" sx={{ fontWeight: 700, color: '#10B981' }}>{formatInr(cgstAmount)}</Typography>
                                                </Box>
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                    <Typography variant="caption" sx={{ color: textSecondary }}>SGST ({halfGstRate}%)</Typography>
                                                    <Typography variant="caption" sx={{ fontWeight: 700, color: '#10B981' }}>{formatInr(sgstAmount)}</Typography>
                                                </Box>
                                            </>
                                        )}
                                        {billing?.name && (
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <Typography variant="caption" sx={{ color: textSecondary }}>Billed To</Typography>
                                                <Typography variant="caption" sx={{ fontWeight: 700, color: textPrimary }}>{billing.name}</Typography>
                                            </Box>
                                        )}
                                    </Box>
                                </Collapse>

                                <Divider sx={{ my: 2, borderColor: borderCol }} />

                                <Box sx={{ mb: 1.5, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                                    <SharePassButton
                                        fullWidth
                                        bookingReference={booking.booking_reference}
                                        vehicleOrServiceName={vehicleName}
                                        pickupDateTime={`${formatShortDay(booking.start_date)} ${pickupTime}`}
                                        hubLocation={booking.pickup_location_details ? `${booking.pickup_point?.name || pickupStore.name || pickupCity}: ${booking.pickup_location_details}` : (booking.pickup_point?.name || pickupStore.name || pickupCity)}
                                        mapsUrl={directionsUrl}
                                    />
                                    <AddToCalendarButton
                                        fullWidth
                                        bookingReference={booking.booking_reference}
                                        vehicleOrServiceName={vehicleName}
                                        startDate={booking.start_date}
                                        pickupTime={pickupTime}
                                        endDate={booking.end_date}
                                        returnTime={returnTime}
                                        hubLocation={booking.pickup_location_details ? `${booking.pickup_point?.name || pickupStore.name || pickupCity}: ${booking.pickup_location_details}` : (booking.pickup_point?.name || pickupStore.name || pickupCity)}
                                    />
                                </Box>

                                <Button
                                    component="a"
                                    href={sharePassWhatsappUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    fullWidth
                                    variant="contained"
                                    startIcon={<WhatsAppIcon />}
                                    sx={{
                                        mb: 1.5,
                                        borderRadius: 2.5,
                                        textTransform: 'none',
                                        fontWeight: 800,
                                        bgcolor: '#059669',
                                        color: '#FFFFFF',
                                        '&:hover': { bgcolor: '#047857' },
                                    }}
                                >
                                    Share Pass on WhatsApp
                                </Button>

                                <Button
                                    component="a"
                                    href={whatsappUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    fullWidth
                                    variant="outlined"
                                    startIcon={<WhatsAppIcon sx={{ color: '#10B981 !important' }} />}
                                    sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 800, color: '#10B981', borderColor: isDark ? 'rgba(16,185,129,0.3)' : '#A7F3D0' }}
                                >
                                    WhatsApp Hub Support
                                </Button>
                            </Paper>
                        </Grid>
                    </Grid>
                </Container>
            </Box>
        </AppLayout>
    );
}
