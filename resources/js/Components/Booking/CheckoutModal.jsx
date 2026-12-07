import React, { useState, useEffect, useRef } from 'react';
import { useWebOtp } from '@/hooks/useWebOtp';
import { router, usePage } from '@inertiajs/react';
import { useQuery } from '@tanstack/react-query';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Box,
    Typography,
    RadioGroup,
    Radio,
    FormControlLabel,
    Card,
    CardContent,
    Button,
    Divider,
    Alert,
    CircularProgress,
    Stack,
    IconButton,
    Chip,
    TextField,
    MenuItem,
    Checkbox,
    Link as MuiLink,
    Grid,
    InputAdornment,
    Collapse,
    useTheme,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import PaymentIcon from '@mui/icons-material/Payment';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import SecurityIcon from '@mui/icons-material/Security';
import TimerIcon from '@mui/icons-material/Timer';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import apiClient, { setAuthToken } from '../../api/client';
import GoogleButton from '../Auth/GoogleButton';

/**
 * Generate a client-side RFC4122 v4 UUID.
 */
function generateIdempotencyKey() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
    });
}

export default function CheckoutModal({
    open,
    onClose,
    bike,
    bikeModelId = null,
    startDate,
    endDate,
    pickupStore,
    returnStore,
    selectedAddons = [],
    couponCode = '',
    quote,
    currentUser,
    presentation = 'dialog',
    initialPickupPointId = '',
    initialReturnPointId = '',
    initialCustomPickupLocation = '',
    initialCustomPickupMapsUrl = '',
    initialCustomDropLocation = '',
    initialCustomDropMapsUrl = '',
    pickupTime = '09:00',
    returnTime = '09:00',
    groupItems = [],
    totalSelectedBikes = 1,
    advancePerBike = 100,
    onStateChange = null,
}) {
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const { auth } = usePage().props;
    const [resolvedUser, setResolvedUser] = useState(currentUser || auth?.user || null);
    const activeUser = resolvedUser || currentUser || auth?.user || null;
    const needsRiderContact = !activeUser || !activeUser.phone;

    const [riderName, setRiderName] = useState(activeUser?.name || '');
    const [riderPhone, setRiderPhone] = useState(activeUser?.phone || '');
    const [riderEmail, setRiderEmail] = useState(activeUser?.email || '');
    const [otpChallenge, setOtpChallenge] = useState(null);
    const [otpCode, setOtpCode] = useState('');
    const [resendCountdown, setResendCountdown] = useState(0);

    useEffect(() => {
        if (resendCountdown <= 0) return;
        const interval = setInterval(() => {
            setResendCountdown((prev) => Math.max(0, prev - 1));
        }, 1000);
        return () => clearInterval(interval);
    }, [resendCountdown]);

    useWebOtp(Boolean(otpChallenge), (digits) => {
        setOtpCode(digits);
        handleVerifyOtpAndPay(digits);
    });

    const handleResendOtp = async () => {
        if (resendCountdown > 0 || isSubmitting) return;
        setIsSubmitting(true);
        setErrorMessage('');
        try {
            const finalName = (riderName || activeUser?.name || '').trim();
            const cleanPhone = (riderPhone || '').replace(/\D/g, '');
            const res = await apiClient.post('/auth/checkout-resolve', {
                name: finalName,
                phone: cleanPhone,
                email: (riderEmail || activeUser?.email || '').trim() || undefined,
                verify_phone: true,
            });
            if (res.status === 'otp_required') {
                setOtpChallenge(res);
                setResendCountdown(30);
                setStatusMessage('New verification code sent successfully.');
            }
        } catch (err) {
            setErrorMessage(err.message || 'Failed to resend verification code.');
        } finally {
            setIsSubmitting(false);
        }
    };
    const [billingType, setBillingType] = useState('personal');
    const [showBusinessGstin, setShowBusinessGstin] = useState(false);
    const [billingName, setBillingName] = useState(activeUser?.name || '');
    const [billingAddress, setBillingAddress] = useState('');
    const [billingStateCode, setBillingStateCode] = useState('29');
    const [acceptedTerms, setAcceptedTerms] = useState(false);
    const [billingGstin, setBillingGstin] = useState('');


    const [gateway, setGateway] = useState('phonepe');
    const [paymentOption, setPaymentOption] = useState('advance');
    const [showTaxBreakup, setShowTaxBreakup] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [statusMessage, setStatusMessage] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [heldBooking, setHeldBooking] = useState(null);
    const [pickupPointId, setPickupPointId] = useState(initialPickupPointId ? String(initialPickupPointId) : '');
    const [returnPointId, setReturnPointId] = useState(initialReturnPointId ? String(initialReturnPointId) : '');
    const [pickupDetails, setPickupDetails] = useState(initialCustomPickupLocation || '');
    const [returnDetails, setReturnDetails] = useState(initialCustomDropLocation || '');
    const [pickupMapsUrl, setPickupMapsUrl] = useState(initialCustomPickupMapsUrl || '');
    const [dropMapsUrl, setDropMapsUrl] = useState(initialCustomDropMapsUrl || '');
    const [gpsTarget, setGpsTarget] = useState(null);
    const [gpsError, setGpsError] = useState('');

    const handleUseCurrentLocation = (target) => {
        setGpsError('');
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
            setGpsError('Geolocation is not supported by your browser. Please enter your landmark or Google Maps pin link manually.');
            return;
        }
        setGpsTarget(target);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const lat = Number(pos.coords.latitude.toFixed(6));
                const lng = Number(pos.coords.longitude.toFixed(6));
                const mapsUrl = `https://maps.google.com/?q=${lat},${lng}`;
                if (target === 'pickup') {
                    setPickupMapsUrl(mapsUrl);
                    setPickupDetails((prev) => prev.trim() ? prev : `Current GPS Location (${lat.toFixed(5)}, ${lng.toFixed(5)})`);
                } else {
                    setDropMapsUrl(mapsUrl);
                    setReturnDetails((prev) => prev.trim() ? prev : `Current GPS Location (${lat.toFixed(5)}, ${lng.toFixed(5)})`);
                }
                setGpsTarget(null);
            },
            () => {
                setGpsError('Unable to fetch GPS location. Please allow location access or type your homestay/landmark below.');
                setGpsTarget(null);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };
    const pickupPointsQuery = useQuery({
        queryKey: ['checkout-pickup-points', pickupStore?.id],
        queryFn: () => apiClient.get('/pickup-points', { params: { store_id: pickupStore.id } }),
        enabled: Boolean(open && pickupStore?.id),
        retry: false,
    });
    const returnPointsQuery = useQuery({
        queryKey: ['checkout-return-points', returnStore?.id],
        queryFn: () => apiClient.get('/pickup-points', { params: { store_id: returnStore.id } }),
        enabled: Boolean(open && returnStore?.id),
        retry: false,
    });
    const pickupPoints = (pickupPointsQuery.data?.data || []).filter((point) => point.supports_pickup);
    const returnPoints = (returnPointsQuery.data?.data || []).filter((point) => point.supports_return);

    useEffect(() => {
        if (pickupPoints.length > 0) {
            if (initialPickupPointId && pickupPoints.some((p) => String(p.id) === String(initialPickupPointId))) {
                setPickupPointId(String(initialPickupPointId));
            } else if ((!pickupPointId || !pickupPoints.some((p) => String(p.id) === String(pickupPointId))) && pickupPoints[0]) {
                setPickupPointId(String(pickupPoints[0].id));
            }
        }
    }, [pickupPoints, initialPickupPointId]);

    useEffect(() => {
        if (returnPoints.length > 0) {
            if (initialReturnPointId && returnPoints.some((p) => String(p.id) === String(initialReturnPointId))) {
                setReturnPointId(String(initialReturnPointId));
            } else if ((!returnPointId || !returnPoints.some((p) => String(p.id) === String(returnPointId))) && returnPoints[0]) {
                setReturnPointId(String(returnPoints[0].id));
            }
        }
    }, [returnPoints, initialReturnPointId]);
    const pickupPoint = pickupPoints.find((p) => String(p.id) === pickupPointId);
    const returnPoint = returnPoints.find((p) => String(p.id) === returnPointId);
    const hasPointOptions = pickupPoints.length > 0 && returnPoints.length > 0;
    const pointFeesConfigured = pickupPoint?.pickup_fee != null && returnPoint?.return_fee != null;
    const pointSelectionValid = hasPointOptions && pointFeesConfigured && Boolean(pickupPoint && returnPoint)
        && (pickupPoint.slug === 'hotel-delivery' ? pickupDetails.trim().length >= 5 : true)
        && (returnPoint.slug === 'hotel-delivery' ? returnDetails.trim().length >= 5 : true);
    const requestKey = useRef(null);
    const finalQuote = heldBooking || quote;
    const total = finalQuote ? Number(finalQuote.total_amount || 0) : null;
    const expectedAdvance = Math.round(Number(advancePerBike || 100) * Math.max(1, Number(totalSelectedBikes || 1)));
    const advance = total === null ? expectedAdvance : Math.min(total, expectedAdvance);
    const payNow = total === null ? null : paymentOption === 'advance' ? advance : total;
    const balanceAtPickup = total === null ? null : Math.max(0, total - payNow);
    const [timeLeftSeconds, setTimeLeftSeconds] = useState(0);

    useEffect(() => {
        if (typeof onStateChange === 'function') {
            onStateChange({
                total,
                payNow,
                paymentOption,
                heldBooking,
                isSubmitting,
            });
        }
    }, [total, payNow, paymentOption, heldBooking, isSubmitting, onStateChange]);

    // Use the real server deadline, not an independent 15-minute timer.
    useEffect(() => {
        if (!heldBooking?.held_until) return;
        const refreshRemaining = () => {
            const expiry = Date.parse(heldBooking.held_until);
            setTimeLeftSeconds(Number.isFinite(expiry)
                ? Math.max(0, Math.ceil((expiry - Date.now()) / 1000))
                : 0);
        };
        refreshRemaining();
        const timer = setInterval(refreshRemaining, 1000);
        return () => clearInterval(timer);
    }, [heldBooking?.held_until]);

    const formatTimer = (secs) => {
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    /**
     * Primary action: Create hold with client-side UUID idempotency key,
     * then initiate payment checkout.
     */
    const handleBookAndPay = async () => {
        if (!heldBooking && !pointSelectionValid) {
            setErrorMessage('Choose pickup and return points with configured charges. Hotel/custom requests also need an address.');
            return;
        }
        if (heldBooking && !acceptedTerms) {
            setErrorMessage('Please review and accept the rental terms before payment.');
            return;
        }
        const effectiveBillingType = showBusinessGstin ? 'business' : 'personal';
        const effectiveBillingName = (billingName || riderName || activeUser?.name || '').trim();
        if (effectiveBillingName.length < 2) {
            setErrorMessage('Please enter your full name (at least 2 characters).');
            return;
        }
        if (effectiveBillingType === 'business' && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(billingGstin.trim().toUpperCase())) {
            setErrorMessage('Enter a valid-format GSTIN for the business invoice.');
            return;
        }
        setIsSubmitting(true);
        setErrorMessage('');

        // Step 1: Resolve guest auto-account or missing phone number (e.g. Google login user)
        if (needsRiderContact && !heldBooking) {
            const finalName = (riderName || activeUser?.name || '').trim();
            const cleanPhone = (riderPhone || '').replace(/\D/g, '');
            if (!finalName) {
                setErrorMessage('Please enter the lead rider full name.');
                setIsSubmitting(false);
                return;
            }
            if (cleanPhone.length !== 10 || !/^[6-9]/.test(cleanPhone)) {
                setErrorMessage('Please enter a valid 10-digit WhatsApp mobile number (e.g. 9845123456).');
                setIsSubmitting(false);
                return;
            }

            setStatusMessage('Preparing your customer account...');
            try {
                const resolveRes = await apiClient.post('/auth/checkout-resolve', {
                    name: finalName,
                    phone: cleanPhone,
                    email: (riderEmail || activeUser?.email || '').trim() || undefined,
                    verify_phone: true,
                });

                if (resolveRes.status === 'otp_required') {
                    setOtpChallenge(resolveRes);
                    setResendCountdown(30);
                    setStatusMessage('');
                    setIsSubmitting(false);
                    return;
                }

                if (resolveRes.status === 'authenticated') {
                    if (resolveRes.data?.token) setAuthToken(resolveRes.data.token);
                    if (resolveRes.data?.user) setResolvedUser(resolveRes.data.user);
                }
            } catch (err) {
                setErrorMessage(err.message || 'Could not set up customer account. Please try again.');
                setIsSubmitting(false);
                return;
            }
        }

        await proceedWithHoldAndPay();
    };

    const handleVerifyOtpAndPay = async (overrideCode = null) => {
        const cleanOtp = (overrideCode ?? otpCode).trim();
        if (!otpChallenge?.user_id || cleanOtp.length !== 6) return;
        setIsSubmitting(true);
        setErrorMessage('');
        setStatusMessage('Verifying code...');

        try {
            const verifyRes = await apiClient.post('/auth/checkout-verify-otp', {
                user_id: otpChallenge.user_id,
                otp: cleanOtp,
            });
            if (verifyRes.status === 'authenticated') {
                if (verifyRes.data?.token) setAuthToken(verifyRes.data.token);
                if (verifyRes.data?.user) setResolvedUser(verifyRes.data.user);
                if (verifyRes.csrf_token) {
                    const meta = document.querySelector('meta[name="csrf-token"]');
                    if (meta) meta.setAttribute('content', verifyRes.csrf_token);
                }
                setOtpChallenge(null);
                setOtpCode('');
            } else {
                throw new Error(verifyRes.message || 'Verification could not be completed.');
            }
        } catch (err) {
            setErrorMessage(err.message || 'Invalid or expired verification code. Please check your WhatsApp or Email.');
            setIsSubmitting(false);
            return;
        }

        try {
            await proceedWithHoldAndPay();
        } catch (err) {
            setErrorMessage(err.message || 'Could not reserve vehicle. Please retry.');
            setIsSubmitting(false);
        }
    };

    const proceedWithHoldAndPay = async () => {
        setStatusMessage(heldBooking ? 'Preparing secure payment checkout...' : 'Checking available vehicles and reserving a bike...');

        try {
            let booking = heldBooking;
            if (!booking) {
                // Keep the key stable for a retried hold after network errors.
                if (!requestKey.current) requestKey.current = generateIdempotencyKey();
                const hasGroup = Array.isArray(groupItems) && groupItems.length > 0;
                const holdPayload = {
                    ...(hasGroup
                        ? {
                              items: groupItems.map((i) => ({
                                  bike_model_id: Number(i?.bike_model_id ?? i?.model_id),
                                  quantity: Number(i?.quantity || 1),
                              })),
                          }
                        : bikeModelId
                            ? { bike_model_id: bikeModelId }
                            : { bike_id: bike?.id }),
                    start_date: startDate,
                    end_date: endDate,
                    pickup_time: pickupTime || undefined,
                    return_time: returnTime || undefined,
                    pickup_store_id: Number(pickupStore.id),
                    return_store_id: Number(returnStore.id),
                    pickup_point_id: Number(pickupPointId),
                    return_point_id: Number(returnPointId),
                    pickup_location_details: pickupPoint?.slug === 'hotel-delivery' ? pickupDetails.trim() : null,
                    return_location_details: returnPoint?.slug === 'hotel-delivery' ? returnDetails.trim() : null,
                    custom_pickup_maps_url: pickupPoint?.slug === 'hotel-delivery' && pickupMapsUrl ? pickupMapsUrl : null,
                    custom_drop_maps_url: returnPoint?.slug === 'hotel-delivery' && dropMapsUrl ? dropMapsUrl : null,
                    coupon_code: couponCode.trim() || undefined,
                    addons: selectedAddons,
                };
                const holdRes = await apiClient.post(
                    (hasGroup || bikeModelId) ? '/bookings/model-hold' : '/bookings/hold',
                    holdPayload,
                    { headers: { 'Idempotency-Key': requestKey.current } }
                );
                booking = holdRes.data;
                setHeldBooking(booking);
                setAcceptedTerms(false);

                // Require review for individual bikes AND model bookings.
                // Pickup fees, final allocation and tax may change the initial estimate.
                setStatusMessage('Bike reserved. Review the confirmed total, GST and billing details before payment.');
                setIsSubmitting(false);
                return;
            }
            setStatusMessage(`Reservation ${booking.booking_reference}. Creating ${gateway === 'phonepe' ? 'PhonePe' : 'Razorpay'} payment order...`);

            // 3. Initiate payment order creation on server
            if (booking.held_until && Date.parse(booking.held_until) <= Date.now()) {
                throw new Error('Your reservation hold has expired. Close this dialog and start a new booking.');
            }
            const effectiveBillingType = showBusinessGstin ? 'business' : 'personal';
            const effectiveBillingName = (billingName || riderName || activeUser?.name || 'Customer').trim();
            const effectiveBillingAddress = (billingAddress || `${pickupStore?.city || pickupStore?.name || 'Honnavar'}, Karnataka`).trim();
            const effectiveStateCode = (billingStateCode || '29').trim();

            const checkoutRes = await apiClient.post(`/bookings/${booking.id}/checkout`, {
                gateway: gateway,
                payment_option: paymentOption,
                accept_rental_terms: acceptedTerms,
                billing: {
                    type: effectiveBillingType,
                    name: effectiveBillingName,
                    address: effectiveBillingAddress,
                    state_code: effectiveStateCode,
                    ...(effectiveBillingType === 'business' ? { gstin: billingGstin.trim().toUpperCase() } : {}),
                },
            });

            const paymentData = checkoutRes.data;

            // 4. Handle Gateway Checkout
            if (gateway === 'razorpay') {
                await processRazorpayFlow(booking, paymentData);
            } else {
                await processPhonePeFlow(booking, paymentData);
            }
        } catch (err) {
            setErrorMessage(err.message || 'Failed to complete booking. Please try again.');
            setIsSubmitting(false);
        }
    };

    /**
     * Handle Razorpay standard modal or test simulation.
     */
    const processRazorpayFlow = async (booking, paymentData) => {
        setStatusMessage('Awaiting payment verification...');

        // Check if Razorpay script is loaded on window
        if (typeof window !== 'undefined' && window.Razorpay) {
            const options = {
                key: paymentData.key_id,
                amount: paymentData.amount_paise,
                currency: paymentData.currency || 'INR',
                name: 'GK WhizWheel',
                description: `Rental Booking ${booking.booking_reference}`,
                order_id: paymentData.order_id,
                prefill: {
                    name: currentUser?.name || '',
                    email: currentUser?.email || '',
                    contact: currentUser?.phone || '',
                },
                theme: {
                    color: '#0F172A',
                },
                handler: async function (response) {
                    setStatusMessage('Payment received! Verifying server confirmation...');
                    await awaitBookingConfirmation(booking.id);
                },
                modal: {
                    ondismiss: function () {
                        setIsSubmitting(false);
                        setStatusMessage('Payment cancelled or dismissed. Hold is still active for 15 minutes.');
                    },
                },
            };

            const rzp = new window.Razorpay(options);
            rzp.open();
        } else {
            // Fallback in environments where external Razorpay script is unavailable:
            // Poll for server-to-server confirmation or simulate payment in test/local
            setStatusMessage('Order created! Ready for payment confirmation.');
        }
    };

    /**
     * Handle PhonePe checkout flow.
     */
    const processPhonePeFlow = async (booking, paymentData) => {
        if (paymentData.redirect_url && paymentData.redirect_url !== '#') {
            window.location.href = paymentData.redirect_url;
        } else {
            setStatusMessage('PhonePe transaction initialized! Awaiting webhook confirmation...');
        }
    };

    /**
     * Poll confirm-payment endpoint until booking is confirmed, then navigate to confirmation page.
     */
    const awaitBookingConfirmation = async (bookingId) => {
        let attempts = 0;
        const maxAttempts = 12;

        const interval = setInterval(async () => {
            attempts++;
            try {
                const res = await apiClient.post(`/bookings/${bookingId}/confirm-payment`);
                if (res.success && res.data?.status === 'confirmed') {
                    clearInterval(interval);
                    router.visit(`/bookings/${bookingId}/confirmation`);
                }
            } catch (e) {
                // Keep polling until max attempts
            }

            if (attempts >= maxAttempts) {
                clearInterval(interval);
                // Navigate to confirmation page anyway so customer sees current status
                router.visit(`/bookings/${bookingId}/confirmation`);
            }
        }, 1500);
    };

    /**
     * Local / Testing simulation helper for instant 1-click confirmation testing.
     */
    const handleSimulatePaymentConfirmation = async () => {
        if (!heldBooking) return;
        setIsSubmitting(true);
        setStatusMessage('Simulating server webhook payment confirmation...');

        try {
            const res = await apiClient.post(`/dev/bookings/${heldBooking.id}/simulate-payment`, {
                gateway: gateway,
            });

            if (res.success) {
                router.visit(`/bookings/${heldBooking.id}/confirmation`);
            }
        } catch (err) {
            setErrorMessage(err.message || 'Simulation failed.');
            setIsSubmitting(false);
        }
    };

    const isPage = presentation === 'page';
    const Shell = isPage ? Box : Dialog;

    return (
        <>
            <Shell
            {...(isPage
                ? {
                    sx: {
                        width: '100%',
                        bgcolor: isDark ? '#131D2F' : '#FFFFFF',
                        color: isDark ? '#F8FAFC' : '#0F172A',
                        borderRadius: { xs: 2, md: 3 },
                        overflow: 'hidden',
                    },
                }
                : {
                    open,
                    onClose: isSubmitting ? undefined : onClose,
                    maxWidth: 'md',
                    fullWidth: true,
                    PaperProps: {
                        sx: {
                            borderRadius: { xs: 0, sm: 3 },
                            m: { xs: 0, sm: 2 },
                            width: { xs: '100%', sm: 'calc(100% - 32px)' },
                            maxHeight: { xs: '100dvh', sm: '90vh' },
                            overflowX: 'hidden',
                            bgcolor: isDark ? '#131D2F' : '#FFFFFF',
                            backgroundImage: 'none',
                            border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : 'none',
                        },
                    },
                })}
        >
            <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
                <Box>
                    <Typography variant="h6" sx={{ fontWeight: 800, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                        Confirm & Pay Reservation
                    </Typography>
                    <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B' }}>
                        {Array.isArray(groupItems) && groupItems.length > 0
                            ? `${totalSelectedBikes} Bikes (${groupItems.map((i) => `${i?.quantity || 1}× ${i?.name || 'Bike'}`).join(', ')})`
                            : `${bike?.brand || 'GK'} ${bike?.model_name || bike?.name || 'Rental Bike'}`} • {startDate} to {endDate}
                    </Typography>
                </Box>
                {!isPage && !isSubmitting && (
                    <IconButton onClick={onClose} size="small">
                        <CloseIcon />
                    </IconButton>
                )}
            </DialogTitle>

            <Box sx={{ px: { xs: 2, sm: 3 }, py: 1.5, borderTop: 1, borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'divider' }}>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 0.75 }}>
                    <Chip
                        size="small"
                        label="1. Rider & Location"
                        color={!heldBooking ? 'primary' : 'default'}
                        variant={!heldBooking ? 'filled' : 'outlined'}
                        sx={{
                            fontWeight: 750,
                            ...(heldBooking && {
                                color: isDark ? '#CBD5E1' : '#334155',
                                borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : '#CBD5E1',
                            }),
                        }}
                    />
                    <Chip
                        size="small"
                        label="2. Pricing & GST"
                        color={heldBooking ? 'primary' : 'default'}
                        variant={heldBooking ? 'filled' : 'outlined'}
                        sx={{
                            fontWeight: 750,
                            ...(!heldBooking && {
                                color: isDark ? '#CBD5E1' : '#334155',
                                borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : '#CBD5E1',
                            }),
                        }}
                    />
                    <Chip
                        size="small"
                        label="3. Secure Payment"
                        color={heldBooking ? 'primary' : 'default'}
                        variant="outlined"
                        sx={{
                            fontWeight: 750,
                            ...(!heldBooking && {
                                color: isDark ? '#CBD5E1' : '#334155',
                                borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : '#CBD5E1',
                            }),
                        }}
                    />
                </Box>
                <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : 'text.secondary' }}>
                    {heldBooking
                        ? 'Bike held. Review the final total and payment details before paying.'
                        : 'Add rider, pickup and billing details to receive a confirmed rental quote.'}
                </Typography>
            </Box>
            <DialogContent dividers sx={{ p: { xs: 2, sm: 3 }, borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'divider', overflowX: 'hidden' }}>
                {/* Hold Timer Alert if already held */}
                {heldBooking && (
                    <Alert
                        icon={<TimerIcon fontSize="inherit" />}
                        severity={timeLeftSeconds > 180 ? 'info' : 'warning'}
                        sx={{ mb: 2.5, fontWeight: 600 }}
                    >
                        {timeLeftSeconds > 0 ? 'Reservation hold active' : 'Reservation hold expired'} ({heldBooking.booking_reference}):{' '}
                        <strong>{formatTimer(timeLeftSeconds)}</strong>
                    </Alert>
                )}

                {errorMessage && (
                    <Alert severity="error" sx={{ mb: 2.5 }}>
                        {errorMessage}
                    </Alert>
                )}

                {statusMessage && (
                    <Alert severity="info" sx={{ mb: 2.5 }}>
                        {statusMessage}
                    </Alert>
                )}

                {activeUser && activeUser.phone && !heldBooking && (
                    <Card
                        variant="outlined"
                        sx={{
                            mb: 3,
                            p: 2,
                            borderRadius: 3,
                            borderColor: isDark ? 'rgba(45, 212, 191, 0.3)' : '#99F6E4',
                            bgcolor: isDark ? 'rgba(13, 148, 136, 0.12)' : '#F0FDFA',
                            boxShadow: isDark ? 'none' : '0 2px 10px rgba(13, 148, 136, 0.06)',
                        }}
                    >
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                <Box
                                    sx={{
                                        width: 36,
                                        height: 36,
                                        borderRadius: '50%',
                                        bgcolor: '#0D9488',
                                        color: '#FFFFFF',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                >
                                    <VerifiedUserIcon fontSize="small" />
                                </Box>
                                <Box>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <Typography variant="subtitle2" sx={{ fontWeight: 800, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                            Booking as {activeUser.name || 'Verified Rider'}
                                        </Typography>
                                        <Chip
                                            size="small"
                                            label="Account Verified"
                                            color="success"
                                            variant="filled"
                                            sx={{ height: 20, fontSize: '0.68rem', fontWeight: 750 }}
                                        />
                                    </Box>
                                    <Typography variant="caption" sx={{ color: isDark ? '#5EEAD4' : '#0F766E', fontWeight: 600 }}>
                                        +91 {activeUser.phone} {activeUser.email ? `• ${activeUser.email}` : ''}
                                    </Typography>
                                </Box>
                            </Box>
                            <Button
                                size="small"
                                variant="text"
                                onClick={() => {
                                    const currentFullUrl =
                                        typeof window !== 'undefined'
                                            ? `${window.location.pathname}${window.location.search}`
                                            : '/services/bikes';
                                    router.post('/customer/switch-account', {
                                        intended: currentFullUrl,
                                    });
                                }}
                                sx={{ textTransform: 'none', fontSize: '0.75rem', color: isDark ? '#94A3B8' : '#64748B' }}
                            >
                                Switch
                            </Button>
                        </Box>
                    </Card>
                )}

                {needsRiderContact && !heldBooking && (
                    <Card
                        variant="outlined"
                        sx={{
                            mb: 3,
                            borderRadius: 3,
                            bgcolor: isDark ? 'rgba(15, 23, 42, 0.55)' : '#FFFFFF',
                            borderColor: isDark ? 'rgba(45, 212, 191, 0.45)' : '#0D9488',
                            borderWidth: 1.5,
                            boxShadow: isDark ? 'none' : '0 4px 20px -2px rgba(13, 148, 136, 0.08)',
                            overflow: 'hidden',
                        }}
                    >
                        {/* Section Header Banner */}
                        <Box
                            sx={{
                                px: 2.5,
                                py: 1.5,
                                bgcolor: isDark ? 'rgba(13, 148, 136, 0.16)' : 'rgba(13, 148, 136, 0.06)',
                                borderBottom: isDark ? '1px solid rgba(45, 212, 191, 0.22)' : '1px solid rgba(13, 148, 136, 0.15)',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: 1,
                            }}
                        >
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                <Box
                                    sx={{
                                        width: 28,
                                        height: 28,
                                        borderRadius: '50%',
                                        bgcolor: '#0D9488',
                                        color: '#FFFFFF',
                                        fontWeight: 800,
                                        fontSize: '0.85rem',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                >
                                    1
                                </Box>
                                <Box>
                                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: isDark ? '#F8FAFC' : '#0F172A', lineHeight: 1.2 }}>
                                        Rider &amp; Booking Account
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: isDark ? '#5EEAD4' : '#0F766E', fontWeight: 600 }}>
                                        Instant booking setup • No password needed
                                    </Typography>
                                </Box>
                            </Box>
                            <Chip
                                size="small"
                                icon={<WhatsAppIcon sx={{ fontSize: '16px !important', color: isDark ? '#4ADE80 !important' : '#16A34A !important' }} />}
                                label="Instant WhatsApp Voucher"
                                sx={{
                                    bgcolor: isDark ? 'rgba(34, 197, 94, 0.14)' : '#DCFCE7',
                                    color: isDark ? '#4ADE80' : '#15803D',
                                    fontWeight: 750,
                                    fontSize: '0.75rem',
                                    border: isDark ? '1px solid rgba(34, 197, 94, 0.3)' : '1px solid #BBF7D0',
                                }}
                            />
                        </Box>

                        <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
                            {/* Trust & Policy Assurance Pills */}
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2.5 }}>
                                <Chip
                                    size="small"
                                    label="⚡ Fast OTP Verification"
                                    sx={{
                                        bgcolor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9',
                                        color: isDark ? '#E2E8F0' : '#334155',
                                        border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : 'none',
                                        fontWeight: 650,
                                        fontSize: '0.75rem',
                                    }}
                                />
                                <Chip
                                    size="small"
                                    label="🛡️ Zero Security Deposit"
                                    sx={{
                                        bgcolor: isDark ? 'rgba(45, 212, 191, 0.12)' : '#F0FDFA',
                                        color: isDark ? '#5EEAD4' : '#0F766E',
                                        border: isDark ? '1px solid rgba(45, 212, 191, 0.25)' : 'none',
                                        fontWeight: 650,
                                        fontSize: '0.75rem',
                                    }}
                                />
                                <Chip
                                    size="small"
                                    label="📄 Paperless Digital KYC"
                                    sx={{
                                        bgcolor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F8FAFC',
                                        color: isDark ? '#CBD5E1' : '#475569',
                                        border: isDark ? '1px solid rgba(255, 255, 255, 0.1)' : 'none',
                                        fontWeight: 650,
                                        fontSize: '0.75rem',
                                    }}
                                />
                            </Box>

                            <Grid container spacing={2}>
                                {/* Full Name */}
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        fullWidth
                                        required
                                        size="small"
                                        label="Full Name (Lead Rider)"
                                        placeholder="e.g. Rahul Sharma"
                                        value={riderName}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            setRiderName(val);
                                            if (!billingName || billingName === riderName) {
                                                setBillingName(val);
                                            }
                                        }}
                                        InputProps={{
                                            startAdornment: (
                                                <InputAdornment position="start">
                                                    <PersonOutlinedIcon fontSize="small" sx={{ color: isDark ? '#94A3B8' : '#64748B' }} />
                                                </InputAdornment>
                                            ),
                                        }}
                                        helperText="As printed on Government ID / Driving License"
                                        FormHelperTextProps={{ sx: { fontSize: '0.72rem' } }}
                                    />
                                </Grid>

                                {/* WhatsApp Mobile */}
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        fullWidth
                                        required
                                        size="small"
                                        label="WhatsApp Mobile Number"
                                        placeholder="98765 43210"
                                        value={riderPhone}
                                        onChange={(e) => setRiderPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                                        inputProps={{ maxLength: 10, inputMode: 'tel' }}
                                        InputProps={{
                                            startAdornment: (
                                                <InputAdornment position="start">
                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                        <Typography component="span" sx={{ fontSize: '0.85rem', fontWeight: 700, color: isDark ? '#E2E8F0' : '#334155' }}>
                                                            🇮🇳 +91
                                                        </Typography>
                                                    </Box>
                                                </InputAdornment>
                                            ),
                                            endAdornment: (
                                                <InputAdornment position="end">
                                                    <WhatsAppIcon fontSize="small" sx={{ color: '#25D366' }} />
                                                </InputAdornment>
                                            ),
                                        }}
                                        helperText="Voucher, PIN & pickup location sent here"
                                        FormHelperTextProps={{ sx: { fontSize: '0.72rem' } }}
                                    />
                                </Grid>

                                {/* Email Address */}
                                <Grid size={{ xs: 12 }}>
                                    <TextField
                                        fullWidth
                                        size="small"
                                        type="email"
                                        label="Email Address (Optional)"
                                        placeholder="rahul.sharma@example.com"
                                        value={riderEmail}
                                        onChange={(e) => setRiderEmail(e.target.value)}
                                        InputProps={{
                                            startAdornment: (
                                                <InputAdornment position="start">
                                                    <EmailOutlinedIcon fontSize="small" sx={{ color: isDark ? '#94A3B8' : '#64748B' }} />
                                                </InputAdornment>
                                            ),
                                        }}
                                        helperText="For GST tax invoice receipt & backup reservation copy"
                                        FormHelperTextProps={{ sx: { fontSize: '0.72rem' } }}
                                    />
                                </Grid>
                            </Grid>

                            {/* 1-Tap Google Login Alternative */}
                            {!activeUser && (
                                <Box sx={{ mt: 2.5, pt: 2, borderTop: isDark ? '1px dashed rgba(255, 255, 255, 0.14)' : '1px dashed #E2E8F0' }}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1.5 }}>
                                        <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B', fontWeight: 500 }}>
                                            Already have a Google account?
                                        </Typography>
                                        <GoogleButton
                                            size="small"
                                            fullWidth={false}
                                            label="1-Tap Google Sign-In"
                                            redirect={typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/services/bikes'}
                                        />
                                    </Box>
                                </Box>
                            )}
                        </Box>
                    </Card>
                )}

                {/* Pickup & Drop Location Selector (Verified Landmarks + Google Maps + Custom Homestay/Location) */}
                <Card
                    variant="outlined"
                    sx={{
                        borderRadius: 2,
                        mb: 2.5,
                        p: 2,
                        bgcolor: isDark ? 'rgba(255, 255, 255, 0.02)' : '#FFFFFF',
                        borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#E2E8F0',
                    }}
                >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                        <LocationOnIcon sx={{ fontSize: 18, color: '#F59E0B' }} />
                        <Typography variant="subtitle1" fontWeight={800}>
                            Pickup &amp; Drop Location
                        </Typography>
                    </Box>
                    <Stack spacing={2}>
                        {(pickupPointsQuery.isError || returnPointsQuery.isError) && <Alert severity="error">Unable to load pickup points.</Alert>}
                        <Box>
                            <TextField
                                fullWidth
                                select
                                size="small"
                                label={`Pickup point — ${pickupStore?.city || pickupStore?.name || 'Hub'}`}
                                value={pickupPointId}
                                disabled={Boolean(heldBooking) || !hasPointOptions}
                                onChange={(event) => {
                                    setPickupPointId(event.target.value);
                                    setPickupDetails('');
                                }}
                            >
                                {pickupPoints.map((point) => (
                                    <MenuItem key={point.id} value={String(point.id)}>
                                        {point.name} {point.pickup_fee == null ? '(charge pending)' : Number(point.pickup_fee) === 0 ? '(Free)' : `(+₹${Number(point.pickup_fee).toFixed(0)})`}
                                    </MenuItem>
                                ))}
                            </TextField>
                            {pickupPoint?.google_maps_url && (
                                <MuiLink
                                    href={pickupPoint.google_maps_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    underline="hover"
                                    sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.4, mt: 0.75, fontSize: '0.78rem', fontWeight: 700 }}
                                >
                                    Open in Google Maps <OpenInNewIcon sx={{ fontSize: 13 }} />
                                </MuiLink>
                            )}
                        </Box>

                        {pickupPoint?.slug === 'hotel-delivery' && (
                            <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC', border: 1, borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0' }}>
                                <TextField
                                    fullWidth
                                    required
                                    size="small"
                                    label="Homestay / Hotel Name, Landmark, or Google Maps Pin Link"
                                    placeholder="Enter Homestay, Hotel Name, or Landmark in Honnavar / Murudeshwar..."
                                    value={pickupDetails}
                                    disabled={Boolean(heldBooking)}
                                    onChange={(event) => setPickupDetails(event.target.value)}
                                    inputProps={{ maxLength: 255 }}
                                />
                                <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mt: 1.25 }}>
                                    <Button
                                        type="button"
                                        size="small"
                                        variant="outlined"
                                        disabled={Boolean(heldBooking) || gpsTarget === 'pickup'}
                                        onClick={() => handleUseCurrentLocation('pickup')}
                                        startIcon={gpsTarget === 'pickup' ? <CircularProgress size={14} /> : <MyLocationIcon sx={{ fontSize: 16 }} />}
                                        sx={{ minHeight: 40, borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
                                    >
                                        {gpsTarget === 'pickup' ? 'Locating…' : 'Use Current Location (GPS)'}
                                    </Button>
                                    {pickupMapsUrl && (
                                        <Chip
                                            size="small"
                                            color="success"
                                            label="GPS Pin Attached ✓"
                                            component="a"
                                            href={pickupMapsUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            clickable
                                            sx={{ fontWeight: 700 }}
                                        />
                                    )}
                                </Box>
                                {gpsError && <Alert severity="warning" sx={{ mt: 1 }}>{gpsError}</Alert>}
                                {String(pickupStore?.city || '').toLowerCase().includes('honnavar') && (
                                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mt: 1 }}>
                                        {['2BHK Non-AC (Honnavar Homestay)', '1BHK AC (Honnavar Homestay)', '1BHK Non-AC (Honnavar Homestay)', '1 Room Non-AC (Honnavar Homestay)'].map((stay) => (
                                            <Chip
                                                key={stay}
                                                size="small"
                                                label={stay}
                                                clickable={!heldBooking}
                                                onClick={() => !heldBooking && setPickupDetails(stay)}
                                                variant={pickupDetails === stay ? 'filled' : 'outlined'}
                                                color={pickupDetails === stay ? 'primary' : 'default'}
                                                sx={{ fontSize: '0.7rem', fontWeight: 700 }}
                                            />
                                        ))}
                                    </Box>
                                )}
                            </Box>
                        )}

                        <Box>
                            <TextField
                                fullWidth
                                select
                                size="small"
                                label={`Return point — ${returnStore?.city || returnStore?.name || 'Hub'}`}
                                value={returnPointId}
                                disabled={Boolean(heldBooking) || !hasPointOptions}
                                onChange={(event) => {
                                    setReturnPointId(event.target.value);
                                    setReturnDetails('');
                                }}
                            >
                                {returnPoints.map((point) => (
                                    <MenuItem key={point.id} value={String(point.id)}>
                                        {point.name} {point.return_fee == null ? '(charge pending)' : Number(point.return_fee) === 0 ? '(Free)' : `(+₹${Number(point.return_fee).toFixed(0)})`}
                                    </MenuItem>
                                ))}
                            </TextField>
                            {returnPoint?.google_maps_url && (
                                <MuiLink
                                    href={returnPoint.google_maps_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    underline="hover"
                                    sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.4, mt: 0.75, fontSize: '0.78rem', fontWeight: 700 }}
                                >
                                    Open in Google Maps <OpenInNewIcon sx={{ fontSize: 13 }} />
                                </MuiLink>
                            )}
                        </Box>

                        {returnPoint?.slug === 'hotel-delivery' && (
                            <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC', border: 1, borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0' }}>
                                <TextField
                                    fullWidth
                                    required
                                    size="small"
                                    label="Drop Homestay / Hotel Name, Landmark, or Google Maps Pin Link"
                                    placeholder="Enter Homestay, Hotel Name, or Landmark in Honnavar / Murudeshwar..."
                                    value={returnDetails}
                                    disabled={Boolean(heldBooking)}
                                    onChange={(event) => setReturnDetails(event.target.value)}
                                    inputProps={{ maxLength: 255 }}
                                />
                                <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mt: 1.25 }}>
                                    <Button
                                        type="button"
                                        size="small"
                                        variant="outlined"
                                        disabled={Boolean(heldBooking) || gpsTarget === 'return'}
                                        onClick={() => handleUseCurrentLocation('return')}
                                        startIcon={gpsTarget === 'return' ? <CircularProgress size={14} /> : <MyLocationIcon sx={{ fontSize: 16 }} />}
                                        sx={{ minHeight: 40, borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
                                    >
                                        {gpsTarget === 'return' ? 'Locating…' : 'Use Current Location (GPS)'}
                                    </Button>
                                    {dropMapsUrl && (
                                        <Chip
                                            size="small"
                                            color="success"
                                            label="GPS Pin Attached ✓"
                                            component="a"
                                            href={dropMapsUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            clickable
                                            sx={{ fontWeight: 700 }}
                                        />
                                    )}
                                </Box>
                            </Box>
                        )}
                    </Stack>
                </Card>

                {/* Dialog-only Trip Details Summary */}
                {presentation !== 'page' && (
                    <Card
                        variant="outlined"
                        sx={{
                            mb: 3,
                            bgcolor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#F8FAFC',
                            borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#E2E8F0',
                            borderRadius: 2,
                        }}
                    >
                        <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                Trip Details
                            </Typography>
                            <Stack spacing={0.8}>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <Typography variant="caption" color="text.secondary">Pickup Location:</Typography>
                                    <Typography variant="caption" sx={{ fontWeight: 600, color: isDark ? '#E2E8F0' : '#0F172A' }}>
                                        {pickupStore.name} ({startDate})
                                    </Typography>
                                </Box>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <Typography variant="caption" color="text.secondary">Return Location:</Typography>
                                    <Typography variant="caption" sx={{ fontWeight: 600, color: isDark ? '#E2E8F0' : '#0F172A' }}>
                                        {returnStore.name} ({endDate})
                                    </Typography>
                                </Box>
                            </Stack>
                        </CardContent>
                    </Card>
                )}

                {/* Compact Optional Business GSTIN Toggle */}
                <Box sx={{ mb: 2.5 }}>
                    <Button
                        size="small"
                        type="button"
                        onClick={() => {
                            const next = !showBusinessGstin;
                            setShowBusinessGstin(next);
                            setBillingType(next ? 'business' : 'personal');
                        }}
                        sx={{
                            px: 0,
                            textTransform: 'none',
                            fontWeight: 750,
                            fontSize: '0.82rem',
                            color: isDark ? '#38BDF8' : '#0F766E',
                        }}
                    >
                        {showBusinessGstin ? '− Remove Business GSTIN' : '+ Add Business GSTIN (Optional)'}
                    </Button>
                    <Collapse in={showBusinessGstin}>
                        <Stack spacing={1.5} sx={{ mt: 1.5, p: 2, borderRadius: 2, border: 1, borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E2E8F0' }}>
                            <TextField
                                size="small"
                                required
                                fullWidth
                                label="Registered Company Name"
                                value={billingName}
                                onChange={(e) => setBillingName(e.target.value)}
                                inputProps={{ maxLength: 150 }}
                            />
                            <TextField
                                size="small"
                                required
                                fullWidth
                                label="Business GSTIN"
                                placeholder="29ABCDE1234F1Z5"
                                value={billingGstin}
                                onChange={(e) => setBillingGstin(e.target.value.toUpperCase().slice(0, 15))}
                                inputProps={{ maxLength: 15 }}
                            />
                        </Stack>
                    </Collapse>
                </Box>

                {!heldBooking && (
                    <Alert severity="info" sx={{ mb: 2 }}>
                        Continue to hold your bike and confirm the final rental quote. No payment will start until you review it.
                    </Alert>
                )}
                {heldBooking && (
                    <>
                {/* No refundable security deposit is required for new online bike bookings. */}
                <Alert severity="success" sx={{ mb: 2 }}>
                    No refundable deposit for this online reservation. Choose an advance or full rental payment.
                </Alert>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1.5, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                    Choose payment option
                </Typography>
                <RadioGroup row value={paymentOption} onChange={(e) => setPaymentOption(e.target.value)}
                    sx={{ gap: 1.5, mb: 3 }}>
                    <Card
                        variant="outlined"
                        sx={{
                            flex: '1 1 190px',
                            borderRadius: 2,
                            bgcolor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#FFFFFF',
                            borderColor: paymentOption === 'advance' ? (isDark ? '#F59E0B' : '#C66A42') : (isDark ? 'rgba(255, 255, 255, 0.12)' : '#E2E8F0'),
                        }}
                    >
                        <FormControlLabel value="advance" control={<Radio color="secondary" />}
                            sx={{ m: 0, p: 1.5, alignItems: 'flex-start', width: '100%' }}
                            label={<Box>
                                <Typography fontWeight={800}>Advance Payment</Typography>
                                <Typography variant="body2" color="text.secondary">
                                    Reserve your bike now. Pay the remaining rental amount at pickup.
                                </Typography>
                                <Typography fontWeight={800} sx={{ mt: 1, color: isDark ? '#F59E0B' : '#C66A42' }}>
                                    {total === null ? '₹100' : `Pay now ₹${advance.toLocaleString('en-IN')}`}
                                </Typography>
                            </Box>} />
                    </Card>
                    <Card
                        variant="outlined"
                        sx={{
                            flex: '1 1 190px',
                            borderRadius: 2,
                            bgcolor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#FFFFFF',
                            borderColor: paymentOption === 'full' ? (isDark ? '#F59E0B' : '#C66A42') : (isDark ? 'rgba(255, 255, 255, 0.12)' : '#E2E8F0'),
                        }}
                    >
                        <FormControlLabel value="full" control={<Radio color="secondary" />}
                            sx={{ m: 0, p: 1.5, alignItems: 'flex-start', width: '100%' }}
                            label={<Box>
                                <Typography fontWeight={800}>Full Payment</Typography>
                                <Typography variant="body2" color="text.secondary">
                                    Pay the full rental amount online. No rental balance at pickup.
                                </Typography>
                                <Typography fontWeight={800} sx={{ mt: 1, color: isDark ? '#F59E0B' : '#C66A42' }}>
                                    {total === null ? 'See total after reservation' : `Pay now ₹${total.toLocaleString('en-IN')}`}
                                </Typography>
                            </Box>} />
                    </Card>
                </RadioGroup>
                {finalQuote && (
                    <Alert severity="info" sx={{ mb: 3 }}>
                        {paymentOption === 'advance'
                            ? `Pay ₹${advance.toLocaleString('en-IN')} online and ₹${balanceAtPickup.toLocaleString('en-IN')} at pickup. No deposit.`
                            : `Pay ₹${total.toLocaleString('en-IN')} online. Nothing due for the quoted rental at pickup.`}
                    </Alert>
                )}

                {/* Payment Gateway Selection */}
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                    Select Payment Gateway
                </Typography>

                <RadioGroup value={gateway} onChange={(e) => setGateway(e.target.value)}>
                    <Card
                        variant="outlined"
                        onClick={() => setGateway('phonepe')}
                        sx={{
                            mb: 1.5,
                            borderRadius: 2,
                            borderColor: gateway === 'phonepe' ? '#F59E0B' : (isDark ? 'rgba(255, 255, 255, 0.12)' : '#E2E8F0'),
                            bgcolor: gateway === 'phonepe'
                                ? (isDark ? 'rgba(245, 158, 11, 0.1)' : 'rgba(245, 158, 11, 0.04)')
                                : (isDark ? 'rgba(255, 255, 255, 0.03)' : '#FFFFFF'),
                            cursor: 'pointer',
                        }}
                    >
                        <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 } }}>
                            <FormControlLabel
                                value="phonepe"
                                control={<Radio color="secondary" />}
                                label={
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                        <AccountBalanceWalletIcon sx={{ color: isDark ? '#A78BFA' : '#6739B7' }} />
                                        <Box>
                                            <Typography variant="body2" sx={{ fontWeight: 700, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                                PhonePe Direct Payment
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B' }}>
                                                PhonePe UPI, QR Intent, Credit/Debit Cards &amp; NetBanking
                                            </Typography>
                                        </Box>
                                    </Box>
                                }
                                sx={{ width: '100%', m: 0 }}
                            />
                        </CardContent>
                    </Card>
                </RadioGroup>

                {/* Tax display is entirely server derived; never calculate GST in the browser. */}
                {finalQuote && (
                    <Box
                        sx={{
                            mt: 3,
                            mb: 1,
                            p: 2,
                            border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #E2E8F0',
                            bgcolor: isDark ? 'rgba(255, 255, 255, 0.02)' : 'transparent',
                            borderRadius: 2,
                        }}
                    >
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                Total payable (incl. all taxes)
                            </Typography>
                            <Typography variant="h6" sx={{ fontWeight: 900, color: '#F59E0B' }}>
                                ₹{Number(finalQuote.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </Typography>
                        </Box>
                        {finalQuote.price_breakdown_json?.bike_gst?.status === 'configured' ? (() => {
                            const gst = finalQuote.price_breakdown_json.bike_gst;
                            const gstRate = Number(finalQuote.gst_rate ?? gst.gst_rate_percent ?? 18);
                            const halfRate = (gstRate / 2).toFixed(gstRate % 2 === 0 ? 0 : 1);
                            const cgst = Number(finalQuote.cgst_amount ?? gst.cgst_amount ?? (Number(gst.gst_amount) / 2));
                            const sgst = Number(finalQuote.sgst_amount ?? gst.sgst_amount ?? (Number(gst.gst_amount) - cgst));
                            const sacCode = finalQuote.sac_code || gst.sac_code || '997311';
                            return (
                                <>
                                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                                        <Button
                                            size="small"
                                            onClick={() => setShowTaxBreakup((v) => !v)}
                                            endIcon={
                                                <ExpandMoreIcon
                                                    sx={{
                                                        transform: showTaxBreakup ? 'rotate(180deg)' : 'rotate(0deg)',
                                                        transition: 'transform 0.2s',
                                                    }}
                                                />
                                            }
                                            sx={{ px: 0, textTransform: 'none', fontWeight: 700, fontSize: '0.8rem' }}
                                        >
                                            Tax & Fare Breakup (SAC {sacCode} • {gstRate}% GST)
                                        </Button>
                                        <Chip
                                            size="small"
                                            label={`Incl. ${gstRate}% GST`}
                                            color="success"
                                            variant="outlined"
                                            sx={{ fontWeight: 800, fontSize: '0.7rem', height: 22 }}
                                        />
                                    </Box>
                                    <Collapse in={showTaxBreakup}>
                                        <Box sx={{ pt: 1, pb: 0.5, display: 'flex', flexDirection: 'column', gap: 0.6 }}>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                                                <Typography variant="body2" color="text.secondary">Base Rental (Taxable Value)</Typography>
                                                <Typography variant="body2" fontWeight={700}>
                                                    ₹{Number(finalQuote.taxable_amount ?? gst.taxable_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                                </Typography>
                                            </Box>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                                                <Typography variant="body2" color="text.secondary">CGST ({halfRate}%)</Typography>
                                                <Typography variant="body2" fontWeight={700}>
                                                    ₹{cgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                                </Typography>
                                            </Box>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                                                <Typography variant="body2" color="text.secondary">SGST ({halfRate}%)</Typography>
                                                <Typography variant="body2" fontWeight={700}>
                                                    ₹{sgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                                </Typography>
                                            </Box>
                                        </Box>
                                    </Collapse>
                                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                        {gst.price_mode === 'inclusive'
                                            ? `All prices are inclusive of ${gstRate}% GST. No extra tax is added on top.`
                                            : 'GST has been added to the quoted rental total.'}
                                    </Typography>
                                </>
                            );
                        })() : (
                            <Alert severity="warning">
                                GST details are not configured for bike bookings. The displayed quote does not claim a GST tax amount or constitute a tax invoice.
                            </Alert>
                        )}
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, mt: 1.5, pt: 1, borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #E2E8F0' }}>
                            <Typography variant="body1" fontWeight={800}>Final rental total</Typography>
                            <Typography variant="body1" fontWeight={800}>
                                ₹{Number(total).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </Typography>
                        </Box>
                        <Typography variant="caption" sx={{ display: 'block', mt: 0.75, fontWeight: 700, color: '#10B981' }}>
                            All prices inclusive of GST • ₹0 Security Deposit (1 Free Helmet) • ₹100 Online Advance • Late Return Fee: ₹100/hr
                        </Typography>
                    </Box>
                )}

                <FormControlLabel
                    sx={{ mt: 2, alignItems: 'flex-start' }}
                    control={
                        <Checkbox
                            checked={acceptedTerms}
                            onChange={(event) => setAcceptedTerms(event.target.checked)}
                            inputProps={{ 'aria-label': 'Agree to bike rental terms' }}
                        />
                    }
                    label={
                        <Typography variant="body2">
                            I have reviewed the rental price, pickup and return conditions, and agree to the{' '}
                            <MuiLink href="/rental-terms" target="_blank" rel="noopener noreferrer">
                                bike rental terms
                            </MuiLink>. I understand the amount due at pickup.
                        </Typography>
                    }
                />

                {/* Amount Due Summary */}
                <Box sx={{ mt: 3, pt: 2, borderTop: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #E2E8F0' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                        <Box>
                            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: isDark ? '#F8FAFC' : '#0F172A' }}>
                                Amount to Pay Now
                            </Typography>
                            <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B' }}>
                                No security deposit · Total rental {total === null ? 'calculated at reservation' : `₹${total.toLocaleString('en-IN')}`}
                            </Typography>
                        </Box>
                        <Typography variant="h4" sx={{ fontWeight: 800, color: isDark ? '#38BDF8' : 'primary.main' }}>
                            {payNow === null ? 'After reservation' : `₹${payNow.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
                        </Typography>
                    </Box>
                </Box>
                    </>
                )}
            </DialogContent>

            <DialogActions sx={{ p: 2.5, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                {!heldBooking && !pointFeesConfigured && (
                    <Alert severity="warning" sx={{ width: '100%', fontSize: '0.82rem', fontWeight: 650 }}>
                        The selected pickup or return location has pending fee approval from the branch. Please choose an approved handover point (such as the main hub store) to continue.
                    </Alert>
                )}
                {heldBooking && !acceptedTerms && (
                    <Typography variant="caption" sx={{ color: 'warning.main', fontWeight: 700, textAlign: 'center' }}>
                        Please accept the rental agreement terms to proceed with payment.
                    </Typography>
                )}
                <Button
                    id="checkout-primary-pay-btn"
                    variant="contained"
                    color="secondary"
                    fullWidth
                    size="large"
                    disabled={isSubmitting || (!heldBooking && !pointSelectionValid) || (Boolean(heldBooking) && (timeLeftSeconds <= 0 || !acceptedTerms))}
                    onClick={handleBookAndPay}
                    sx={{
                        py: 1.5,
                        fontWeight: 800,
                        fontSize: '1rem',
                        boxShadow: '0 10px 15px -3px rgba(245, 158, 11, 0.3)',
                    }}
                >
                    {isSubmitting ? (
                        <CircularProgress size={26} color="inherit" />
                    ) : (
                        `Pay ₹${Number(payNow || advance || (totalSelectedBikes * advancePerBike) || 100).toLocaleString('en-IN')} & Get Instant QR Pass →`
                    )}
                </Button>

                {/* Test / Dev Simulation Trigger when hold is active */}
                {import.meta.env.DEV && heldBooking && (
                    <Button
                        variant="outlined"
                        color="primary"
                        fullWidth
                        size="small"
                        onClick={handleSimulatePaymentConfirmation}
                        disabled={isSubmitting}
                        sx={{ fontSize: '0.8125rem' }}
                    >
                        ⚡ Simulate Successful Webhook Payment (Test Mode)
                    </Button>
                )}

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, justifyContent: 'center' }}>
                    <SecurityIcon sx={{ fontSize: 14, color: isDark ? '#94A3B8' : '#64748B' }} />
                    <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B' }}>
                        Secure checkout • Concurrency-safe reservation • No security deposit
                    </Typography>
                </Box>
            </DialogActions>
        </Shell>

        {/* Dedicated OTP Verification Popup Modal */}
        <Dialog
            open={Boolean(otpChallenge)}
            onClose={isSubmitting ? undefined : () => {
                setOtpChallenge(null);
                setOtpCode('');
            }}
            maxWidth="xs"
            fullWidth
            PaperProps={{
                sx: {
                    borderRadius: 3,
                    p: 1,
                    overflowX: 'hidden',
                    bgcolor: isDark ? '#131D2F' : '#FFFFFF',
                    backgroundImage: 'none',
                    border: isDark ? '1px solid rgba(255, 255, 255, 0.12)' : 'none',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
                },
            }}
        >
            <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Box
                        sx={{
                            width: 40,
                            height: 40,
                            borderRadius: 2,
                            bgcolor: isDark ? 'rgba(45, 212, 191, 0.14)' : 'rgba(13, 148, 136, 0.12)',
                            color: isDark ? '#2DD4BF' : '#0D9488',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <VerifiedUserIcon />
                    </Box>
                    <Box>
                        <Typography variant="subtitle1" sx={{ fontWeight: 800, color: isDark ? '#F8FAFC' : '#0F172A', lineHeight: 1.2 }}>
                            Verify Your Account
                        </Typography>
                        <Typography variant="caption" sx={{ color: isDark ? '#5EEAD4' : '#0F766E', fontWeight: 650 }}>
                            Get OTP on WhatsApp or Email
                        </Typography>
                    </Box>
                </Box>
                {!isSubmitting && (
                    <IconButton
                        size="small"
                        onClick={() => {
                            setOtpChallenge(null);
                            setOtpCode('');
                        }}
                    >
                        <CloseIcon fontSize="small" />
                    </IconButton>
                )}
            </DialogTitle>

            <DialogContent sx={{ overflowX: 'hidden', pt: 1, pb: 2 }}>
                <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" sx={{ color: isDark ? '#CBD5E1' : '#475569', mb: 1.5, fontSize: '0.85rem' }}>
                        Enter the 6-digit verification code sent to your contact details:
                    </Typography>

                    <Stack spacing={1}>
                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1.5,
                                p: 1.25,
                                borderRadius: 2,
                                bgcolor: isDark ? 'rgba(34, 197, 94, 0.1)' : '#F0FDF4',
                                border: isDark ? '1px solid rgba(34, 197, 94, 0.25)' : '1px solid #BBF7D0',
                            }}
                        >
                            <WhatsAppIcon sx={{ color: isDark ? '#4ADE80' : '#16A34A', fontSize: 22 }} />
                            <Box>
                                <Typography variant="caption" sx={{ color: isDark ? '#4ADE80' : '#15803D', fontWeight: 750, display: 'block', lineHeight: 1.2 }}>
                                    WhatsApp
                                </Typography>
                                <Typography variant="body2" sx={{ color: isDark ? '#F8FAFC' : '#0F172A', fontWeight: 750, fontSize: '0.875rem' }}>
                                    +91 {otpChallenge?.masked_phone || (riderPhone ? `${riderPhone.slice(0, 2)}******${riderPhone.slice(-2)}` : 'your mobile')}
                                </Typography>
                            </Box>
                        </Box>

                        {(otpChallenge?.masked_email || riderEmail) && (
                            <Box
                                sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 1.5,
                                    p: 1.25,
                                    borderRadius: 2,
                                    bgcolor: isDark ? 'rgba(56, 189, 248, 0.08)' : '#F8FAFC',
                                    border: isDark ? '1px solid rgba(56, 189, 248, 0.25)' : '1px solid #E2E8F0',
                                }}
                            >
                                <EmailOutlinedIcon sx={{ color: isDark ? '#38BDF8' : '#0284C7', fontSize: 22 }} />
                                <Box>
                                    <Typography variant="caption" sx={{ color: isDark ? '#38BDF8' : '#0369A1', fontWeight: 750, display: 'block', lineHeight: 1.2 }}>
                                        Email Inbox
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: isDark ? '#F8FAFC' : '#0F172A', fontWeight: 750, fontSize: '0.875rem' }}>
                                        {otpChallenge?.masked_email || (riderEmail ? `${riderEmail.slice(0, 2)}***@${riderEmail.split('@')[1] || ''}` : 'your email')}
                                    </Typography>
                                </Box>
                            </Box>
                        )}
                    </Stack>

                    <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B', display: 'block', mt: 1, fontSize: '0.72rem' }}>
                        Check your WhatsApp or Email inbox (including spam/junk folder) for the 6-digit code.
                    </Typography>
                </Box>

                {errorMessage && (
                    <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
                        {errorMessage}
                    </Alert>
                )}

                <Box sx={{ my: 2 }}>
                    <TextField
                        fullWidth
                        autoFocus
                        placeholder="• • • • • •"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        onKeyDown={(e) => {
                            if (e.nativeEvent?.isComposing || e.keyCode === 229) return;
                            if (e.key === 'Enter' && otpCode.length === 6 && !isSubmitting) {
                                e.preventDefault();
                                handleVerifyOtpAndPay();
                            }
                        }}
                        inputProps={{
                            maxLength: 6,
                            inputMode: 'numeric',
                            autoComplete: 'one-time-code',
                            style: {
                                textAlign: 'center',
                                fontSize: '1.75rem',
                                fontWeight: 800,
                                letterSpacing: '0.35em',
                                fontFamily: 'monospace',
                                padding: '12px 14px',
                            },
                        }}
                        helperText="Enter 6-digit OTP received on WhatsApp or Email"
                    />
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 1 }}>
                    <Button
                        size="small"
                        variant="text"
                        disabled={resendCountdown > 0 || isSubmitting}
                        onClick={handleResendOtp}
                        startIcon={<RestartAltIcon fontSize="small" />}
                        sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.8rem' }}
                    >
                        {resendCountdown > 0 ? `Resend in ${resendCountdown}s` : 'Resend Code'}
                    </Button>

                    <Button
                        size="small"
                        variant="text"
                        disabled={isSubmitting}
                        onClick={() => {
                            setOtpChallenge(null);
                            setOtpCode('');
                        }}
                        sx={{ textTransform: 'none', color: isDark ? '#94A3B8' : '#64748B', fontSize: '0.8rem' }}
                    >
                        Change mobile number
                    </Button>
                </Box>
            </DialogContent>

            <DialogActions sx={{ px: 3, pb: 2, pt: 0 }}>
                <Button
                    fullWidth
                    variant="contained"
                    color="primary"
                    size="large"
                    disabled={isSubmitting || otpCode.trim().length !== 6}
                    onClick={handleVerifyOtpAndPay}
                    startIcon={isSubmitting ? <CircularProgress size={20} color="inherit" /> : <CheckCircleIcon />}
                    sx={{
                        py: 1.25,
                        fontWeight: 800,
                        borderRadius: 2,
                        fontSize: '1rem',
                        textTransform: 'none',
                        boxShadow: '0 4px 14px rgba(13, 148, 136, 0.3)',
                    }}
                >
                    {isSubmitting ? 'Verifying & Reserving…' : 'Verify & Continue to Reserve'}
                </Button>
            </DialogActions>
        </Dialog>
    </>
);
}
