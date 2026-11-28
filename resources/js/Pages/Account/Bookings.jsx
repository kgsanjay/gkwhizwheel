import React, { useMemo, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import { useColorMode } from '../../theme/ColorModeContext';
import { getServicePlaceholder } from '../../utils/placeholder';
import { computeRentalSlot } from '../../utils/rentalSlot';
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    Container,
    Paper,
    Typography,
} from '@mui/material';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CloseIcon from '@mui/icons-material/Close';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import ShieldIcon from '@mui/icons-material/Shield';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';

const PAGE_SIZE = 6;

const formatInr = (value, decimals = 0) =>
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

const resolveBikeThumb = (bike) => {
    const raw =
        bike?.primary_image_url ||
        bike?.image_url ||
        bike?.primary_image_path ||
        bike?.bike_model?.primary_image_path ||
        bike?.images?.[0]?.image_path ||
        '';
    if (!raw) return getServicePlaceholder('bikes');
    if (raw.startsWith('http') || raw.startsWith('/')) return raw;
    return `/storage/${raw}`;
};

const getStatusStyle = (status, isDark) => {
    switch (status) {
        case 'confirmed':
            return {
                label: 'CONFIRMED',
                short: 'Confirmed',
                cls: isDark ? 'bg-emerald-950/60 text-emerald-300' : 'bg-emerald-100 text-emerald-800',
            };
        case 'handed_over':
            return {
                label: 'IN PROGRESS',
                short: 'Active',
                cls: isDark ? 'bg-blue-950/60 text-blue-300' : 'bg-blue-100 text-blue-800',
            };
        case 'returned':
        case 'completed':
            return {
                label: 'COMPLETED',
                short: 'Completed',
                cls: isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-700',
            };
        case 'held':
        case 'pending_payment':
            return {
                label: 'PAYMENT PENDING',
                short: 'Pending',
                cls: isDark ? 'bg-amber-950/60 text-amber-300' : 'bg-amber-100 text-amber-800',
            };
        case 'cancelled':
            return {
                label: 'CANCELLED',
                short: 'Cancelled',
                cls: isDark ? 'bg-red-950/60 text-red-300' : 'bg-red-100 text-red-700',
            };
        default:
            return {
                label: (status || 'UNKNOWN').toUpperCase(),
                short: status || 'Unknown',
                cls: isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600',
            };
    }
};

