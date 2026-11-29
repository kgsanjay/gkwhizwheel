import React, { useEffect, useRef, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AdminLayout from '../../Layouts/AdminLayout';
import {
    Alert,
    Box,
    Button,
    Checkbox,
    CircularProgress,
    Divider,
    FormControlLabel,
    Tab,
    Tabs,
    TextField,
    Typography,
    useTheme,
} from '@mui/material';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import PhoneIcon from '@mui/icons-material/Phone';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import BadgeIcon from '@mui/icons-material/Badge';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PaymentsIcon from '@mui/icons-material/Payments';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import CreditCardIcon from '@mui/icons-material/CreditCard';
import AssignmentReturnIcon from '@mui/icons-material/AssignmentReturn';
import SearchIcon from '@mui/icons-material/Search';

const formatInr = (val) => `₹${Number(val || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    try {
        return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
        return dateStr;
    }
};

export default function ScanBooking({ booking = null, upiPayload = null, upiQrDataUri = null, upiId = null }) {
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const { flash } = usePage().props;

    // Scanner & Lookup State
    const [refInput, setRefInput] = useState('');
    const [cameraActive, setCameraActive] = useState(false);
    const [cameraError, setCameraError] = useState('');
    const videoRef = useRef(null);
    const streamRef = useRef(null);

    // Handover & Settlement State
    const [physicalDlVerified, setPhysicalDlVerified] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState('upi');
    const [paymentReference, setPaymentReference] = useState('');
    const [notes, setNotes] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState('');

    // Return State
    const [returnOdometer, setReturnOdometer] = useState(
        booking?.bike?.odometer_reading != null ? String(booking.bike.odometer_reading) : ''
    );
    const [returnNotes, setReturnNotes] = useState('');

    useEffect(() => {
        setPhysicalDlVerified(false);
        setPaymentMethod('upi');
        setPaymentReference('');
        setNotes('');
        setFormError('');
        setReturnOdometer(booking?.bike?.odometer_reading != null ? String(booking.bike.odometer_reading) : '');
        setReturnNotes('');
    }, [booking?.id]);

    // Clean up camera stream on unmount
    useEffect(() => {
        return () => {
            if (streamRef.current) {
                streamRef.current.getTracks().forEach((t) => t.stop());
            }
        };
    }, []);

    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
            streamRef.current = null;
        }
        setCameraActive(false);
    };

    const startCameraScan = async () => {
        setCameraError('');
        if (!('BarcodeDetector' in window)) {
            setCameraError('Live camera QR detection is not supported in this browser. Enter the #BK-... reference below.');
            return;
        }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
            streamRef.current = stream;
            setCameraActive(true);
            setTimeout(() => {
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.play().catch(() => {});
                    const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
                    const tick = async () => {
                        if (!streamRef.current || !videoRef.current) return;
                        try {
                            const codes = await detector.detect(videoRef.current);
                            if (codes.length > 0 && codes[0].rawValue) {
                                stopCamera();
                                handleNavigateRef(codes[0].rawValue);
                                return;
                            }
                        } catch {
                            // keep scanning
                        }
                        if (streamRef.current) requestAnimationFrame(tick);
                    };
                    requestAnimationFrame(tick);
                }
            }, 150);
        } catch {
            setCameraError('Unable to access camera. Please allow camera permission or enter #BK-... manually.');
        }
    };

    const handleNavigateRef = (raw) => {
        const val = (raw || refInput).trim();
        if (!val) return;
        if (val.startsWith('http://') || val.startsWith('https://')) {
            try {
                const url = new URL(val);
                if (url.pathname.startsWith('/staff/scan/')) {
                    router.visit(url.pathname + url.search);
                    return;
                }
            } catch {
                // fallback to query param
            }
        }
        router.get('/staff/scan', { ref: val });
    };

    const totalAmount = Number(booking?.total_amount ?? 0);
    const paidAmount = Number(booking?.paid_amount ?? 0);
    const balanceDue = Math.max(0, Number(booking?.balance_due ?? (totalAmount - paidAmount)));

    const handleHandover = () => {
        setFormError('');
        if (!physicalDlVerified) {
            setFormError('Please confirm the original Driving Licence was physically verified at the desk.');
            return;
        }

        setSubmitting(true);
        router.post(
            `/staff/scan/${booking.booking_reference}/handover`,
            {
                physical_dl_verified: true,
                payment_method: balanceDue > 0 ? paymentMethod : null,
                payment_reference: paymentReference.trim() || null,
                notes: notes.trim() || null,
            },
            {
                preserveScroll: true,
                onSuccess: () => setSubmitting(false),
                onError: (errors) => {
                    setSubmitting(false);
                    setFormError(Object.values(errors)[0] || 'Handover failed. Please verify inputs.');
                },
            }
        );
    };

    const handleCompleteReturn = () => {
        setFormError('');
        setSubmitting(true);
        router.post(
            `/staff/scan/${booking.booking_reference}/return`,
            {
                odometer_reading: returnOdometer !== '' ? Number(returnOdometer) : null,
                notes: returnNotes.trim() || null,
            },
            {
                preserveScroll: true,
                onSuccess: () => setSubmitting(false),
                onError: (errors) => {
                    setSubmitting(false);
                    setFormError(Object.values(errors)[0] || 'Return failed. Please check odometer reading.');
                },
            }
        );
    };

    const statusBadge = (() => {
        const s = booking?.status;
        if (s === 'confirmed') return { label: 'Confirmed · Ready for Pickup', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' };
        if (s === 'handed_over') return { label: 'Active Ride', cls: 'bg-sky-100 text-sky-800 border-sky-200' };
        if (s === 'returned') return { label: 'Returned · Completed', cls: 'bg-slate-100 text-slate-700 border-slate-200' };
        if (s === 'cancelled') return { label: 'Cancelled', cls: 'bg-rose-100 text-rose-800 border-rose-200' };
        return { label: s || 'Pending', cls: 'bg-amber-100 text-amber-800 border-amber-200' };
    })();

    const cleanPhone = (booking?.user?.phone || '').replace(/[^0-9]/g, '').slice(-10);

    const cardBg = isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200';
    const titleText = isDark ? 'text-white' : 'text-slate-900';
    const mutedText = isDark ? 'text-slate-400' : 'text-slate-500';

    return (
        <AdminLayout title="QR Scan & Hub Handover">
            <Head title={booking ? `Scan #${booking.booking_reference} — Hub Handover` : 'Scan Booking QR'} />

            <Box className="max-w-lg mx-auto px-3 py-4 space-y-4">
                {flash?.success && (
                    <Alert severity="success" sx={{ borderRadius: 2.5, fontWeight: 700 }}>
                        {flash.success}
                    </Alert>
                )}

                {formError && (
                    <Alert severity="error" sx={{ borderRadius: 2.5, fontWeight: 600 }}>
                        {formError}
                    </Alert>
                )}

                {/* Quick Scanner / Lookup Bar */}
                <div className={`rounded-2xl border p-3.5 shadow-sm ${cardBg}`}>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2">
                            <QrCodeScannerIcon sx={{ color: '#F59E0B' }} />
                            <Typography variant="subtitle1" fontWeight={800} className={titleText}>
                                Scan / Lookup Booking QR
                            </Typography>
                        </div>
                        <Button
                            size="small"
                            variant={cameraActive ? 'outlined' : 'contained'}
                            color={cameraActive ? 'error' : 'warning'}
                            onClick={cameraActive ? stopCamera : startCameraScan}
                            sx={{ textTransform: 'none', fontWeight: 800, borderRadius: 2 }}
                        >
                            {cameraActive ? 'Stop Camera' : 'Camera Scan'}
                        </Button>
                    </div>

                    {cameraError && (
                        <Alert severity="info" sx={{ mb: 2, borderRadius: 2, fontSize: '0.8rem' }}>
                            {cameraError}
                        </Alert>
                    )}

                    {cameraActive && (
                        <Box className="mb-3 rounded-xl overflow-hidden bg-black">
                            <video ref={videoRef} className="w-full h-56 object-cover" playsInline muted />
                        </Box>
                    )}

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            handleNavigateRef();
                        }}
                        className="flex gap-2"
                    >
                        <TextField
                            fullWidth
                            size="small"
                            value={refInput}
                            onChange={(e) => setRefInput(e.target.value)}
                            placeholder="Enter #BK-2026-... or paste QR URL"
                        />
                        <Button
                            type="submit"
                            variant="contained"
                            startIcon={<SearchIcon />}
                            sx={{ textTransform: 'none', fontWeight: 800, borderRadius: 2, px: 2.5, flexShrink: 0 }}
                        >
                            Lookup
                        </Button>
                    </form>
                </div>

                {/* Loaded Booking Card */}
                {booking && (
                    <>
                        {/* Booking & Customer Card */}
                        <div className={`rounded-2xl border p-4 shadow-sm space-y-3 ${cardBg}`}>
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <div className={`text-xs font-bold uppercase tracking-wider ${mutedText}`}>
                                        Booking Reference
                                    </div>
                                    <div className={`text-lg font-black ${titleText}`}>
                                        #{booking.booking_reference}
                                    </div>
                                </div>
                                <span className={`px-2.5 py-1 rounded-full text-xs font-extrabold border ${statusBadge.cls}`}>
                                    {statusBadge.label}
                                </span>
                            </div>

                            <Divider />

                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                    <TwoWheelerIcon sx={{ color: '#F59E0B' }} />
                                    <div className="min-w-0">
                                        <div className={`text-sm font-extrabold truncate ${titleText}`}>
                                            {booking.bike?.brand} {booking.bike?.model || booking.bike?.model_name}
                                        </div>
                                        <div className={`text-xs font-bold ${mutedText}`}>
                                            {booking.bike?.registration_number} • {booking.pickup_store?.name}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className={`text-xs font-semibold ${mutedText}`}>
                                {formatDate(booking.start_date)} → {formatDate(booking.end_date)}
                            </div>

                            <Divider />

                            <div className="flex items-center justify-between gap-2 flex-wrap">
                                <div>
                                    <div className={`text-sm font-extrabold ${titleText}`}>
                                        {booking.user?.name || 'Customer'}
                                    </div>
                                    <div className={`text-xs ${mutedText}`}>
                                        {booking.user?.phone || booking.user?.email}
                                    </div>
                                </div>
                                {cleanPhone && (
                                    <div className="flex items-center gap-2">
                                        <Button
                                            component="a"
                                            href={`tel:+91${cleanPhone}`}
                                            size="small"
                                            variant="outlined"
                                            startIcon={<PhoneIcon />}
                                            sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
                                        >
                                            Call
                                        </Button>
                                        <Button
                                            component="a"
                                            href={`https://wa.me/91${cleanPhone}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            size="small"
                                            variant="outlined"
                                            color="success"
                                            startIcon={<WhatsAppIcon />}
                                            sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
                                        >
                                            WhatsApp
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Payment Breakdown Card */}
                        <div className={`rounded-2xl border p-4 shadow-sm space-y-2 ${cardBg}`}>
                            <div className="flex items-center justify-between text-sm">
                                <span className={mutedText}>Total Fare (Incl. taxes)</span>
                                <span className={`font-bold ${titleText}`}>{formatInr(totalAmount)}</span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                                <span className={mutedText}>Paid Online</span>
                                <span className="font-bold text-emerald-600">{formatInr(paidAmount)}</span>
                            </div>
                            <Divider />
                            <div className="flex items-center justify-between pt-1">
                                <span className={`text-sm font-extrabold ${titleText}`}>Remaining Balance Due</span>
                                {balanceDue > 0 ? (
                                    <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 font-black text-base">
                                        {formatInr(balanceDue)}
                                    </span>
                                ) : (
                                    <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-extrabold text-xs">
                                        Paid in Full
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Handover & Settlement Section (Confirmed) */}
                        {booking.status === 'confirmed' && (
                            <div className={`rounded-2xl border p-4 shadow-sm space-y-4 ${cardBg}`}>
                                {/* Offline DL Check */}
                                <Box
                                    sx={{
                                        p: 1.5,
                                        borderRadius: 2,
                                        border: '1px solid',
                                        borderColor: physicalDlVerified ? 'success.main' : 'warning.main',
                                        bgcolor: physicalDlVerified ? 'rgba(16, 185, 129, 0.08)' : 'rgba(245, 158, 11, 0.08)',
                                    }}
                                >
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                checked={physicalDlVerified}
                                                onChange={(e) => setPhysicalDlVerified(e.target.checked)}
                                                color="success"
                                            />
                                        }
                                        label={
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <BadgeIcon fontSize="small" color={physicalDlVerified ? 'success' : 'warning'} />
                                                <Typography variant="body2" fontWeight={800}>
                                                    Original Driving Licence physically verified at desk
                                                </Typography>
                                            </Box>
                                        }
                                    />
                                </Box>

                                {/* 3-Tab On-the-Spot Settlement (when balance_due > 0) */}
                                {balanceDue > 0 && (
                                    <Box className="space-y-3">
                                        <Typography variant="subtitle2" fontWeight={800} className={titleText}>
                                            On-the-Spot Balance Settlement ({formatInr(balanceDue)})
                                        </Typography>

                                        <Tabs
                                            value={paymentMethod}
                                            onChange={(_, val) => setPaymentMethod(val)}
                                            variant="fullWidth"
                                            sx={{
                                                bgcolor: isDark ? 'rgba(30, 41, 59, 0.7)' : '#F1F5F9',
                                                borderRadius: 2,
                                                minHeight: 40,
                                                p: 0.5,
                                                '& .MuiTabs-indicator': { display: 'none' },
                                            }}
                                        >
                                            <Tab
                                                value="cash"
                                                label="Cash"
                                                icon={<PaymentsIcon sx={{ fontSize: 16 }} />}
                                                iconPosition="start"
                                                sx={{ minHeight: 36, borderRadius: 1.5, textTransform: 'none', fontWeight: 700, '&.Mui-selected': { bgcolor: '#F59E0B', color: '#0F172A' } }}
                                            />
                                            <Tab
                                                value="upi"
                                                label="UPI"
                                                icon={<QrCode2Icon sx={{ fontSize: 16 }} />}
                                                iconPosition="start"
                                                sx={{ minHeight: 36, borderRadius: 1.5, textTransform: 'none', fontWeight: 700, '&.Mui-selected': { bgcolor: '#F59E0B', color: '#0F172A' } }}
                                            />
                                            <Tab
                                                value="other"
                                                label="Other"
                                                icon={<CreditCardIcon sx={{ fontSize: 16 }} />}
                                                iconPosition="start"
                                                sx={{ minHeight: 36, borderRadius: 1.5, textTransform: 'none', fontWeight: 700, '&.Mui-selected': { bgcolor: '#F59E0B', color: '#0F172A' } }}
                                            />
                                        </Tabs>

                                        {paymentMethod === 'cash' && (
                                            <Alert severity="warning" sx={{ borderRadius: 2, fontWeight: 700 }}>
                                                Collect {formatInr(balanceDue)} in Cash from rider before releasing key.
                                            </Alert>
                                        )}

                                        {paymentMethod === 'upi' && (
                                            <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/70 text-center space-y-2">
                                                {upiQrDataUri && (
                                                    <img
                                                        src={upiQrDataUri}
                                                        alt="UPI Payment QR"
                                                        className="w-44 h-44 mx-auto bg-white p-2 rounded-xl border border-slate-200"
                                                    />
                                                )}
                                                <div className="text-xs font-extrabold text-slate-900">
                                                    Scan to pay {formatInr(balanceDue)} via GPay / PhonePe / Paytm
                                                </div>
                                                <div className="text-[11px] font-semibold text-slate-600">
                                                    UPI ID: {upiId}
                                                </div>
                                                <TextField
                                                    fullWidth
                                                    size="small"
                                                    value={paymentReference}
                                                    onChange={(e) => setPaymentReference(e.target.value)}
                                                    placeholder="Optional UPI UTR / Reference"
                                                    sx={{ bgcolor: '#FFFFFF', borderRadius: 1 }}
                                                />
                                            </div>
                                        )}

                                        {paymentMethod === 'other' && (
                                            <TextField
                                                fullWidth
                                                size="small"
                                                label="Card / POS / Bank Reference (Optional)"
                                                value={paymentReference}
                                                onChange={(e) => setPaymentReference(e.target.value)}
                                                placeholder="Slip / Transaction ID"
                                            />
                                        )}
                                    </Box>
                                )}

                                <TextField
                                    fullWidth
                                    size="small"
                                    label="Handover Note (Optional)"
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    placeholder="Helmets issued, fuel level, remarks..."
                                />

                                <Button
                                    fullWidth
                                    size="large"
                                    variant="contained"
                                    color="success"
                                    disabled={submitting || !physicalDlVerified}
                                    onClick={handleHandover}
                                    startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : <CheckCircleIcon />}
                                    sx={{ py: 1.5, borderRadius: 2.5, fontWeight: 800, textTransform: 'none', fontSize: '0.95rem' }}
                                >
                                    {submitting
                                        ? 'Processing Handover...'
                                        : balanceDue > 0
                                        ? 'Complete Payment & Handover Bike'
                                        : 'Verify DL & Handover Bike'}
                                </Button>
                            </div>
                        )}

                        {/* 1-Tap Return Section (Active / Handed Over) */}
                        {booking.status === 'handed_over' && (
                            <div className={`rounded-2xl border p-4 shadow-sm space-y-3 ${cardBg}`}>
                                <div className="flex items-center gap-2 text-emerald-600 text-xs font-extrabold">
                                    <CheckCircleIcon sx={{ fontSize: 16 }} />
                                    <span>
                                        Physical DL Verified {booking.physical_dl_verified_at ? `• ${formatDate(booking.physical_dl_verified_at)}` : ''}
                                    </span>
                                </div>

                                <TextField
                                    fullWidth
                                    size="small"
                                    type="number"
                                    label="Return Odometer (km)"
                                    value={returnOdometer}
                                    onChange={(e) => setReturnOdometer(e.target.value)}
                                />
                                <TextField
                                    fullWidth
                                    size="small"
                                    label="Return / Damage / Fuel Note (Optional)"
                                    value={returnNotes}
                                    onChange={(e) => setReturnNotes(e.target.value)}
                                />

                                <Button
                                    fullWidth
                                    size="large"
                                    variant="contained"
                                    color="primary"
                                    disabled={submitting}
                                    onClick={handleCompleteReturn}
                                    startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : <AssignmentReturnIcon />}
                                    sx={{ py: 1.5, borderRadius: 2.5, fontWeight: 800, textTransform: 'none', fontSize: '0.95rem' }}
                                >
                                    {submitting ? 'Completing Return...' : 'Complete Return'}
                                </Button>
                            </div>
                        )}

                        {booking.status === 'returned' && (
                            <div className={`rounded-2xl border p-4 text-center space-y-2 ${cardBg}`}>
                                <CheckCircleIcon sx={{ fontSize: 36, color: '#10B981' }} />
                                <Typography variant="subtitle1" fontWeight={800} className={titleText}>
                                    Trip Completed &amp; Bike Returned
                                </Typography>
                                <Button component={Link} href="/admin/bookings" variant="outlined" sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}>
                                    Back to Bookings
                                </Button>
                            </div>
                        )}
                    </>
                )}
            </Box>
        </AdminLayout>
    );
}
