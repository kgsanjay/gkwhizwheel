import React, { useEffect, useRef, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import axios from 'axios';
import AdminLayout from '../../Layouts/AdminLayout';
import { useQrCameraScanner } from '../../hooks/useQrCameraScanner';
import { useWakeLock } from '@/hooks/useWakeLock';
import FlashlightOnRoundedIcon from '@mui/icons-material/FlashlightOnRounded';
import FlashlightOffRoundedIcon from '@mui/icons-material/FlashlightOffRounded';
import VoiceDictationButton from '@/Components/Common/VoiceDictationButton';
import SignaturePad from '@/Components/Common/SignaturePad';
import InspectionChecklistFields from '@/Components/Common/InspectionChecklistFields';
import WalkInQuickBookModal from '@/Components/Admin/WalkInQuickBookModal';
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
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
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

export default function ScanBooking({ booking = null, pendingPhonepe = null }) {
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const { flash } = usePage().props;

    // Scanner & Lookup State
    const [refInput, setRefInput] = useState('');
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
                // fallback
            }
        }
        router.get('/staff/scan', { ref: val });
    };
    useWakeLock(true);

    const {
        cameraStatus,
        cameraActive,
        cameraError,
        videoRef,
        startCameraScan,
        stopCamera,
        torchSupported,
        torchOn,
        toggleTorch,
    } = useQrCameraScanner(handleNavigateRef);

    // Handover & Settlement State
    const [physicalDlVerified, setPhysicalDlVerified] = useState(false);
    const [settlementMode, setSettlementMode] = useState('phonepe'); // 'phonepe' | 'cash'
    const [notes, setNotes] = useState('');
    const [signatureDataUrl, setSignatureDataUrl] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState('');

    // Live Balance + PhonePe QR State
    const initialPaid = Number(booking?.paid_amount ?? 0);
    const initialTotal = Number(booking?.total_amount ?? 0);
    const initialBalance = Math.max(0, Number(booking?.balance_due ?? (initialTotal - initialPaid)));
    const [livePaidAmount, setLivePaidAmount] = useState(initialPaid);
    const [liveBalanceDue, setLiveBalanceDue] = useState(initialBalance);
    const [settledViaLabel, setSettledViaLabel] = useState(null);
    const [phonepeSession, setPhonepeSession] = useState(pendingPhonepe);
    const [initiatingPhonepe, setInitiatingPhonepe] = useState(false);
    const [cashConfirming, setCashConfirming] = useState(false);
    const [copiedLink, setCopiedLink] = useState(false);

    // Handover & Return Inspection State
    const [pickupOdometer, setPickupOdometer] = useState(
        booking?.pickup_odometer != null
            ? String(booking.pickup_odometer)
            : booking?.bike?.odometer_reading != null
                ? String(booking.bike.odometer_reading)
                : ''
    );
    const [pickupFuelLevel, setPickupFuelLevel] = useState(booking?.pickup_fuel_level || 'Full');
    const [helmetsIssued, setHelmetsIssued] = useState(booking?.helmets_issued ?? 1);
    const [handoverPhotos, setHandoverPhotos] = useState([]);
    const [walkInOpen, setWalkInOpen] = useState(false);

    // Return State
    const [returnOdometer, setReturnOdometer] = useState(
        booking?.bike?.odometer_reading != null ? String(booking.bike.odometer_reading) : ''
    );
    const [returnFuelLevel, setReturnFuelLevel] = useState('Full');
    const [returnPhotos, setReturnPhotos] = useState([]);
    const [returnNotes, setReturnNotes] = useState('');

    useEffect(() => {
        const p = Number(booking?.paid_amount ?? 0);
        const t = Number(booking?.total_amount ?? 0);
        const b = Math.max(0, Number(booking?.balance_due ?? (t - p)));
        setPhysicalDlVerified(false);
        setCheckedUnitIds({});
        setSettlementMode('phonepe');
        setNotes('');
        setFormError('');
        setLivePaidAmount(p);
        setLiveBalanceDue(b);
        setSettledViaLabel(null);
        setPhonepeSession(pendingPhonepe);
        setPickupOdometer(
            booking?.pickup_odometer != null
                ? String(booking.pickup_odometer)
                : booking?.bike?.odometer_reading != null
                    ? String(booking.bike.odometer_reading)
                    : ''
        );
        setPickupFuelLevel(booking?.pickup_fuel_level || 'Full');
        setHelmetsIssued(booking?.helmets_issued ?? 1);
        setHandoverPhotos([]);
        setReturnOdometer(booking?.bike?.odometer_reading != null ? String(booking.bike.odometer_reading) : '');
        setReturnFuelLevel('Full');
        setReturnPhotos([]);
        setReturnNotes('');
    }, [booking?.id]);

    // Auto-initiate PhonePe QR when booking is confirmed with balance > 0 and PhonePe tab is active
    useEffect(() => {
        if (
            !booking ||
            booking.status !== 'confirmed' ||
            liveBalanceDue <= 0 ||
            settlementMode !== 'phonepe' ||
            phonepeSession?.qr_data_uri ||
            initiatingPhonepe
        ) {
            return;
        }

        let cancelled = false;
        setInitiatingPhonepe(true);
        axios
            .post(`/staff/bookings/${booking.id}/initiate-phonepe-balance`)
            .then((res) => {
                if (cancelled) return;
                if (res.data?.already_paid) {
                    setLiveBalanceDue(0);
                    setSettledViaLabel('PhonePe (Auto-Verified)');
                } else if (res.data?.success) {
                    setPhonepeSession({
                        transaction_id: res.data.transaction_id,
                        redirect_url: res.data.redirect_url,
                        qr_data_uri: res.data.qr_data_uri,
                    });
                } else {
                    setFormError(res.data?.message || 'Unable to generate PhonePe QR.');
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    setFormError(err.response?.data?.message || 'Failed to initiate PhonePe QR.');
                }
            })
            .finally(() => {
                if (!cancelled) setInitiatingPhonepe(false);
            });

        return () => {
            cancelled = true;
        };
    }, [booking?.id, booking?.status, liveBalanceDue, settlementMode]);

    // Poll PhonePe payment-status every 3 seconds while waiting for customer payment
    useEffect(() => {
        if (!booking || booking.status !== 'confirmed' || liveBalanceDue <= 0 || settlementMode !== 'phonepe' || !phonepeSession) {
            return;
        }

        const interval = setInterval(async () => {
            try {
                const res = await axios.get(`/staff/bookings/${booking.id}/payment-status`);
                if (res.data?.auto_verified || Number(res.data?.balance_due ?? 1) <= 0) {
                    setLivePaidAmount(Number(res.data.paid_amount ?? initialTotal));
                    setLiveBalanceDue(0);
                    setSettledViaLabel('Paid via PhonePe (Auto-Verified)');
                    clearInterval(interval);
                }
            } catch {
                // silent poll retry
            }
        }, 3000);

        return () => clearInterval(interval);
    }, [booking?.id, booking?.status, liveBalanceDue, settlementMode, phonepeSession?.transaction_id]);

    const handleConfirmCashReceived = async () => {
        setFormError('');
        setCashConfirming(true);
        try {
            const res = await axios.post(`/staff/bookings/${booking.id}/confirm-cash-balance`);
            if (res.data?.success) {
                setLivePaidAmount(Number(res.data.paid_amount ?? initialTotal));
                setLiveBalanceDue(0);
                setSettledViaLabel('Cash Received at Desk');
            }
        } catch (err) {
            setFormError(err.response?.data?.message || 'Unable to confirm cash payment.');
        } finally {
            setCashConfirming(false);
        }
    };

    const bookingItems = Array.isArray(booking?.items) ? booking.items : [];
    const totalBikesCount = Math.max(1, bookingItems.length || Number(booking?.items_count || 1));
    const isGroupBooking = totalBikesCount > 1 && bookingItems.length > 1;
    const [checkedUnitIds, setCheckedUnitIds] = useState({});
    const allGroupDlsVerified = isGroupBooking
        ? bookingItems.every((u) => Boolean(checkedUnitIds[u.id || u.bike_id]))
        : physicalDlVerified;

    const handleHandover = () => {
        setFormError('');
        if (!allGroupDlsVerified) {
            setFormError(
                isGroupBooking
                    ? `Please verify original Driving Licences for all ${totalBikesCount} riders.`
                    : 'Please confirm the original Driving Licence was physically verified at the desk.'
            );
            return;
        }
        if (liveBalanceDue > 0) {
            setFormError('Please settle the remaining balance via PhonePe or Cash before handover.');
            return;
        }
        if (!signatureDataUrl) {
            setFormError('Please capture customer signature before completing Vehicle Handover.');
            return;
        }

        setSubmitting(true);
        const formData = new FormData();
        formData.append('physical_dl_verified', '1');
        if (notes.trim()) formData.append('notes', notes.trim());
        formData.append('signature', signatureDataUrl);
        if (pickupOdometer !== '') formData.append('pickup_odometer', String(Number(pickupOdometer)));
        if (pickupFuelLevel) formData.append('pickup_fuel_level', pickupFuelLevel);
        formData.append('helmets_issued', String(Number(helmetsIssued || 1)));
        handoverPhotos.forEach((p) => {
            if (p?.file) formData.append('condition_photos[]', p.file);
        });

        router.post(
            `/staff/scan/${booking.booking_reference}/handover`,
            formData,
            {
                forceFormData: true,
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
        const formData = new FormData();
        if (returnOdometer !== '') formData.append('odometer_reading', String(Number(returnOdometer)));
        if (returnFuelLevel) formData.append('return_fuel_level', returnFuelLevel);
        if (returnNotes.trim()) formData.append('notes', returnNotes.trim());
        returnPhotos.forEach((p) => {
            if (p?.file) formData.append('condition_photos[]', p.file);
        });

        router.post(
            `/staff/scan/${booking.booking_reference}/return`,
            formData,
            {
                forceFormData: true,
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
    const payLink = phonepeSession?.redirect_url || '';
    const whatsappPayHref = cleanPhone && payLink
        ? `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(`Hi ${booking?.user?.name || ''}, please complete the remaining ₹${liveBalanceDue} balance for booking #${booking?.booking_reference} via PhonePe: ${payLink}`)}`
        : null;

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
                        <div className="flex items-center gap-2">
                            <Button
                                size="small"
                                variant="contained"
                                color="success"
                                onClick={() => setWalkInOpen(true)}
                                sx={{ textTransform: 'none', fontWeight: 800, borderRadius: 2 }}
                            >
                                + Walk-In Booking
                            </Button>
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
                    </div>

                    {cameraStatus === 'requesting' && (
                        <div className="mb-3 p-4 rounded-xl border border-blue-200 dark:border-blue-500/30 bg-blue-50/70 dark:bg-blue-950/30 text-center">
                            <CircularProgress size={24} sx={{ mb: 1 }} />
                            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                                G.K. WhizWheel needs rear camera access to scan customer QR Ground Passes...
                            </p>
                        </div>
                    )}

                    {cameraStatus === 'prompt' && (
                        <div className="mb-3 p-3.5 rounded-xl border border-blue-200 dark:border-blue-500/30 bg-blue-50/60 dark:bg-blue-950/30 space-y-2.5">
                            <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                                {cameraError || 'G.K. WhizWheel needs rear camera access to scan customer QR Ground Passes.'}
                            </p>
                            <button
                                type="button"
                                onClick={startCameraScan}
                                className="w-full min-h-[52px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
                            >
                                <QrCodeScannerIcon sx={{ fontSize: 20 }} />
                                <span>Allow Camera Access to Scan QR Pass</span>
                            </button>
                        </div>
                    )}

                    {cameraStatus === 'denied' && (
                        <div className="mb-3 p-3.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/80 dark:bg-rose-950/30 space-y-2">
                            <p className="text-xs font-extrabold text-rose-800 dark:text-rose-200">
                                Camera Permission Blocked
                            </p>
                            <ul className="text-[11px] text-rose-700 dark:text-rose-300 space-y-1 list-disc pl-4">
                                <li><strong>iOS Safari:</strong> Settings → Safari → Camera → Allow</li>
                                <li><strong>Android Chrome:</strong> Lock icon in address bar → Permissions → Camera → Allow</li>
                            </ul>
                            <Button
                                size="small"
                                variant="outlined"
                                color="error"
                                onClick={startCameraScan}
                                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, minHeight: 38 }}
                            >
                                Retry Camera
                            </Button>
                        </div>
                    )}

                    {cameraStatus === 'unsupported' && cameraError && (
                        <Alert severity="info" sx={{ mb: 2, borderRadius: 2, fontSize: '0.8rem' }}>
                            {cameraError}
                        </Alert>
                    )}

                    {cameraActive && cameraError && (
                        <Alert severity="info" sx={{ mb: 2, borderRadius: 2, fontSize: '0.8rem' }}>
                            {cameraError}
                        </Alert>
                    )}

                    {cameraActive && (
                        <Box className="relative mb-3 rounded-xl overflow-hidden bg-black">
                            <video ref={videoRef} className="w-full h-56 object-cover" playsInline muted />
                            {torchSupported && (
                                <button
                                    type="button"
                                    onClick={toggleTorch}
                                    className={`absolute bottom-3 right-3 min-h-[40px] px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-lg backdrop-blur-md transition cursor-pointer ${
                                        torchOn
                                            ? 'bg-amber-500 text-slate-950'
                                            : 'bg-slate-900/80 text-white border border-white/20'
                                    }`}
                                >
                                    {torchOn ? <FlashlightOffRoundedIcon sx={{ fontSize: 16 }} /> : <FlashlightOnRoundedIcon sx={{ fontSize: 16 }} />}
                                    <span>{torchOn ? 'Flashlight Off' : 'Flashlight'}</span>
                                </button>
                            )}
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
                            inputProps={{ style: { fontSize: '16px' } }}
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

                            <div className="flex items-center gap-2 min-w-0">
                                <TwoWheelerIcon sx={{ color: '#F59E0B' }} />
                                <div className="min-w-0">
                                    <div className={`text-sm font-extrabold truncate ${titleText}`}>
                                        {isGroupBooking
                                            ? `${totalBikesCount} Bikes Reserved (Group)`
                                            : `${booking.bike?.brand || ''} ${booking.bike?.model || booking.bike?.model_name || ''}`.trim()}
                                    </div>
                                    {isGroupBooking ? (
                                        <div className="flex flex-wrap gap-1.5 mt-1">
                                            {bookingItems.map((u) => (
                                                <span
                                                    key={u.id || u.bike_id}
                                                    className={`px-2 py-0.5 rounded text-[11px] font-bold ${isDark ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-700'}`}
                                                >
                                                    {u.model_name || 'Bike'} · {u.registration_number || 'RTO'}
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className={`text-xs font-bold ${mutedText}`}>
                                            {booking.bike?.registration_number} • {booking.pickup_store?.name}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className={`text-xs font-semibold ${mutedText}`}>
                                {formatDate(booking.start_date)} → {formatDate(booking.end_date)}
                            </div>
                            {(booking.pickup_point?.name || booking.pickup_location_details) && (
                                <div className="text-xs font-bold text-amber-600 dark:text-amber-400">
                                    Handover Spot: {booking.pickup_point?.name || 'Custom'}{booking.pickup_location_details ? ` — ${booking.pickup_location_details}` : ''}
                                    {(booking.custom_pickup_maps_url || booking.pickup_point?.google_maps_url) && (
                                        <a href={booking.custom_pickup_maps_url || booking.pickup_point.google_maps_url} target="_blank" rel="noreferrer" className="ml-2 underline text-blue-600 dark:text-blue-400">
                                            Open GPS Pin in Google Maps ↗
                                        </a>
                                    )}
                                </div>
                            )}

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
                                            href={`https://wa.me/91${cleanPhone}?text=${encodeURIComponent(
                                                `Hi ${booking.user?.name || 'Rider'}, your GK WhizWheel Pass #${booking.booking_reference} is ready!\n` +
                                                `Pickup: ${booking.pickup_location_details ? `${booking.pickup_point?.name || booking.pickup_store?.name || 'Hub'} (${booking.pickup_location_details})` : (booking.pickup_point?.name || booking.pickup_store?.name || 'Hub')}\n` +
                                                (booking.pickup_point?.google_maps_url ? `Maps: ${booking.pickup_point.google_maps_url}\n` : '') +
                                                `QR Pass: ${typeof window !== 'undefined' ? `${window.location.origin}/bookings/${booking.id}/confirmation` : ''}`
                                            )}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            size="small"
                                            variant="outlined"
                                            color="success"
                                            startIcon={<WhatsAppIcon />}
                                            sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
                                        >
                                            Send Pass on WhatsApp ↗
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Payment Breakdown Card */}
                        <div className={`rounded-2xl border p-4 shadow-sm space-y-2 ${cardBg}`}>
                            <div className="flex items-center justify-between text-sm">
                                <span className={mutedText}>Total Fare (Incl. taxes)</span>
                                <span className={`font-bold ${titleText}`}>{formatInr(initialTotal)}</span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                                <span className={mutedText}>Paid</span>
                                <span className="font-bold text-emerald-600">{formatInr(livePaidAmount)}</span>
                            </div>
                            <Divider />
                            <div className="flex items-center justify-between pt-1">
                                <span className={`text-sm font-extrabold ${titleText}`}>Remaining Balance Due</span>
                                {liveBalanceDue > 0 ? (
                                    <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 font-black text-base">
                                        {formatInr(liveBalanceDue)}
                                    </span>
                                ) : (
                                    <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-extrabold text-xs">
                                        {settledViaLabel || 'Paid in Full'}
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Handover & Two-Mode Settlement (Confirmed) */}
                        {booking.status === 'confirmed' && (
                            <div className={`rounded-2xl border p-4 shadow-sm space-y-4 ${cardBg}`}>
                                {liveBalanceDue <= 0 && settledViaLabel && (
                                    <Alert severity="success" sx={{ borderRadius: 2, fontWeight: 800 }}>
                                        {formatInr(initialTotal)} Settled — {settledViaLabel}
                                    </Alert>
                                )}

                                {liveBalanceDue > 0 && (
                                    <Box className="space-y-3">
                                        <Typography variant="subtitle2" fontWeight={800} className={titleText}>
                                            Settle Remaining Balance ({formatInr(liveBalanceDue)})
                                        </Typography>

                                        <Tabs
                                            value={settlementMode}
                                            onChange={(_, val) => setSettlementMode(val)}
                                            variant="fullWidth"
                                            sx={{
                                                bgcolor: isDark ? 'rgba(30, 41, 59, 0.7)' : '#F1F5F9',
                                                borderRadius: 2,
                                                minHeight: 42,
                                                p: 0.5,
                                                '& .MuiTabs-indicator': { display: 'none' },
                                            }}
                                        >
                                            <Tab
                                                value="phonepe"
                                                label="PhonePe QR (Auto)"
                                                icon={<QrCode2Icon sx={{ fontSize: 16 }} />}
                                                iconPosition="start"
                                                sx={{ minHeight: 36, borderRadius: 1.5, textTransform: 'none', fontWeight: 700, '&.Mui-selected': { bgcolor: '#F59E0B', color: '#0F172A' } }}
                                            />
                                            <Tab
                                                value="cash"
                                                label="Cash at Desk"
                                                icon={<PaymentsIcon sx={{ fontSize: 16 }} />}
                                                iconPosition="start"
                                                sx={{ minHeight: 36, borderRadius: 1.5, textTransform: 'none', fontWeight: 700, '&.Mui-selected': { bgcolor: '#F59E0B', color: '#0F172A' } }}
                                            />
                                        </Tabs>

                                        {settlementMode === 'phonepe' && (
                                            <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/80 text-center space-y-2.5">
                                                {initiatingPhonepe ? (
                                                    <div className="py-6 flex flex-col items-center gap-2 text-slate-700 text-xs font-bold">
                                                        <CircularProgress size={26} color="success" />
                                                        <span>Generating PhonePe QR...</span>
                                                    </div>
                                                ) : phonepeSession?.qr_data_uri ? (
                                                    <>
                                                        <img
                                                            src={phonepeSession.qr_data_uri}
                                                            alt="PhonePe Payment QR"
                                                            className="w-44 h-44 mx-auto bg-white p-2 rounded-xl border border-slate-200"
                                                        />
                                                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold animate-pulse">
                                                            <CircularProgress size={12} color="inherit" />
                                                            <span>Waiting for customer payment ({formatInr(liveBalanceDue)})...</span>
                                                        </div>
                                                        <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
                                                            {payLink && (
                                                                <Button
                                                                    size="small"
                                                                    variant="outlined"
                                                                    startIcon={<ContentCopyIcon />}
                                                                    onClick={() => {
                                                                        navigator.clipboard?.writeText(payLink);
                                                                        setCopiedLink(true);
                                                                        setTimeout(() => setCopiedLink(false), 2000);
                                                                    }}
                                                                    sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, bgcolor: '#FFFFFF' }}
                                                                >
                                                                    {copiedLink ? 'Copied Pay Link' : 'Copy Pay Link'}
                                                                </Button>
                                                            )}
                                                            {whatsappPayHref && (
                                                                <Button
                                                                    component="a"
                                                                    href={whatsappPayHref}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    size="small"
                                                                    variant="contained"
                                                                    color="success"
                                                                    startIcon={<WhatsAppIcon />}
                                                                    sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
                                                                >
                                                                    Send WhatsApp Pay Link
                                                                </Button>
                                                            )}
                                                        </div>
                                                    </>
                                                ) : (
                                                    <div className="text-xs font-semibold text-slate-600 py-3">
                                                        PhonePe QR unavailable. Switch to Cash at Desk if needed.
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {settlementMode === 'cash' && (
                                            <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50 space-y-2.5">
                                                <div className="text-sm font-extrabold text-amber-950">
                                                    Collect {formatInr(liveBalanceDue)} Cash from Rider
                                                </div>
                                                <Button
                                                    fullWidth
                                                    variant="contained"
                                                    color="warning"
                                                    disabled={cashConfirming}
                                                    onClick={handleConfirmCashReceived}
                                                    startIcon={cashConfirming ? <CircularProgress size={16} color="inherit" /> : <PaymentsIcon />}
                                                    sx={{ fontWeight: 800, textTransform: 'none', borderRadius: 2 }}
                                                >
                                                    {cashConfirming ? 'Recording Cash...' : `Confirm ${formatInr(liveBalanceDue)} Cash Received`}
                                                </Button>
                                            </div>
                                        )}
                                    </Box>
                                )}

                                {/* Offline Physical DL Verification */}
                                <Box
                                    sx={{
                                        p: 1.5,
                                        borderRadius: 2,
                                        border: '1px solid',
                                        borderColor: physicalDlVerified ? 'success.main' : 'warning.main',
                                        bgcolor: physicalDlVerified ? 'rgba(16, 185, 129, 0.08)' : 'rgba(245, 158, 11, 0.08)',
                                    }}
                                >
                                    {isGroupBooking ? (
                                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                                                <BadgeIcon fontSize="small" color={allGroupDlsVerified ? 'success' : 'warning'} />
                                                <Typography variant="body2" fontWeight={800}>
                                                    Original Driving Licences verified for all {totalBikesCount} riders
                                                </Typography>
                                            </Box>
                                            {bookingItems.map((u, idx) => {
                                                const key = u.id || u.bike_id;
                                                const isChecked = Boolean(checkedUnitIds[key]);
                                                return (
                                                    <FormControlLabel
                                                        key={key}
                                                        control={
                                                            <Checkbox
                                                                checked={isChecked}
                                                                onChange={(e) => {
                                                                    const checked = e.target.checked;
                                                                    setCheckedUnitIds((prev) => {
                                                                        const next = { ...prev, [key]: checked };
                                                                        setPhysicalDlVerified(bookingItems.every((item) => Boolean(next[item.id || item.bike_id])));
                                                                        return next;
                                                                    });
                                                                }}
                                                                color="success"
                                                            />
                                                        }
                                                        label={
                                                            <Typography variant="body2" fontWeight={700}>
                                                                Rider #{idx + 1}: {u.brand || ''} {u.model_name || 'Bike'} ({u.registration_number || 'RTO'})
                                                            </Typography>
                                                        }
                                                    />
                                                );
                                            })}
                                        </Box>
                                    ) : (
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
                                    )}
                                </Box>

                                <InspectionChecklistFields
                                    mode="handover"
                                    odometer={pickupOdometer}
                                    onOdometerChange={setPickupOdometer}
                                    fuelLevel={pickupFuelLevel}
                                    onFuelLevelChange={setPickupFuelLevel}
                                    helmetsIssued={helmetsIssued}
                                    onHelmetsIssuedChange={setHelmetsIssued}
                                    photos={handoverPhotos}
                                    onPhotosChange={setHandoverPhotos}
                                />

                                <div>
                                    <div className="flex items-center justify-between mb-1">
                                        <Typography variant="caption" fontWeight={700} color="text.secondary">
                                            Handover Note (Optional)
                                        </Typography>
                                        <VoiceDictationButton
                                            onTranscript={(text) => setNotes((prev) => (prev ? `${prev.trimEnd()} ${text}` : text))}
                                        />
                                    </div>
                                    <TextField
                                        fullWidth
                                        size="small"
                                        value={notes}
                                        onChange={(e) => setNotes(e.target.value)}
                                        placeholder="Helmets issued, fuel level, remarks..."
                                    />
                                </div>

                                <SignaturePad onChange={setSignatureDataUrl} />

                                <Button
                                    fullWidth
                                    size="large"
                                    variant="contained"
                                    color="success"
                                    disabled={submitting || !physicalDlVerified || liveBalanceDue > 0}
                                    onClick={handleHandover}
                                    startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : <CheckCircleIcon />}
                                    sx={{ py: 1.5, borderRadius: 2.5, fontWeight: 800, textTransform: 'none', fontSize: '0.95rem' }}
                                >
                                    {submitting ? 'Confirming Handover...' : 'Confirm Handover & Start Trip'}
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
                                {booking.agreement_signature_url && (
                                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white p-2.5">
                                        <p className="text-[11px] font-bold text-slate-500 mb-1">Captured Customer Signature</p>
                                        <img src={booking.agreement_signature_url} alt="Customer Signature" className="max-h-16 object-contain" />
                                    </div>
                                )}

                                <InspectionChecklistFields
                                    mode="return"
                                    odometer={returnOdometer}
                                    onOdometerChange={setReturnOdometer}
                                    fuelLevel={returnFuelLevel}
                                    onFuelLevelChange={setReturnFuelLevel}
                                    photos={returnPhotos}
                                    onPhotosChange={setReturnPhotos}
                                    pickupSummary={{
                                        odometer: booking.pickup_odometer ?? booking.bike?.odometer_reading,
                                        fuelLevel: booking.pickup_fuel_level,
                                        helmetsIssued: booking.helmets_issued,
                                        photos: booking.handover_photos,
                                        overdueHours: booking.overdue_hours,
                                        estimatedLateFee: booking.estimated_late_fee,
                                    }}
                                />
                                <div>
                                    <div className="flex items-center justify-between mb-1">
                                        <Typography variant="caption" fontWeight={700} color="text.secondary">
                                            Return / Damage / Fuel Note (Optional)
                                        </Typography>
                                        <VoiceDictationButton
                                            onTranscript={(text) => setReturnNotes((prev) => (prev ? `${prev.trimEnd()} ${text}` : text))}
                                        />
                                    </div>
                                    <TextField
                                        fullWidth
                                        size="small"
                                        value={returnNotes}
                                        onChange={(e) => setReturnNotes(e.target.value)}
                                    />
                                </div>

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
            <WalkInQuickBookModal
                open={walkInOpen}
                onClose={() => setWalkInOpen(false)}
                optionsUrl="/staff/walk-in-options"
                submitUrl="/staff/walk-in"
                onCreated={(res) => {
                    if (res?.booking_reference) {
                        router.visit(`/staff/scan/${res.booking_reference}`);
                    }
                }}
            />
        </AdminLayout>
    );
}