export default function AccountBookings({
    bookings = [],
    serviceBookings = [],
    serviceEnquiries = [],
    stats = {},
    user = null,
    featuredBikes = [],
}) {
    const { mode } = useColorMode();
    const isDark = mode === 'dark';
    const { flash = {} } = usePage().props;

    const [activeTab, setActiveTab] = useState('all');
    const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
    const [payingBookingId, setPayingBookingId] = useState(null);
    const [payError, setPayError] = useState('');
    const [dismissedPaymentAlert, setDismissedPaymentAlert] = useState(false);
    const [dismissedKycAlert, setDismissedKycAlert] = useState(false);

    // Explicit theme classes bound to useColorMode() (not OS prefers-color-scheme)
    const cardCls = isDark
        ? 'bg-slate-900 border border-slate-800 shadow-sm'
        : 'bg-white border border-slate-200 shadow-sm';
    const titleCls = isDark ? 'text-white' : 'text-slate-900';
    const subCls = isDark ? 'text-slate-300' : 'text-slate-600';
    const mutedCls = isDark ? 'text-slate-400' : 'text-slate-500';
    const imgBgCls = isDark ? 'bg-slate-800' : 'bg-slate-50';
    const dividerCls = isDark ? 'border-slate-800' : 'border-slate-100';

    const handlePayBookingOnline = async (bookingId, paymentOption = 'balance') => {
        setPayingBookingId(bookingId);
        setPayError('');
        try {
            const res = await window.axios.post(`/account/bookings/${bookingId}/pay`, {
                payment_option: paymentOption,
            });
            const redirectUrl = res.data?.data?.redirect_url;
            if (redirectUrl && redirectUrl !== '#') {
                window.location.href = redirectUrl;
                return;
            }
            setPayError('Payment gateway did not return a checkout link. Please try again.');
        } catch (err) {
            setPayError(
                err?.response?.data?.message ||
                    Object.values(err?.response?.data?.errors || {})[0]?.[0] ||
                    'Could not initiate PhonePe payment. Please try again.'
            );
        } finally {
            setPayingBookingId(null);
        }
    };

    const unpaidBookings = useMemo(
        () => bookings.filter((b) => ['held', 'pending_payment'].includes(b.status)),
        [bookings]
    );
    const activeStatuses = ['held', 'pending_payment', 'confirmed', 'handed_over'];

    const filteredBookings = useMemo(() => {
        return bookings.filter((b) => {
            if (activeTab === 'active') return activeStatuses.includes(b.status);
            if (activeTab === 'completed') return b.status === 'returned' || b.status === 'completed';
            if (activeTab === 'cancelled') return b.status === 'cancelled';
            return true;
        });
    }, [bookings, activeTab]);

    const filteredServiceBookings = useMemo(() => {
        return serviceBookings.filter((sb) => {
            if (activeTab === 'active') return ['held', 'pending_payment', 'confirmed', 'in_progress'].includes(sb.status);
            if (activeTab === 'completed') return sb.status === 'completed';
            if (activeTab === 'cancelled') return sb.status === 'cancelled';
            return true;
        });
    }, [serviceBookings, activeTab]);

    const visibleBookings = filteredBookings.slice(0, visibleCount);
    const remainingCount = Math.max(0, filteredBookings.length - visibleCount);

    const filterTabs = [
        { id: 'all', label: `All (${bookings.length})` },
        { id: 'active', label: `Upcoming / Active (${bookings.filter((b) => activeStatuses.includes(b.status)).length})` },
        { id: 'completed', label: `Completed (${bookings.filter((b) => ['returned', 'completed'].includes(b.status)).length})` },
        { id: 'cancelled', label: `Cancelled (${bookings.filter((b) => b.status === 'cancelled').length})` },
    ];

    const handleTabChange = (tabId) => {
        setActiveTab(tabId);
        setVisibleCount(PAGE_SIZE);
    };

    return (
        <AppLayout>
            <Head title="My Rental Bookings | GK WhizWheel" />

            {/* MOBILE BREADCRUMB BAR (< 768px) */}
            <nav
                className={`md:hidden px-3.5 py-2 text-xs flex items-center gap-1.5 border-b ${
                    isDark ? 'bg-slate-900/80 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
            >
                <Link href="/" className={isDark ? 'hover:text-white' : 'hover:text-slate-900'}>Home</Link>
                <span>›</span>
                <span className={`font-semibold ${titleCls}`}>My Bookings</span>
            </nav>

            <Box
                component="main"
                sx={{
                    bgcolor: isDark ? '#0B1120' : '#F8FAFC',
                    minHeight: '90vh',
                    pt: { xs: 2, md: 4 },
                    pb: { xs: 14, md: 8 },
                }}
            >
                <Container maxWidth="lg" sx={{ px: { xs: 1.75, sm: 3 } }}>
                    {flash.success && (
                        <Alert severity="success" sx={{ mb: 2, borderRadius: 2.5, fontWeight: 650 }}>
                            {flash.success}
                        </Alert>
                    )}
                    {flash.error && (
                        <Alert severity="error" sx={{ mb: 2, borderRadius: 2.5, fontWeight: 650 }}>
                            {flash.error}
                        </Alert>
                    )}
                    {payError && (
                        <Alert severity="error" onClose={() => setPayError('')} sx={{ mb: 2, borderRadius: 2.5, fontWeight: 650 }}>
                            {payError}
                        </Alert>
                    )}

                    {/* Compact Account Header */}
                    <div className={`mb-3 p-3.5 md:p-5 rounded-2xl flex flex-wrap items-center justify-between gap-3 ${cardCls}`}>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2.5 flex-wrap">
                                <h1 className={`text-lg md:text-2xl font-black tracking-tight ${titleCls}`}>
                                    My Rental Bookings
                                </h1>
                                {user && (
                                    <span
                                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                                            isDark
                                                ? 'bg-slate-800 text-slate-200 border-slate-700'
                                                : 'bg-slate-100 text-slate-800 border-slate-200'
                                        }`}
                                    >
                                        <VerifiedUserIcon sx={{ fontSize: 14, color: user.is_kyc_verified ? '#10B981' : '#F59E0B' }} />
                                        <span>{user.name}</span>
                                        <span className="opacity-40">·</span>
                                        <span className={user.is_kyc_verified ? 'text-emerald-600' : 'text-amber-600'}>
                                            {user.is_kyc_verified ? 'Verified' : 'KYC Pending'}
                                        </span>
                                    </span>
                                )}
                            </div>
                            <p className={`hidden md:block text-xs mt-1 ${mutedCls}`}>
                                Manage active reservations, QR pickup passes, and invoices across Honnavar &amp; Murudeshwar hubs.
                            </p>
                        </div>

                        <Link
                            href="/honnavar/services/bikes"
                            className="h-10 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs md:text-sm inline-flex items-center gap-1.5 shadow-sm shrink-0"
                        >
                            + Book New Ride
                        </Link>
                    </div>

                    {/* Guest Sign-In Strip */}
                    {!user && (
                        <Paper
                            elevation={0}
                            sx={{
                                p: 2,
                                mb: 2.5,
                                borderRadius: 3,
                                bgcolor: isDark ? 'rgba(245, 158, 11, 0.1)' : '#FFFBEB',
                                border: '1px solid #FCD34D',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 2,
                                flexWrap: 'wrap',
                            }}
                        >
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
                                <LockOutlinedIcon sx={{ color: '#F59E0B', fontSize: 20 }} />
                                <Typography variant="body2" sx={{ fontWeight: 700, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                    Sign in to view your active reservations and QR passes.
                                </Typography>
                            </Box>
                            <Button component={Link} href="/login" variant="contained" size="small" sx={{ bgcolor: '#F59E0B', color: '#0F172A', fontWeight: 800 }}>
                                Sign In
                            </Button>
                        </Paper>
                    )}

                    {/* Compact Single-Row Alert Pills */}
                    {user && ((unpaidBookings.length > 0 && !dismissedPaymentAlert) || (!user.is_kyc_verified && !dismissedKycAlert)) && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 mb-3">
                            {unpaidBookings.length > 0 && !dismissedPaymentAlert && (
                                <div
                                    className={`min-h-[44px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 ${
                                        isDark
                                            ? 'bg-amber-950/40 border-amber-800/50 text-amber-200'
                                            : 'bg-amber-50 border-amber-200 text-amber-950'
                                    }`}
                                >
                                    <div className="flex items-center gap-2 min-w-0 text-xs font-bold truncate">
                                        <AccountBalanceWalletIcon sx={{ fontSize: 16, color: '#D97706', flexShrink: 0 }} />
                                        <span className="truncate">
                                            {unpaidBookings.length} booking awaiting payment (#{unpaidBookings[0].booking_reference})
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                            type="button"
                                            disabled={payingBookingId === unpaidBookings[0].id}
                                            onClick={() => handlePayBookingOnline(unpaidBookings[0].id, unpaidBookings[0].payment_option || 'advance')}
                                            className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-[11px]"
                                        >
                                            {payingBookingId === unpaidBookings[0].id ? 'Opening…' : 'Pay Now →'}
                                        </button>
                                        <button
                                            type="button"
                                            aria-label="Dismiss payment reminder"
                                            onClick={() => setDismissedPaymentAlert(true)}
                                            className="p-0.5 opacity-70 hover:opacity-100"
                                        >
                                            <CloseIcon sx={{ fontSize: 15 }} />
                                        </button>
                                    </div>
                                </div>
                            )}

                            {!user.is_kyc_verified && !dismissedKycAlert && (
                                <div
                                    className={`min-h-[44px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 ${
                                        isDark
                                            ? 'bg-emerald-950/40 border-emerald-800/50 text-emerald-200'
                                            : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                                    }`}
                                >
                                    <div className="flex items-center gap-2 min-w-0 text-xs font-bold truncate">
                                        <ShieldIcon sx={{ fontSize: 16, color: '#059669', flexShrink: 0 }} />
                                        <span className="truncate">
                                            {user.has_kyc_uploaded ? 'Paperless KYC under review' : 'Complete Paperless KYC for ₹0 deposit pickup'}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <Link
                                            href="/account/kyc"
                                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px]"
                                        >
                                            {user.has_kyc_uploaded ? 'View KYC' : 'Verify →'}
                                        </Link>
                                        <button
                                            type="button"
                                            aria-label="Dismiss KYC reminder"
                                            onClick={() => setDismissedKycAlert(true)}
                                            className="p-0.5 opacity-70 hover:opacity-100"
                                        >
                                            <CloseIcon sx={{ fontSize: 15 }} />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Horizontal Filter Tabs */}
                    <div className="flex items-center gap-2 overflow-x-auto flex-nowrap no-scrollbar pb-2 mb-3">
                        {filterTabs.map((tab) => {
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => handleTabChange(tab.id)}
                                    className={`px-3.5 py-2 rounded-full text-xs font-extrabold whitespace-nowrap border transition-colors shrink-0 ${
                                        isActive
                                            ? isDark
                                                ? 'bg-amber-500 text-slate-950 border-amber-500'
                                                : 'bg-slate-900 text-white border-slate-900'
                                            : isDark
                                                ? 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                                                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>

                    {/* Empty State */}
                    {visibleBookings.length === 0 && filteredServiceBookings.length === 0 && (
                        <div className={`p-8 rounded-2xl text-center mb-6 ${cardCls}`}>
                            <TwoWheelerIcon sx={{ fontSize: 44, color: '#F59E0B', mb: 1 }} />
                            <h2 className={`text-base font-extrabold mb-1 ${titleCls}`}>
                                No bookings found in this view
                            </h2>
                            <p className={`text-xs mb-4 ${mutedCls}`}>
                                Ready for a coastal ride? Book a scooter or bike in under 60 seconds.
                            </p>
                            <Link
                                href="/honnavar/services/bikes"
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs"
                            >
                                Browse Available Bikes →
                            </Link>
                        </div>
                    )}

                    {/* Bike Bookings List */}
                    <div className="space-y-2.5 mb-6">
                        {visibleBookings.map((b) => {
                            const bike = b.bike || {};
                            const pickupStore = b.pickup_store || {};
                            const breakdown = b.price_breakdown_json || {};
                            const slot = computeRentalSlot(
                                b.start_date,
                                b.end_date,
                                breakdown.pickup_time || '09:00',
                                breakdown.return_time || '08:00'
                            );
                            const statusInfo = getStatusStyle(b.status, isDark);
                            const totalAmount = Number(b.total_amount || 0);
                            const paidAmount = Number(b.paid_amount || 0);
                            const balanceDue = Number(b.balance_due ?? Math.max(0, totalAmount - paidAmount));
                            const isPendingPay = ['held', 'pending_payment'].includes(b.status);
                            const isConfirmed = ['confirmed', 'handed_over'].includes(b.status);
                            const payNowAmount = isPendingPay
                                ? (b.payment_option === 'advance' ? Math.min(totalAmount, 100) : totalAmount)
                                : balanceDue;
                            const bikeTitle = `${bike.brand || 'GK'} ${bike.model_name || bike.name || 'Rental Bike'}`;
                            const pickupCity = pickupStore.city || pickupStore.name || 'Honnavar Hub';
                            const thumb = resolveBikeThumb(bike);

                            return (
                                <React.Fragment key={b.id}>
                                    {/* Mobile App Card (< 768px) */}
                                    <div className={`md:hidden p-3.5 rounded-2xl space-y-2 ${cardCls}`}>
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    <span className={`text-sm font-extrabold truncate ${titleCls}`}>
                                                        {bikeTitle}
                                                    </span>
                                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${statusInfo.cls}`}>
                                                        {statusInfo.short}
                                                    </span>
                                                </div>
                                                <div className={`text-[11px] font-semibold ${mutedCls}`}>
                                                    #{b.booking_reference}
                                                </div>
                                            </div>
                                            <div className="text-right shrink-0">
                                                <div className={`text-sm font-black ${titleCls}`}>
                                                    {formatInr(totalAmount)}
                                                </div>
                                                <div className={`text-[10px] font-semibold ${mutedCls}`}>
                                                    Incl. all taxes
                                                </div>
                                            </div>
                                        </div>

                                        <div className={`text-xs font-semibold ${subCls}`}>
                                            {formatShortDay(b.start_date)}, {slot.pickupTime12} → {formatShortDay(b.end_date)}, {slot.returnTime12} · {pickupCity}
                                        </div>

                                        <div className={`pt-2 border-t flex items-center justify-between gap-2 ${dividerCls}`}>
                                            <span className={`text-[11px] font-semibold truncate ${mutedCls}`}>
                                                {isPendingPay
                                                    ? `Pay ${formatInr(payNowAmount)} to confirm`
                                                    : balanceDue > 0
                                                        ? `${formatInr(paidAmount)} Paid · ${formatInr(balanceDue)} at Hub`
                                                        : `${formatInr(paidAmount)} Paid in Full`}
                                            </span>

                                            <div className="flex items-center gap-2 shrink-0">
                                                <Link
                                                    href={`/account/bookings/${b.id}`}
                                                    className={`text-xs font-bold hover:underline ${subCls}`}
                                                >
                                                    Details
                                                </Link>
                                                {isConfirmed && (
                                                    <Link
                                                        href={`/bookings/${b.id}/confirmation`}
                                                        className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1"
                                                    >
                                                        <QrCode2Icon sx={{ fontSize: 15 }} />
                                                        QR Pass
                                                    </Link>
                                                )}
                                                {isPendingPay && (
                                                    <button
                                                        type="button"
                                                        disabled={payingBookingId === b.id}
                                                        onClick={() => handlePayBookingOnline(b.id, b.payment_option || 'advance')}
                                                        className="h-9 px-3.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs inline-flex items-center"
                                                    >
                                                        {payingBookingId === b.id ? 'Opening…' : `Pay ${formatInr(payNowAmount)} →`}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Desktop 4-Zone Row (>= 768px) */}
                                    <div className={`hidden md:grid grid-cols-12 gap-4 items-center p-4 rounded-2xl hover:border-amber-400 transition-colors ${cardCls}`}>
                                        {/* Zone 1: Thumbnail + Model + Ref & Status */}
                                        <div className="col-span-4 flex items-center gap-3 min-w-0">
                                            <img
                                                src={thumb}
                                                alt={bikeTitle}
                                                className={`w-20 h-16 rounded-xl object-contain shrink-0 border ${imgBgCls} ${dividerCls}`}
                                                onError={(e) => {
                                                    e.currentTarget.onerror = null;
                                                    e.currentTarget.src = getServicePlaceholder('bikes');
                                                }}
                                            />
                                            <div className="min-w-0">
                                                <div className={`text-sm font-black truncate ${titleCls}`}>
                                                    {bikeTitle}
                                                </div>
                                                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                                                    <span className={`text-xs font-bold ${mutedCls}`}>
                                                        #{b.booking_reference}
                                                    </span>
                                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${statusInfo.cls}`}>
                                                        {statusInfo.label}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Zone 2: Compact Route & Schedule */}
                                        <div className="col-span-3 min-w-0">
                                            <div className={`text-xs font-extrabold truncate ${titleCls}`}>
                                                {pickupCity}
                                            </div>
                                            <div className={`text-xs mt-0.5 ${subCls}`}>
                                                {formatShortDay(b.start_date)}, {slot.pickupTime12} → {formatShortDay(b.end_date)}, {slot.returnTime12}
                                            </div>
                                            <div className={`text-[11px] font-semibold ${mutedCls}`}>
                                                {slot.days} Day{slot.days > 1 ? 's' : ''}
                                            </div>
                                        </div>

                                        {/* Zone 3: Total Fare + Payment Status */}
                                        <div className="col-span-2 text-right">
                                            <div className={`text-base font-black ${titleCls}`}>
                                                {formatInr(totalAmount, 2)}
                                            </div>
                                            <div className={`text-[11px] font-semibold ${mutedCls}`}>
                                                Incl. all taxes
                                            </div>
                                            <div className={`text-[11px] font-bold mt-0.5 ${isPendingPay ? 'text-amber-600' : 'text-emerald-600'}`}>
                                                {isPendingPay
                                                    ? `Pay ${formatInr(payNowAmount)} to Confirm`
                                                    : balanceDue > 0
                                                        ? `Paid ${formatInr(paidAmount)} · ${formatInr(balanceDue)} at Pickup`
                                                        : 'Paid in Full'}
                                            </div>
                                        </div>

                                        {/* Zone 4: Clean Action Cluster */}
                                        <div className="col-span-3 flex items-center justify-end gap-2">
                                            {isConfirmed && (
                                                <Link
                                                    href={`/bookings/${b.id}/confirmation`}
                                                    className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1.5"
                                                >
                                                    <QrCode2Icon sx={{ fontSize: 16 }} />
                                                    Show QR Pass
                                                </Link>
                                            )}
                                            {isPendingPay && (
                                                <button
                                                    type="button"
                                                    disabled={payingBookingId === b.id}
                                                    onClick={() => handlePayBookingOnline(b.id, b.payment_option || 'advance')}
                                                    className="h-9 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs inline-flex items-center gap-1"
                                                >
                                                    {payingBookingId === b.id ? <CircularProgress size={14} /> : null}
                                                    Pay Now →
                                                </button>
                                            )}
                                            <Link
                                                href={`/account/bookings/${b.id}`}
                                                className={`h-9 px-3 rounded-xl border font-bold text-xs inline-flex items-center ${
                                                    isDark
                                                        ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                                                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                                                }`}
                                            >
                                                Details
                                            </Link>
                                        </div>
                                    </div>
                                </React.Fragment>
                            );
                        })}
                    </div>

                    {/* Show More Pagination */}
                    {remainingCount > 0 && (
                        <div className="flex justify-center mb-8">
                            <button
                                type="button"
                                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                                className={`px-5 py-2.5 rounded-xl border text-xs font-extrabold shadow-sm ${
                                    isDark
                                        ? 'border-slate-700 bg-slate-900 text-slate-200 hover:border-amber-500'
                                        : 'border-slate-300 bg-white text-slate-800 hover:border-amber-500'
                                }`}
                            >
                                Show More ({remainingCount} more)
                            </button>
                        </div>
                    )}

                    {/* Compact Service Bookings Strip (if any) */}
                    {filteredServiceBookings.length > 0 && (
                        <div className="mb-8">
                            <h2 className={`text-sm font-black uppercase tracking-wider mb-2.5 ${mutedCls}`}>
                                Coastal Experiences &amp; Service Bookings ({filteredServiceBookings.length})
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                                {filteredServiceBookings.map((sb) => (
                                    <div key={sb.id} className={`p-3.5 rounded-2xl flex items-center justify-between gap-3 ${cardCls}`}>
                                        <div className="min-w-0">
                                            <div className={`text-sm font-extrabold truncate ${titleCls}`}>
                                                {sb.service_item?.name || sb.service_type || 'Coastal Service'}
                                            </div>
                                            <div className={`text-xs ${mutedCls}`}>
                                                #{sb.booking_number} · {formatShortDay(sb.start_date)}
                                            </div>
                                        </div>
                                        <Link
                                            href={`/services/bookings/${sb.booking_number}/confirmation`}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 ${
                                                isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-800'
                                            }`}
                                        >
                                            View →
                                        </Link>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Popular Rides in Honnavar */}
                    {featuredBikes && featuredBikes.length > 0 && (
                        <div className="mt-6">
                            <div className="flex items-center justify-between gap-2 mb-3">
                                <h2 className={`text-base md:text-lg font-black ${titleCls}`}>
                                    Popular Rides in Honnavar
                                </h2>
                                <Link
                                    href="/honnavar/services/bikes"
                                    className="text-xs font-extrabold text-amber-600 inline-flex items-center gap-1"
                                >
                                    View All <ArrowForwardIcon sx={{ fontSize: 14 }} />
                                </Link>
                            </div>

                            {/* Mobile Horizontal Snap-Scroll Strip (< 768px) */}
                            <div className="flex md:hidden overflow-x-auto snap-x gap-3 no-scrollbar pb-2">
                                {featuredBikes.map((fb) => {
                                    const img = resolveBikeThumb(fb);
                                    const rate = fb.active_rate ?? fb.base_daily_rate_override ?? fb.price_per_day ?? fb.category?.base_daily_rate ?? 500;
                                    const href = fb.bike_model_id ? `/services/bikes/models/${fb.bike_model_id}` : '/honnavar/services/bikes';
                                    return (
                                        <Link
                                            key={fb.id}
                                            href={href}
                                            className={`w-56 shrink-0 snap-start rounded-2xl p-3 flex flex-col justify-between ${cardCls}`}
                                        >
                                            <div>
                                                <div className={`h-28 rounded-xl flex items-center justify-center overflow-hidden mb-2 ${imgBgCls}`}>
                                                    <img
                                                        src={img}
                                                        alt={`${fb.brand} ${fb.model_name}`}
                                                        className="w-full h-full object-contain"
                                                        onError={(e) => {
                                                            e.currentTarget.onerror = null;
                                                            e.currentTarget.src = getServicePlaceholder('bikes');
                                                        }}
                                                    />
                                                </div>
                                                <div className={`text-sm font-extrabold truncate ${titleCls}`}>
                                                    {fb.brand} {fb.model_name}
                                                </div>
                                            </div>
                                            <div className={`mt-2 pt-2 border-t flex items-center justify-between ${dividerCls}`}>
                                                <div>
                                                    <span className="text-sm font-black text-amber-600">₹{Number(rate).toLocaleString('en-IN')}</span>
                                                    <span className={`text-[10px] block ${mutedCls}`}>
                                                        {fb.is_weekend_rate ? 'Weekend · Incl. taxes' : 'Incl. all taxes'}
                                                    </span>
                                                </div>
                                                <span className="text-xs font-extrabold text-teal-700">Book →</span>
                                            </div>
                                        </Link>
                                    );
                                })}
                            </div>

                            {/* Desktop 3-Column Grid (>= 768px) */}
                            <div className="hidden md:grid grid-cols-3 gap-4">
                                {featuredBikes.map((fb) => {
                                    const img = resolveBikeThumb(fb);
                                    const rate = fb.active_rate ?? fb.base_daily_rate_override ?? fb.price_per_day ?? fb.category?.base_daily_rate ?? 500;
                                    const href = fb.bike_model_id ? `/services/bikes/models/${fb.bike_model_id}` : '/honnavar/services/bikes';
                                    return (
                                        <div
                                            key={fb.id}
                                            className={`p-4 rounded-2xl flex flex-col justify-between hover:border-amber-400 transition-colors ${cardCls}`}
                                        >
                                            <div>
                                                <div className={`h-36 rounded-xl flex items-center justify-center overflow-hidden mb-3 ${imgBgCls}`}>
                                                    <img
                                                        src={img}
                                                        alt={`${fb.brand} ${fb.model_name}`}
                                                        className="w-full h-full object-contain"
                                                        onError={(e) => {
                                                            e.currentTarget.onerror = null;
                                                            e.currentTarget.src = getServicePlaceholder('bikes');
                                                        }}
                                                    />
                                                </div>
                                                <div className={`text-base font-extrabold ${titleCls}`}>
                                                    {fb.brand} {fb.model_name}
                                                </div>
                                                <div className={`text-xs ${mutedCls}`}>
                                                    {fb.category?.name || 'Scooter'} · {fb.transmission || 'Automatic'}
                                                </div>
                                            </div>
                                            <div className={`mt-3 pt-3 border-t flex items-center justify-between ${dividerCls}`}>
                                                <div>
                                                    <div className="text-base font-black text-amber-600">
                                                        ₹{Number(rate).toLocaleString('en-IN')}
                                                        <span className={`text-xs font-semibold ${mutedCls}`}> / day</span>
                                                    </div>
                                                    <div className={`text-[10px] font-semibold ${mutedCls}`}>
                                                        {fb.is_weekend_rate ? 'Weekend tariff · Incl. all taxes' : 'Incl. all taxes'}
                                                    </div>
                                                </div>
                                                <Link
                                                    href={href}
                                                    className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs"
                                                >
                                                    Book Now →
                                                </Link>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </Container>
            </Box>
        </AppLayout>
    );
}
