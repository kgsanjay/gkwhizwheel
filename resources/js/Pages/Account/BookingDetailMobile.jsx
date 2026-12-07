import React, { useState, useEffect } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AppLayout from '../../Layouts/MobileAppLayout';
import apiClient from '../../api/client';
import OfflinePassStatus from '../../Components/Account/OfflinePassStatus';
import SharePassButton from '@/Components/Common/SharePassButton';
import AddToCalendarButton from '@/Components/Common/AddToCalendarButton';
import SendReviewLinkButton from '@/Components/Common/SendReviewLinkButton';
import InstallAppButton from '@/Components/InstallAppButton';
import {
    Box,
    Typography,
    Grid,
    Card,
    CardContent,
    Button,
    Chip,
    Divider,
    Paper,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableRow,
    Alert,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    CircularProgress,
    IconButton,
    Container,
    Rating,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import DescriptionIcon from '@mui/icons-material/Description';
import CancelIcon from '@mui/icons-material/Cancel';
import UpdateIcon from '@mui/icons-material/Update';
import CloseIcon from '@mui/icons-material/Close';
import DirectionsIcon from '@mui/icons-material/Directions';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import PhoneIcon from '@mui/icons-material/Phone';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PrintIcon from '@mui/icons-material/Print';
import DownloadIcon from '@mui/icons-material/Download';
import StarIcon from '@mui/icons-material/Star';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { useColorMode } from '../../theme/ColorModeContext';
import { computeRentalSlot } from '../../utils/rentalSlot';

const formatStoreAddr = (store) => {
    const addr = store?.address_line || '';
    const city = store?.city || '';
    if (!addr) return city || 'Honnavar, Karnataka';
    if (!city || addr.toLowerCase().includes(city.toLowerCase())) return addr;
    return `${addr}, ${city}`;
};

const formatInr = (value) =>
    `₹${Number(value || 0).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

export default function AccountBookingDetail({ booking, qrDataUri }) {
    const { mode } = useColorMode();
    const isDark = mode === 'dark';
    const { flash = {} } = usePage().props;

    const [bikeDocs, setBikeDocs] = useState([]);
    const [docsLoading, setDocsLoading] = useState(false);
    const [docsError, setDocsError] = useState(null);

    // Online payment (resume hold or pay remaining balance) state
    const [payLoading, setPayLoading] = useState(false);
    const [payError, setPayError] = useState('');

    // Cancel modal state
    const [cancelModalOpen, setCancelModalOpen] = useState(false);
    const [cancelReason, setCancelReason] = useState('');
    const [cancelLoading, setCancelLoading] = useState(false);
    const [cancelError, setCancelError] = useState('');

    // Extend modal state
    const [extendModalOpen, setExtendModalOpen] = useState(false);
    const [newEndDate, setNewEndDate] = useState(booking.end_date || '');
    const [newReturnTime, setNewReturnTime] = useState(booking.price_breakdown_json?.return_time || '18:00');
    const [extendLoading, setExtendLoading] = useState(false);
    const [extendError, setExtendError] = useState('');
    const [extendSuccessPayPrompt, setExtendSuccessPayPrompt] = useState(false);

    // Review modal state
    const [reviewModalOpen, setReviewModalOpen] = useState(false);
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState('');
    const [reviewLoading, setReviewLoading] = useState(false);
    const [reviewError, setReviewError] = useState('');

    const bike = booking.bike || {};
    const pickupStore = booking.pickup_store || {};
    const returnStore = booking.return_store || {};
    const isOneWay = pickupStore.id !== returnStore.id;
    const addons = booking.addons || [];
    const payments = booking.payments || [];
    const refunds = booking.refunds || [];

    const activeStatuses = ['held', 'pending_payment', 'confirmed', 'handed_over'];
    const isActive = activeStatuses.includes(booking.status);
    const isConfirmed = ['confirmed', 'handed_over', 'returned', 'completed'].includes(booking.status);
    const isAwaitingPayment = ['held', 'pending_payment'].includes(booking.status);
    const canCancel = ['held', 'pending_payment', 'confirmed'].includes(booking.status);
    const canExtend = ['confirmed', 'handed_over'].includes(booking.status);
    const isCompleted = ['returned', 'completed'].includes(booking.status);
    const hasReview = Boolean(booking.review);

    const breakdown = booking.price_breakdown_json || {};
    const rentalSlot = computeRentalSlot(
        booking.start_date,
        booking.end_date,
        breakdown.pickup_time || '09:00',
        breakdown.return_time || '08:00'
    );
    const gst = booking.bike_gst || breakdown.bike_gst || null;
    const hasConfiguredGst = gst?.status === 'configured';
    const gstRate = Number(gst?.gst_rate_percent || 18);
    const totalAmount = Number(booking.total_amount || 0);
    const paidAmount = Number(booking.paid_amount || 0);
    const balanceDue = Number(booking.balance_due ?? Math.max(0, totalAmount - paidAmount));
    const checkoutAmount = Number(booking.checkout_amount || breakdown.checkout_amount || Math.min(totalAmount, 100));
    const canPayRemaining = ['confirmed', 'handed_over'].includes(booking.status) && balanceDue > 0;

    const handlePayOnline = async (option = 'balance') => {
        setPayLoading(true);
        setPayError('');
        try {
            const res = await window.axios.post(`/account/bookings/${booking.id}/pay`, {
                payment_option: option,
            });
            const redirectUrl = res.data?.data?.redirect_url;
            if (redirectUrl && redirectUrl !== '#') {
                window.location.href = redirectUrl;
                return;
            }
            setPayError('Payment gateway did not return a checkout link. Please try again.');
        } catch (err) {
            setPayError(
                err?.response?.data?.message
                    || Object.values(err?.response?.data?.errors || {})[0]?.[0]
                    || 'Could not initiate PhonePe payment. Please try again.'
            );
        } finally {
            setPayLoading(false);
        }
    };

    // Fetch legal bike documents per Section 5
    useEffect(() => {
        if (!isActive) return;
        setDocsLoading(true);
        apiClient
            .get(`/bookings/${booking.id}/documents`)
            .then((res) => {
                setBikeDocs(res.data?.documents || []);
            })
            .catch((err) => {
                setDocsError(err.message || 'Unable to retrieve bike legal documents.');
            })
            .finally(() => {
                setDocsLoading(false);
            });
    }, [booking.id, booking.status]);

    // Handle cancel submission
    const handleCancelSubmit = (e) => {
        e.preventDefault();
        setCancelLoading(true);
        setCancelError('');

        router.post(`/account/bookings/${booking.id}/cancel`, {
            reason: cancelReason || 'Customer requested cancellation from account portal',
        }, {
            onSuccess: () => {
                setCancelModalOpen(false);
            },
            onError: (errors) => {
                setCancelError(errors?.booking || Object.values(errors || {})[0] || 'Cancellation failed. Please contact support.');
            },
            onFinish: () => {
                setCancelLoading(false);
            },
        });
    };

    // Handle extension submission
    const handleExtendSubmit = (e) => {
        e.preventDefault();
        setExtendLoading(true);
        setExtendError('');
        setExtendSuccessPayPrompt(false);

        router.post(`/account/bookings/${booking.id}/extend`, {
            new_end_date: newEndDate,
            new_return_time: newReturnTime || undefined,
        }, {
            onSuccess: () => {
                setExtendSuccessPayPrompt(true);
            },
            onError: (errors) => {
                setExtendError(errors?.new_end_date || Object.values(errors || {})[0] || 'Unable to extend booking. The bike might be booked on the requested dates.');
            },
            onFinish: () => {
                setExtendLoading(false);
            },
        });
    };

    // Handle review submission
    const handleReviewSubmit = (e) => {
        e.preventDefault();
        setReviewLoading(true);
        setReviewError('');

        router.post(`/account/bookings/${booking.id}/review`, {
            rating,
            comment,
        }, {
            onSuccess: () => {
                setReviewModalOpen(false);
            },
            onError: (errors) => {
                setReviewError(errors?.rating || Object.values(errors || {})[0] || 'Review submission failed.');
            },
            onFinish: () => {
                setReviewLoading(false);
            },
        });
    };

    return (
        <AppLayout>
            <Head title={`Booking #${booking.booking_reference} - GK WhizWheel`} />

            {/* MOBILE BREADCRUMB BAR (< 768px) */}
            <nav className="md:hidden px-3.5 py-2 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 overflow-x-auto whitespace-nowrap">
                <Link href="/" className="hover:text-slate-800 dark:hover:text-white">Home</Link>
                <span>›</span>
                <Link href="/account" className="hover:text-slate-800 dark:hover:text-white">My Bookings</Link>
                <span>›</span>
                <span className="font-semibold text-slate-900 dark:text-white">#{booking.booking_reference}</span>
            </nav>

            <Container maxWidth="lg" sx={{ pt: { xs: 2.5, sm: 5 }, pb: { xs: 14, sm: 6 } }}>
                {flash?.success && (
                    <Alert severity="success" sx={{ mb: 2.5, borderRadius: 2.5, fontWeight: 650 }}>
                        {flash.success}
                    </Alert>
                )}
                {flash?.status && (
                    <Alert severity="info" sx={{ mb: 2.5, borderRadius: 2.5, fontWeight: 650 }}>
                        {flash.status}
                    </Alert>
                )}
                {payError && (
                    <Alert severity="error" onClose={() => setPayError('')} sx={{ mb: 2.5, borderRadius: 2.5, fontWeight: 650 }}>
                        {payError}
                    </Alert>
                )}

                {/* Back Bar & Quick Actions */}
                <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                    <Button
                        component={Link}
                        href="/account"
                        startIcon={<ArrowBackIcon />}
                        sx={{
                            color: isDark ? '#94A3B8' : '#64748B',
                            fontWeight: 600,
                            textTransform: 'none',
                            '&:hover': { color: isDark ? '#F8FAFC' : '#0F172A' },
                        }}
                    >
                        Back to My Bookings
                    </Button>

                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
                        {isAwaitingPayment && (
                            <Button
                                variant="contained"
                                size="small"
                                disabled={payLoading}
                                onClick={() => handlePayOnline(breakdown.checkout_payment_option || 'advance')}
                                startIcon={payLoading ? <CircularProgress size={15} color="inherit" /> : <AccountBalanceWalletIcon />}
                                sx={{
                                    fontWeight: 800,
                                    textTransform: 'none',
                                    borderRadius: 2,
                                    bgcolor: '#D97706',
                                    color: '#FFFFFF',
                                    '&:hover': { bgcolor: '#B45309' },
                                }}
                            >
                                {payLoading ? 'Opening PhonePe…' : `Complete Payment (${formatInr(checkoutAmount)})`}
                            </Button>
                        )}
                        {canPayRemaining && (
                            <Button
                                variant="contained"
                                size="small"
                                disabled={payLoading}
                                onClick={() => handlePayOnline('balance')}
                                startIcon={payLoading ? <CircularProgress size={15} color="inherit" /> : <AccountBalanceWalletIcon />}
                                sx={{
                                    fontWeight: 800,
                                    textTransform: 'none',
                                    borderRadius: 2,
                                    bgcolor: '#10B981',
                                    color: '#FFFFFF',
                                    '&:hover': { bgcolor: '#059669' },
                                }}
                            >
                                {payLoading ? 'Opening PhonePe…' : `Pay Balance (${formatInr(balanceDue)})`}
                            </Button>
                        )}
                        {isConfirmed && (
                            <>
                                <Button
                                    component="a"
                                    href={`/bookings/${booking.id}/print?autoprint=1`}
                                    target="_blank"
                                    variant="outlined"
                                    size="small"
                                    startIcon={<PrintIcon />}
                                    sx={{ fontWeight: 700, textTransform: 'none', borderRadius: 2 }}
                                >
                                    Print Pass
                                </Button>
                                <Button
                                    component="a"
                                    href={`/bookings/${booking.id}/voucher`}
                                    target="_blank"
                                    variant="contained"
                                    size="small"
                                    startIcon={<DownloadIcon />}
                                    sx={{
                                        fontWeight: 800,
                                        textTransform: 'none',
                                        borderRadius: 2,
                                        bgcolor: isDark ? '#38BDF8' : '#0F172A',
                                        color: isDark ? '#0F172A' : '#FFFFFF',
                                        '&:hover': { bgcolor: isDark ? '#7DD3FC' : '#1E293B' },
                                    }}
                                >
                                    Rental Voucher (PDF)
                                </Button>
                                <Button
                                    component="a"
                                    href={`/bookings/${booking.id}/billing-statement`}
                                    variant="outlined"
                                    size="small"
                                    startIcon={<ReceiptLongIcon />}
                                    sx={{ fontWeight: 700, textTransform: 'none', borderRadius: 2 }}
                                >
                                    Billing Statement (PDF)
                                </Button>
                            </>
                        )}
                        {canExtend && (
                            <Button
                                variant="outlined"
                                color="secondary"
                                startIcon={<UpdateIcon />}
                                onClick={() => {
                                    setExtendError('');
                                    setExtendSuccessPayPrompt(false);
                                    setNewEndDate(booking.end_date || '');
                                    setExtendModalOpen(true);
                                }}
                                sx={{ fontWeight: 700 }}
                            >
                                Extend Return Time
                            </Button>
                        )}
                        {canCancel && (
                            <Button
                                variant="outlined"
                                color="error"
                                startIcon={<CancelIcon />}
                                onClick={() => setCancelModalOpen(true)}
                                sx={{ fontWeight: 600 }}
                            >
                                Cancel Booking
                            </Button>
                        )}
                        {isCompleted && (
                            <SendReviewLinkButton
                                variant="customer"
                                branchName={pickupStore.name || 'Honnavar Hub'}
                                reviewUrl={pickupStore.google_review_url || ''}
                            />
                        )}
                        {isCompleted && !hasReview && (
                            <Button
                                variant="contained"
                                size="small"
                                startIcon={<StarIcon sx={{ color: '#F59E0B' }} />}
                                onClick={() => setReviewModalOpen(true)}
                                sx={{
                                    fontWeight: 800,
                                    textTransform: 'none',
                                    borderRadius: 2,
                                    bgcolor: '#F59E0B',
                                    color: '#0F172A',
                                    '&:hover': { bgcolor: '#D97706' },
                                }}
                            >
                                Rate & Review Trip
                            </Button>
                        )}
                        {isConfirmed && (
                            <Button
                                component="a"
                                href={`/bookings/${booking.booking_reference}/receipt`}
                                variant="outlined"
                                size="small"
                                startIcon={<ReceiptLongIcon />}
                                sx={{ fontWeight: 700, textTransform: 'none', borderRadius: 2 }}
                            >
                                Receipt / Bill
                            </Button>
                        )}
                        {isCompleted && hasReview && (
                            <Chip
                                icon={<StarIcon sx={{ color: '#F59E0B !important', fontSize: 16 }} />}
                                label={`Trip Rated ${booking.review.rating}/5`}
                                sx={{
                                    fontWeight: 800,
                                    bgcolor: 'rgba(245, 158, 11, 0.15)',
                                    color: '#F59E0B',
                                    border: '1px solid rgba(245, 158, 11, 0.3)',
                                }}
                            />
                        )}
                    </Box>
                </Box>

                {/* Top Status Header */}
                <Paper
                    elevation={0}
                    sx={{
                        p: { xs: 2.5, sm: 3.5 },
                        mb: 4,
                        bgcolor: isDark ? 'rgba(15, 23, 42, 0.75)' : '#FFFFFF',
                        backdropFilter: 'blur(16px)',
                        border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E2E8F0',
                        borderRadius: 3,
                    }}
                >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                        <Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
                                <Typography variant="h5" sx={{ fontWeight: 800, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                    Booking #{booking.booking_reference}
                                </Typography>
                                <Chip
                                    label={booking.status?.toUpperCase()}
                                    color={
                                        booking.status === 'confirmed' || booking.status === 'handed_over'
                                            ? 'success'
                                            : booking.status === 'cancelled'
                                            ? 'error'
                                            : 'default'
                                    }
                                    sx={{ fontWeight: 700 }}
                                />
                            </Box>
                            <Typography variant="body2" sx={{ color: isDark ? '#94A3B8' : '#64748B' }}>
                                Reserved on {booking.start_date} • {booking.channel?.toUpperCase()} Channel
                            </Typography>
                        </Box>

                        <Box sx={{ textAlign: { xs: 'left', sm: 'right' } }}>
                            <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B', display: 'block' }}>
                                Total Charged
                            </Typography>
                            <Typography variant="h4" sx={{ fontWeight: 800, color: '#F59E0B' }}>
                                ₹{Number(booking.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </Typography>
                        </Box>
                    </Box>
                </Paper>

                {/* Express Hub Check-In QR Pass (Confirmed Bookings) */}
                {isConfirmed && (booking.qr_data_uri || qrDataUri) && (
                    <>
                        <OfflinePassStatus mode="banner" />
                        <Paper
                        elevation={0}
                        sx={{
                            p: { xs: 2.5, sm: 3 },
                            mb: 4,
                            bgcolor: isDark ? 'rgba(15, 23, 42, 0.85)' : '#FFFFFF',
                            border: '2px dashed #0F766E',
                            borderRadius: 4,
                            boxShadow: '0 10px 25px -5px rgba(15, 118, 110, 0.08)',
                        }}
                    >
                        <Grid container spacing={3} alignItems="center">
                            <Grid size={{ xs: 12, sm: 4, md: 3 }} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                <Box
                                    sx={{
                                        p: 1.5,
                                        bgcolor: '#FFFFFF',
                                        borderRadius: 3,
                                        boxShadow: '0 4px 14px rgba(0,0,0,0.08)',
                                        border: '1px solid #CBD5E1',
                                        textAlign: 'center',
                                    }}
                                >
                                    <img
                                        src={booking.qr_data_uri || qrDataUri}
                                        alt={`Express Hub Check-In QR for ${booking.booking_reference}`}
                                        style={{
                                            width: 140,
                                            height: 140,
                                            display: 'block',
                                            margin: '0 auto',
                                        }}
                                    />
                                    <Typography
                                        variant="caption"
                                        sx={{
                                            display: 'block',
                                            mt: 0.5,
                                            fontFamily: 'monospace',
                                            fontWeight: 800,
                                            color: '#0F172A',
                                            letterSpacing: 0.5,
                                        }}
                                    >
                                        #{booking.booking_reference}
                                    </Typography>
                                </Box>
                                <InstallAppButton variant="qr-pass" />
                            </Grid>
                            <Grid size={{ xs: 12, sm: 8, md: 9 }} sx={{ textAlign: { xs: 'center', sm: 'left' } }}>
                                <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: { xs: 'center', sm: 'flex-start' }, gap: 1, mb: 1 }}>
                                    <Box
                                        sx={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: 1,
                                            px: 1.5,
                                            py: 0.5,
                                            bgcolor: isDark ? 'rgba(16, 185, 129, 0.14)' : '#ECFDF5',
                                            color: isDark ? '#34D399' : '#065F46',
                                            border: isDark ? '1px solid rgba(16, 185, 129, 0.3)' : 'none',
                                            borderRadius: 2,
                                        }}
                                    >
                                        <CheckCircleIcon sx={{ fontSize: 18 }} />
                                        <Typography variant="caption" sx={{ fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                                            Express Hub Check-In Pass
                                        </Typography>
                                    </Box>
                                    <OfflinePassStatus mode="badge" />
                                </Box>
                                <Typography variant="h5" sx={{ fontWeight: 800, color: isDark ? '#FFFFFF' : '#0F172A', mb: 0.5 }}>
                                    Instant Vehicle Handover Pass
                                </Typography>
                                <Typography variant="body2" sx={{ color: isDark ? '#94A3B8' : '#64748B', mb: 2, maxWidth: 520 }}>
                                    Present this QR code directly on your mobile screen to our ground executive at <strong>{pickupStore.name || 'Palya Main Rd Hub'}</strong> for instant key & helmet handover. <strong>No need to download or print anything!</strong>
                                </Typography>
                                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', justifyContent: { xs: 'center', sm: 'flex-start' } }}>
                                    <Chip
                                        size="small"
                                        icon={<TwoWheelerIcon sx={{ fontSize: '16px !important' }} />}
                                        label={`${bike.brand || ''} ${bike.model_name || 'Scooter'}`}
                                        sx={{ fontWeight: 600 }}
                                    />
                                    <Chip
                                        size="small"
                                        icon={<LocationOnIcon sx={{ fontSize: '16px !important' }} />}
                                        label={
                                            booking.pickup_location_details
                                                ? `${booking.pickup_point?.name || pickupStore.name || 'Pickup'}: ${booking.pickup_location_details}`
                                                : (booking.pickup_point?.name || pickupStore.name || 'Honnavar Hub')
                                        }
                                        sx={{ fontWeight: 600 }}
                                    />
                                    <Chip
                                        size="small"
                                        icon={<VerifiedUserIcon sx={{ fontSize: '16px !important' }} />}
                                        color="success"
                                        variant="outlined"
                                        label={booking.physical_dl_verified_at ? 'Physical DL Verified at Hub' : 'Carry original physical Driving Licence for hub verification.'}
                                        sx={{ fontWeight: 700 }}
                                    />
                                </Box>
                                <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', mt: 2, justifyContent: { xs: 'center', sm: 'flex-start' } }}>
                                    <Button
                                        component="a"
                                        href={
                                            booking.custom_pickup_maps_url
                                                ? booking.custom_pickup_maps_url
                                                : booking.pickup_point?.google_maps_url
                                                    ? booking.pickup_point.google_maps_url
                                                : pickupStore.google_maps_url
                                                    ? pickupStore.google_maps_url
                                                    : pickupStore.latitude && pickupStore.longitude
                                                        ? `https://www.google.com/maps/dir/?api=1&destination=${pickupStore.latitude},${pickupStore.longitude}`
                                                        : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(pickupStore.address || pickupStore.name || 'GK WhizWheel Honnavar')}`
                                        }
                                        target="_blank"
                                        rel="noreferrer"
                                        size="small"
                                        variant="outlined"
                                        startIcon={<DirectionsIcon fontSize="small" />}
                                        sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 800 }}
                                    >
                                        Directions ↗
                                    </Button>
                                    <SharePassButton
                                        bookingReference={booking.booking_reference}
                                        vehicleOrServiceName={`${bike.brand || ''} ${bike.model_name || 'Rental Bike'}`.trim()}
                                        pickupDateTime={`${booking.start_date} ${breakdown.pickup_time || '09:00'}`}
                                        hubLocation={
                                            booking.pickup_location_details
                                                ? `${booking.pickup_point?.name || pickupStore.name || 'Pickup'}: ${booking.pickup_location_details}`
                                                : (booking.pickup_point?.name || pickupStore.name || 'Honnavar Hub')
                                        }
                                        mapsUrl={
                                            booking.pickup_point?.google_maps_url
                                                ? booking.pickup_point.google_maps_url
                                                : pickupStore.google_maps_url
                                                    ? pickupStore.google_maps_url
                                                    : pickupStore.latitude && pickupStore.longitude
                                                        ? `https://www.google.com/maps/dir/?api=1&destination=${pickupStore.latitude},${pickupStore.longitude}`
                                                        : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(pickupStore.address || pickupStore.name || 'GK WhizWheel Honnavar')}`
                                        }
                                    />
                                    <AddToCalendarButton
                                        bookingReference={booking.booking_reference}
                                        vehicleOrServiceName={`${bike.brand || ''} ${bike.model_name || 'Rental Bike'}`.trim()}
                                        startDate={booking.start_date}
                                        pickupTime={breakdown.pickup_time || '09:00'}
                                        endDate={booking.end_date}
                                        returnTime={breakdown.return_time || '08:00'}
                                        hubLocation={
                                            booking.pickup_location_details
                                                ? `${booking.pickup_point?.name || pickupStore.name || 'Pickup'}: ${booking.pickup_location_details}`
                                                : (booking.pickup_point?.name || pickupStore.name || 'Honnavar Hub')
                                        }
                                    />
                                    <Button
                                        component="a"
                                        href={`https://wa.me/?text=${encodeURIComponent([
                                            'GK WhizWheel Digital Hub Pickup Pass',
                                            `Booking Ref: #${booking.booking_reference}`,
                                            `Vehicle: ${bike.brand || ''} ${bike.model_name || 'Bike'}`.trim(),
                                            `Pickup Hub: ${booking.pickup_location_details ? `${booking.pickup_point?.name || pickupStore.name || 'Pickup'}: ${booking.pickup_location_details}` : (booking.pickup_point?.name || pickupStore.name || 'Honnavar Hub')}`,
                                            (booking.pickup_point?.google_maps_url || pickupStore.google_maps_url) ? `Maps: ${booking.pickup_point?.google_maps_url || pickupStore.google_maps_url}` : '',
                                            `Dates: ${booking.start_date} -> ${booking.end_date}`,
                                            'Carry original physical Driving Licence for hub verification.',
                                        ].filter(Boolean).join('\n'))}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        size="small"
                                        variant="contained"
                                        startIcon={<WhatsAppIcon fontSize="small" />}
                                        sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 800, bgcolor: '#059669', color: '#FFFFFF', '&:hover': { bgcolor: '#047857' } }}
                                    >
                                        Share Pass on WhatsApp
                                    </Button>
                                </Box>
                            </Grid>
                        </Grid>
                    </Paper>
                    </>
                )}

                {/* Held / Pending Payment Banner */}
                {isAwaitingPayment && (
                    <Alert
                        severity="warning"
                        sx={{ mb: 4, borderRadius: 3, fontWeight: 600, alignItems: 'center' }}
                        action={
                            <Button
                                variant="contained"
                                size="small"
                                disabled={payLoading}
                                onClick={() => handlePayOnline(breakdown.checkout_payment_option || 'advance')}
                                sx={{
                                    fontWeight: 800,
                                    textTransform: 'none',
                                    bgcolor: '#D97706',
                                    color: '#FFFFFF',
                                    '&:hover': { bgcolor: '#B45309' },
                                }}
                            >
                                {payLoading ? 'Opening…' : `Pay ${formatInr(checkoutAmount)} Now`}
                            </Button>
                        }
                    >
                        Payment was not completed yet (or the payment window was closed). Resume checkout via PhonePe to lock your vehicle and unlock your Express Check-In Pass.
                    </Alert>
                )}

                {/* Remaining Balance Banner for Confirmed Bookings */}
                {canPayRemaining && (
                    <Alert
                        severity="info"
                        icon={<AccountBalanceWalletIcon />}
                        sx={{ mb: 4, borderRadius: 3, fontWeight: 600, alignItems: 'center' }}
                        action={
                            <Button
                                variant="contained"
                                size="small"
                                disabled={payLoading}
                                onClick={() => handlePayOnline('balance')}
                                sx={{
                                    fontWeight: 800,
                                    textTransform: 'none',
                                    bgcolor: '#10B981',
                                    color: '#FFFFFF',
                                    '&:hover': { bgcolor: '#059669' },
                                }}
                            >
                                {payLoading ? 'Opening…' : `Pay ${formatInr(balanceDue)} Online`}
                            </Button>
                        }
                    >
                        You paid <strong>{formatInr(paidAmount)}</strong> online. Remaining balance of <strong>{formatInr(balanceDue)}</strong> can be paid online right now or via UPI/Cash at pickup.
                    </Alert>
                )}

                <Grid container spacing={4}>
                    {/* Left Column: Vehicle, Schedule, and Bike Legal Documents */}
                    <Grid size={{ xs: 12, md: 7 }}>
                        {/* Vehicle Card */}
                        <Card
                            sx={{
                                mb: 4,
                                borderRadius: 3,
                                bgcolor: isDark ? 'rgba(15, 23, 42, 0.75)' : '#FFFFFF',
                                backdropFilter: 'blur(16px)',
                                border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E2E8F0',
                            }}
                        >
                            <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                        Reserved Two-Wheeler
                                    </Typography>
                                    <Chip
                                        size="small"
                                        icon={<AccessTimeIcon sx={{ fontSize: '15px !important', color: isDark ? '#38BDF8 !important' : '#0F766E !important' }} />}
                                        label={rentalSlot.durationLabel}
                                        sx={{
                                            fontWeight: 800,
                                            fontSize: '0.74rem',
                                            bgcolor: isDark ? 'rgba(56, 189, 248, 0.14)' : '#F0FDFA',
                                            color: isDark ? '#38BDF8' : '#0F766E',
                                            border: isDark ? '1px solid rgba(56, 189, 248, 0.3)' : '1px solid #99F6E4',
                                        }}
                                    />
                                </Box>

                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, mb: 2.5 }}>
                                    <Box
                                        sx={{
                                            width: 80,
                                            height: 80,
                                            borderRadius: 2.5,
                                            bgcolor: isDark ? 'rgba(30, 41, 59, 0.8)' : '#0F172A',
                                            color: '#FFFFFF',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            flexShrink: 0,
                                            border: isDark ? '1px solid rgba(245, 158, 11, 0.2)' : 'none',
                                        }}
                                    >
                                        <TwoWheelerIcon sx={{ fontSize: 44, color: '#F59E0B' }} />
                                    </Box>

                                    <Box>
                                        <Typography variant="h5" sx={{ fontWeight: 800, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                            {bike.brand} {bike.model_name}
                                        </Typography>
                                        <Typography variant="body2" sx={{ color: isDark ? '#94A3B8' : '#64748B' }}>
                                            {bike.category?.name || 'Standard'} • {bike.fuel_type?.toUpperCase()} • {bike.transmission?.toUpperCase()}
                                        </Typography>
                                        <Chip
                                            label={bike.registration_number}
                                            size="small"
                                            sx={{
                                                mt: 0.8,
                                                bgcolor: isDark ? 'rgba(30, 41, 59, 0.8)' : '#F1F5F9',
                                                color: isDark ? '#E2E8F0' : '#0F172A',
                                                fontFamily: 'monospace',
                                                fontWeight: 700,
                                                border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : 'none',
                                            }}
                                        />
                                    </Box>
                                </Box>

                                <Divider sx={{ my: 2, borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0' }} />

                                {/* Trip Hubs */}
                                <Grid container spacing={2}>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <Paper
                                            variant="outlined"
                                            sx={{
                                                p: 2,
                                                borderRadius: 2,
                                                bgcolor: isDark ? 'rgba(30, 41, 59, 0.5)' : '#F8FAFC',
                                                borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0',
                                            }}
                                        >
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                                <LocationOnIcon sx={{ color: '#10B981', fontSize: 20 }} />
                                                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                                    Pick-up Store
                                                </Typography>
                                            </Box>
                                            <Typography variant="body2" sx={{ fontWeight: 600, color: isDark ? '#F1F5F9' : '#1E293B' }}>
                                                {pickupStore.name}
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B', display: 'block' }}>
                                                {formatStoreAddr(pickupStore)}
                                            </Typography>
                                            <Typography variant="caption" sx={{ fontWeight: 700, color: isDark ? '#F59E0B' : '#0F172A', display: 'block', mt: 1 }}>
                                                Pickup: {booking.start_date} • {rentalSlot.pickupTime12}
                                            </Typography>
                                        </Paper>
                                    </Grid>

                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <Paper
                                            variant="outlined"
                                            sx={{
                                                p: 2,
                                                borderRadius: 2,
                                                bgcolor: isDark ? 'rgba(30, 41, 59, 0.5)' : '#F8FAFC',
                                                borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0',
                                            }}
                                        >
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                                <LocationOnIcon sx={{ color: '#EA580C', fontSize: 20 }} />
                                                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                                    Drop-off Store {isOneWay && '(One-Way)'}
                                                </Typography>
                                            </Box>
                                            <Typography variant="body2" sx={{ fontWeight: 600, color: isDark ? '#F1F5F9' : '#1E293B' }}>
                                                {returnStore.name}
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B', display: 'block' }}>
                                                {formatStoreAddr(returnStore)}
                                            </Typography>
                                            <Typography variant="caption" sx={{ fontWeight: 700, color: isDark ? '#F59E0B' : '#0F172A', display: 'block', mt: 1 }}>
                                                Drop-off: {booking.end_date} • {rentalSlot.returnTime12}
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: isDark ? '#38BDF8' : '#0F766E', fontWeight: 700, display: 'block', mt: 0.35, fontSize: '0.7rem' }}>
                                                {rentalSlot.slotLabel} (includes 1 hr turnaround buffer)
                                            </Typography>
                                        </Paper>
                                    </Grid>
                                </Grid>
                            </CardContent>
                        </Card>

                        {/* Section 5: Bike Legal Documents Feature */}
                        <Paper
                            elevation={0}
                            sx={{
                                p: { xs: 2.5, sm: 3 },
                                mb: 4,
                                border: '2px solid #F59E0B',
                                borderRadius: 3,
                                bgcolor: isDark ? 'rgba(15, 23, 42, 0.75)' : '#FFFFFF',
                                backdropFilter: 'blur(16px)',
                            }}
                        >
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
                                <DescriptionIcon sx={{ color: '#F59E0B', fontSize: 28 }} />
                                <Box>
                                    <Typography variant="h6" sx={{ fontWeight: 800, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                        Vehicle Legal Documents (Roadside Inspection)
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B' }}>
                                        RC, Insurance, and Emission Certificate for this booked bike per Section 5 requirements.
                                    </Typography>
                                </Box>
                            </Box>

                            {docsLoading && (
                                <Box sx={{ py: 3, textAlign: 'center' }}>
                                    <CircularProgress size={24} color="secondary" />
                                    <Typography variant="caption" sx={{ display: 'block', mt: 1, color: isDark ? '#94A3B8' : '#64748B' }}>
                                        Generating temporary signed document links...
                                    </Typography>
                                </Box>
                            )}

                            {docsError && (
                                <Alert severity="warning" sx={{ my: 1.5 }}>
                                    {docsError}
                                </Alert>
                            )}

                            {!docsLoading && bikeDocs.length === 0 && !docsError && (
                                <Alert severity="info" sx={{ my: 1.5 }}>
                                    Bike documents are active and verified. Staff will provide physical copies during handover.
                                </Alert>
                            )}

                            {!docsLoading && bikeDocs.length > 0 && (
                                <Stack spacing={1.5} sx={{ mt: 2 }}>
                                    {bikeDocs.map((doc) => (
                                        <Paper
                                            key={doc.id}
                                            variant="outlined"
                                            sx={{
                                                p: 2,
                                                borderRadius: 2,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                bgcolor: isDark ? 'rgba(30, 41, 59, 0.5)' : '#F8FAFC',
                                                borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0',
                                            }}
                                        >
                                            <Box>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                    <Typography variant="body2" sx={{ fontWeight: 700, textTransform: 'capitalize', color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                                        {doc.document_type.replace('_', ' ')}
                                                    </Typography>
                                                    {doc.verified && (
                                                        <Chip label="Verified" size="small" color="success" sx={{ height: 20, fontSize: '0.6875rem', fontWeight: 700 }} />
                                                    )}
                                                </Box>
                                                <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B' }}>
                                                    {doc.expiry_date ? `Valid until ${doc.expiry_date}` : 'Standard active certificate'}
                                                </Typography>
                                            </Box>

                                            <Button
                                                component="a"
                                                href={doc.temporary_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                variant="outlined"
                                                size="small"
                                                color="primary"
                                                endIcon={<OpenInNewIcon fontSize="small" />}
                                                sx={{ fontWeight: 600 }}
                                            >
                                                View Document
                                            </Button>
                                        </Paper>
                                    ))}

                                    <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B', display: 'block', mt: 1 }}>
                                        🛡️ <em>Links are cryptographically signed and expire automatically to protect fleet credentials.</em>
                                    </Typography>
                                </Stack>
                            )}
                        </Paper>
                    </Grid>

                    {/* Right Column: Itemized Receipt & Payment History */}
                    <Grid size={{ xs: 12, md: 5 }}>
                        <Card
                            sx={{
                                borderRadius: 3,
                                bgcolor: isDark ? 'rgba(15, 23, 42, 0.75)' : '#FFFFFF',
                                backdropFilter: 'blur(16px)',
                                border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E2E8F0',
                                mb: 3,
                            }}
                        >
                            <Box
                                sx={{
                                    p: 2.5,
                                    bgcolor: isDark ? 'rgba(30, 41, 59, 0.5)' : '#F8FAFC',
                                    borderBottom: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E2E8F0',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 1,
                                }}
                            >
                                <ReceiptLongIcon color="primary" />
                                <Typography variant="h6" sx={{ fontWeight: 800, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                    Itemized Financial Receipt
                                </Typography>
                            </Box>

                            <CardContent sx={{ p: 3 }}>
                                <Table size="small">
                                    <TableBody>
                                        <TableRow>
                                            <TableCell sx={{ color: isDark ? '#94A3B8' : '#64748B', borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9' }}>
                                                Base Rental
                                            </TableCell>
                                            <TableCell align="right" sx={{ fontWeight: 600, color: isDark ? '#F8FAFC' : '#0F172A', borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9' }}>
                                                ₹{Number(booking.base_amount).toFixed(2)}
                                            </TableCell>
                                        </TableRow>

                                        {Number(booking.pricing_adjustments_amount) > 0 && (
                                            <TableRow>
                                                <TableCell sx={{ color: isDark ? '#94A3B8' : '#64748B', borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9' }}>
                                                    Adjustments
                                                </TableCell>
                                                <TableCell align="right" sx={{ fontWeight: 600, color: '#EA580C', borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9' }}>
                                                    + ₹{Number(booking.pricing_adjustments_amount).toFixed(2)}
                                                </TableCell>
                                            </TableRow>
                                        )}

                                        {Number(booking.one_way_fee_amount) > 0 && (
                                            <TableRow>
                                                <TableCell sx={{ color: isDark ? '#94A3B8' : '#64748B', borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9' }}>
                                                    One-Way Store Fee
                                                </TableCell>
                                                <TableCell align="right" sx={{ fontWeight: 600, color: '#EA580C', borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9' }}>
                                                    + ₹{Number(booking.one_way_fee_amount).toFixed(2)}
                                                </TableCell>
                                            </TableRow>
                                        )}

                                        {addons.length > 0 && (
                                            <TableRow>
                                                <TableCell sx={{ color: isDark ? '#94A3B8' : '#64748B', borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9' }}>
                                                    Add-ons ({addons.length})
                                                </TableCell>
                                                <TableCell align="right" sx={{ fontWeight: 600, color: isDark ? '#F8FAFC' : '#0F172A', borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9' }}>
                                                    + ₹{Number(booking.addon_amount).toFixed(2)}
                                                </TableCell>
                                            </TableRow>
                                        )}

                                        {Number(booking.discount_amount) > 0 && (
                                            <TableRow>
                                                <TableCell sx={{ color: '#10B981', borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9' }}>
                                                    Coupon Discount
                                                </TableCell>
                                                <TableCell align="right" sx={{ fontWeight: 700, color: '#10B981', borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9' }}>
                                                    - ₹{Number(booking.discount_amount).toFixed(2)}
                                                </TableCell>
                                            </TableRow>
                                        )}

                                        {hasConfiguredGst && (
                                            <>
                                                <TableRow>
                                                    <TableCell sx={{ color: isDark ? '#94A3B8' : '#64748B', borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9' }}>
                                                        Taxable Base (SAC {booking.sac_code || gst?.sac_code || '9973'})
                                                    </TableCell>
                                                    <TableCell align="right" sx={{ fontWeight: 600, color: isDark ? '#F8FAFC' : '#0F172A', borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9' }}>
                                                        ₹{Number(booking.taxable_amount ?? gst.taxable_amount ?? 0).toFixed(2)}
                                                    </TableCell>
                                                </TableRow>
                                                <TableRow>
                                                    <TableCell sx={{ color: isDark ? '#94A3B8' : '#64748B', borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9' }}>
                                                        Included GST ({gstRate}% — CGST {gstRate / 2}% + SGST {gstRate / 2}%)
                                                    </TableCell>
                                                    <TableCell align="right" sx={{ fontWeight: 600, color: isDark ? '#F8FAFC' : '#0F172A', borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9' }}>
                                                        {gst.price_mode === 'inclusive' ? '' : '+ '}₹{Number(booking.tax_amount ?? gst.gst_amount ?? 0).toFixed(2)}
                                                    </TableCell>
                                                </TableRow>
                                            </>
                                        )}

                                        <TableRow>
                                            <TableCell sx={{ color: Number(booking.deposit_amount || 0) > 0 ? (isDark ? '#94A3B8' : '#64748B') : '#10B981', borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9' }}>
                                                {Number(booking.deposit_amount || 0) > 0 ? 'Refundable Deposit' : 'Security Deposit (Waived)'}
                                            </TableCell>
                                            <TableCell align="right" sx={{ fontWeight: 600, color: Number(booking.deposit_amount || 0) > 0 ? (isDark ? '#F8FAFC' : '#0F172A') : '#10B981', borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9' }}>
                                                ₹{Number(booking.deposit_amount || 0).toFixed(2)}
                                            </TableCell>
                                        </TableRow>

                                        <TableRow>
                                            <TableCell sx={{ fontWeight: 800, color: isDark ? '#F8FAFC' : '#0F172A', fontSize: '0.95rem', pt: 1.75, borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : '#E2E8F0' }}>
                                                Total Rental {hasConfiguredGst ? `(Incl. ${gstRate}% GST)` : ''}
                                            </TableCell>
                                            <TableCell align="right" sx={{ fontWeight: 900, color: isDark ? '#F8FAFC' : '#0F172A', fontSize: '1.1rem', pt: 1.75, borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : '#E2E8F0' }}>
                                                {formatInr(totalAmount)}
                                            </TableCell>
                                        </TableRow>

                                        <TableRow>
                                            <TableCell sx={{ fontWeight: 700, color: '#10B981', borderColor: 'transparent' }}>
                                                Paid Online
                                            </TableCell>
                                            <TableCell align="right" sx={{ fontWeight: 800, color: '#10B981', borderColor: 'transparent' }}>
                                                - {formatInr(paidAmount)}
                                            </TableCell>
                                        </TableRow>
                                    </TableBody>
                                </Table>

                                {/* Balance Due & Quick Online Settlement Box */}
                                <Box
                                    sx={{
                                        mt: 1.5,
                                        p: 2,
                                        borderRadius: 2.5,
                                        bgcolor: balanceDue > 0
                                            ? (isDark ? 'rgba(245, 158, 11, 0.12)' : '#FFFBEB')
                                            : (isDark ? 'rgba(16, 185, 129, 0.12)' : '#ECFDF5'),
                                        border: 1,
                                        borderColor: balanceDue > 0
                                            ? (isDark ? 'rgba(245, 158, 11, 0.3)' : '#FDE68A')
                                            : (isDark ? 'rgba(16, 185, 129, 0.3)' : '#A7F3D0'),
                                    }}
                                >
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                                        <Box>
                                            <Typography
                                                variant="subtitle2"
                                                sx={{
                                                    fontWeight: 850,
                                                    color: balanceDue > 0 ? (isDark ? '#FBBF24' : '#B45309') : (isDark ? '#34D399' : '#065F46'),
                                                }}
                                            >
                                                {balanceDue > 0 ? 'Remaining Balance' : 'Paid in Full'}
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B' }}>
                                                {balanceDue > 0 ? 'Pay online now or at hub handover' : 'No rental balance due at pickup'}
                                            </Typography>
                                        </Box>
                                        <Typography
                                            variant="h5"
                                            sx={{ fontWeight: 900, color: balanceDue > 0 ? '#F59E0B' : '#10B981' }}
                                        >
                                            {formatInr(balanceDue)}
                                        </Typography>
                                    </Box>
                                    {(isAwaitingPayment || canPayRemaining) && (
                                        <Button
                                            fullWidth
                                            variant="contained"
                                            size="medium"
                                            disabled={payLoading}
                                            onClick={() => handlePayOnline(isAwaitingPayment ? (breakdown.checkout_payment_option || 'advance') : 'balance')}
                                            startIcon={payLoading ? <CircularProgress size={16} color="inherit" /> : <AccountBalanceWalletIcon />}
                                            sx={{
                                                mt: 1.5,
                                                fontWeight: 800,
                                                textTransform: 'none',
                                                borderRadius: 2,
                                                bgcolor: isAwaitingPayment ? '#D97706' : '#10B981',
                                                color: '#FFFFFF',
                                                '&:hover': { bgcolor: isAwaitingPayment ? '#B45309' : '#059669' },
                                            }}
                                        >
                                            {payLoading
                                                ? 'Connecting to PhonePe…'
                                                : isAwaitingPayment
                                                    ? `Complete Payment via PhonePe (${formatInr(checkoutAmount)})`
                                                    : `Pay Remaining ${formatInr(balanceDue)} via PhonePe`}
                                        </Button>
                                    )}
                                </Box>

                                {/* Payment Records */}
                                {payments.length > 0 && (
                                    <Box sx={{ mt: 3, pt: 2, borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E2E8F0' }}>
                                        <Typography variant="caption" sx={{ fontWeight: 700, color: isDark ? '#94A3B8' : '#64748B', display: 'block', mb: 1 }}>
                                            Transactions:
                                        </Typography>
                                        {payments.map((p) => (
                                            <Paper
                                                key={p.id}
                                                variant="outlined"
                                                sx={{
                                                    p: 1.5,
                                                    mb: 1,
                                                    borderRadius: 2,
                                                    bgcolor: isDark ? 'rgba(30, 41, 59, 0.5)' : '#F8FAFC',
                                                    borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0',
                                                }}
                                            >
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <Typography variant="body2" sx={{ fontWeight: 700, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                                        ₹{Number(p.amount).toFixed(2)} • {p.method?.toUpperCase()}
                                                    </Typography>
                                                    <Chip label={p.status} size="small" color={p.status === 'success' ? 'success' : 'default'} />
                                                </Box>
                                                <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B', fontFamily: 'monospace' }}>
                                                    Ref: {p.gateway_reference || 'In-store'}
                                                </Typography>
                                            </Paper>
                                        ))}
                                    </Box>
                                )}

                                {/* Refunds History */}
                                {refunds.length > 0 && (
                                    <Box sx={{ mt: 2, pt: 2, borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #E2E8F0' }}>
                                        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 1 }}>
                                            Refund Status:
                                        </Typography>
                                        {refunds.map((r) => (
                                            <Alert
                                                key={r.id}
                                                severity={r.status === 'completed' ? 'success' : (r.status === 'failed' ? 'error' : 'warning')}
                                                sx={{ mb: 1, fontSize: '0.82rem' }}
                                            >
                                                {r.status === 'completed' && (
                                                    <span>Refund of <strong>₹{Number(r.amount).toFixed(2)}</strong> completed & credited to original payment source.</span>
                                                )}
                                                {r.status === 'failed' && (
                                                    <span>Refund of <strong>₹{Number(r.amount).toFixed(2)}</strong> encountered an issue. Our support team is processing it manually.</span>
                                                )}
                                                {r.status !== 'completed' && r.status !== 'failed' && (
                                                    <span>Refund of <strong>₹{Number(r.amount).toFixed(2)}</strong> initiated — pending payment gateway clearance (2–5 business days).</span>
                                                )}
                                            </Alert>
                                        ))}
                                    </Box>
                                )}
                            </CardContent>
                        </Card>
                    </Grid>
                </Grid>
            </Container>

            {/* Cancel Modal */}
            <Dialog
                open={cancelModalOpen}
                onClose={() => setCancelModalOpen(false)}
                maxWidth="xs"
                fullWidth
                PaperProps={{
                    sx: {
                        bgcolor: isDark ? '#0F172A' : '#FFFFFF',
                        color: isDark ? '#F8FAFC' : '#0F172A',
                        borderRadius: 3,
                        border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : 'none',
                    },
                }}
            >
                <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="h6" sx={{ fontWeight: 800 }}>
                        Cancel Booking
                    </Typography>
                    <IconButton size="small" onClick={() => setCancelModalOpen(false)} sx={{ color: isDark ? '#94A3B8' : '#64748B' }}>
                        <CloseIcon />
                    </IconButton>
                </DialogTitle>
                <Box component="form" onSubmit={handleCancelSubmit}>
                    <DialogContent dividers sx={{ borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0' }}>
                        <Alert severity="warning" sx={{ mb: 2 }}>
                            <strong>Cancellation Policy:</strong> Cancellations made &gt;24 hours before pickup receive a 100% rental + deposit refund. Cancellations within 24 hours receive partial refund per policy.
                        </Alert>
                        {cancelError && <Alert severity="error" sx={{ mb: 2 }}>{cancelError}</Alert>}
                        <TextField
                            fullWidth
                            multiline
                            rows={3}
                            label="Reason for Cancellation"
                            placeholder="e.g. Plans changed / illness"
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                        />
                    </DialogContent>
                    <DialogActions sx={{ p: 2, borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0' }}>
                        <Button onClick={() => setCancelModalOpen(false)} disabled={cancelLoading} sx={{ color: isDark ? '#94A3B8' : '#64748B' }}>
                            Keep Booking
                        </Button>
                        <Button type="submit" variant="contained" color="error" disabled={cancelLoading} sx={{ fontWeight: 700 }}>
                            {cancelLoading ? <CircularProgress size={22} color="inherit" /> : 'Confirm Cancellation'}
                        </Button>
                    </DialogActions>
                </Box>
            </Dialog>

            {/* Extend Modal */}
            <Dialog
                open={extendModalOpen}
                onClose={() => setExtendModalOpen(false)}
                maxWidth="xs"
                fullWidth
                PaperProps={{
                    sx: {
                        bgcolor: isDark ? '#0F172A' : '#FFFFFF',
                        color: isDark ? '#F8FAFC' : '#0F172A',
                        borderRadius: 3,
                        border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : 'none',
                        overflowX: 'hidden',
                    },
                }}
            >
                <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="h6" sx={{ fontWeight: 800 }}>
                        Extend Return Time
                    </Typography>
                    <IconButton size="small" onClick={() => setExtendModalOpen(false)} sx={{ color: isDark ? '#94A3B8' : '#64748B' }}>
                        <CloseIcon />
                    </IconButton>
                </DialogTitle>
                <Box component="form" onSubmit={handleExtendSubmit}>
                    <DialogContent dividers sx={{ borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0', overflowX: 'hidden' }}>
                        <Typography variant="body2" sx={{ color: isDark ? '#94A3B8' : '#64748B', mb: 2 }}>
                            Current return: <strong>{booking.end_date}</strong>{booking.price_breakdown_json?.return_time ? ` (${booking.price_breakdown_json.return_time})` : ''}. Pick a new return date &amp; time:
                        </Typography>
                        {extendSuccessPayPrompt && (
                            <Alert severity="success" sx={{ mb: 2 }}>
                                Return time extended! {balanceDue > 0 ? `Updated balance due: ${formatInr(balanceDue)}. Pay online now via PhonePe.` : 'No additional balance due.'}
                            </Alert>
                        )}
                        {extendError && (
                            <>
                                <Alert severity="error" sx={{ mb: 1.5 }}>{extendError}</Alert>
                                <Button
                                    component="a"
                                    href={`tel:${pickupStore.phone || returnStore.phone || '+918660989586'}`}
                                    variant="outlined"
                                    color="warning"
                                    fullWidth
                                    startIcon={<PhoneIcon />}
                                    sx={{ mb: 2, fontWeight: 700 }}
                                >
                                    Call Branch Counter
                                </Button>
                            </>
                        )}
                        <Stack spacing={2}>
                            <TextField
                                fullWidth
                                type="date"
                                label="New Return Date"
                                slotProps={{
                                    inputLabel: { shrink: true },
                                    htmlInput: { min: booking.end_date },
                                }}
                                InputLabelProps={{ shrink: true }}
                                inputProps={{ min: booking.end_date }}
                                value={newEndDate}
                                onChange={(e) => setNewEndDate(e.target.value)}
                                required
                            />
                            <TextField
                                fullWidth
                                type="time"
                                label="New Return Time"
                                slotProps={{
                                    inputLabel: { shrink: true },
                                }}
                                InputLabelProps={{ shrink: true }}
                                value={newReturnTime}
                                onChange={(e) => setNewReturnTime(e.target.value)}
                            />
                        </Stack>
                    </DialogContent>
                    <DialogActions sx={{ p: 2, flexWrap: 'wrap', gap: 1 }}>
                        <Button onClick={() => setExtendModalOpen(false)} disabled={extendLoading} sx={{ color: isDark ? '#94A3B8' : '#64748B' }}>
                            Close
                        </Button>
                        {extendSuccessPayPrompt && balanceDue > 0 ? (
                            <Button
                                variant="contained"
                                color="primary"
                                disabled={payLoading}
                                onClick={() => handlePayOnline('balance')}
                                sx={{ fontWeight: 800 }}
                            >
                                {payLoading ? 'Opening PhonePe…' : `Pay Extension (${formatInr(balanceDue)}) via PhonePe`}
                            </Button>
                        ) : (
                            <Button type="submit" variant="contained" color="secondary" disabled={extendLoading} sx={{ fontWeight: 700 }}>
                                {extendLoading ? <CircularProgress size={22} color="inherit" /> : 'Check Availability & Extend'}
                            </Button>
                        )}
                    </DialogActions>
                </Box>
            </Dialog>

            {/* Rate & Review Trip Modal */}
            <Dialog
                open={reviewModalOpen}
                onClose={() => setReviewModalOpen(false)}
                maxWidth="xs"
                fullWidth
                PaperProps={{
                    sx: {
                        bgcolor: isDark ? '#0F172A' : '#FFFFFF',
                        color: isDark ? '#F8FAFC' : '#0F172A',
                        borderRadius: 3,
                        border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : 'none',
                    },
                }}
            >
                <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="h6" sx={{ fontWeight: 800 }}>
                        Rate & Review Your Trip
                    </Typography>
                    <IconButton size="small" onClick={() => setReviewModalOpen(false)} sx={{ color: isDark ? '#94A3B8' : '#64748B' }}>
                        <CloseIcon />
                    </IconButton>
                </DialogTitle>
                <Box component="form" onSubmit={handleReviewSubmit}>
                    <DialogContent dividers sx={{ borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0' }}>
                        {reviewError && <Alert severity="error" sx={{ mb: 2 }}>{reviewError}</Alert>}
                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 2.5 }}>
                            <Typography variant="body2" sx={{ color: isDark ? '#94A3B8' : '#64748B', mb: 1, textAlign: 'center' }}>
                                How was your ride on the <strong>{bike.brand} {bike.model_name}</strong>?
                            </Typography>
                            <Rating
                                name="customer-rating"
                                value={rating}
                                onChange={(event, newValue) => {
                                    if (newValue) setRating(newValue);
                                }}
                                size="large"
                                sx={{ color: '#F59E0B' }}
                            />
                        </Box>
                        <TextField
                            fullWidth
                            multiline
                            rows={3}
                            label="Your Experience & Review"
                            placeholder="Share your thoughts about bike condition, handover experience, or coastal roads explored..."
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                        />
                    </DialogContent>
                    <DialogActions sx={{ p: 2 }}>
                        <Button onClick={() => setReviewModalOpen(false)} disabled={reviewLoading} sx={{ color: isDark ? '#94A3B8' : '#64748B' }}>
                            Cancel
                        </Button>
                        <Button type="submit" variant="contained" disabled={reviewLoading} sx={{ fontWeight: 800, bgcolor: '#F59E0B', color: '#0F172A', '&:hover': { bgcolor: '#D97706' } }}>
                            {reviewLoading ? <CircularProgress size={22} color="inherit" /> : 'Submit Review'}
                        </Button>
                    </DialogActions>
                </Box>
            </Dialog>
        </AppLayout>
    );
}
