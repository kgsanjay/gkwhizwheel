import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
    Alert,
    Box,
    Button,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Divider,
    FormControl,
    Grid,
    InputAdornment,
    InputLabel,
    MenuItem,
    Select,
    TextField,
    ToggleButton,
    ToggleButtonGroup,
    Typography,
} from '@mui/material';
import DirectionsBikeIcon from '@mui/icons-material/DirectionsBike';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

function todayIso() {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function tomorrowIso() {
    const now = new Date(Date.now() + 86400000);
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export default function WalkInQuickBookModal({
    open,
    onClose,
    optionsUrl = '/admin/walk-in-options',
    submitUrl = '/admin/bookings/walk-in',
    onCreated,
}) {
    const [loadingOptions, setLoadingOptions] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [options, setOptions] = useState({ stores: [], bikes: [], pickup_points: [] });
    const [createdResult, setCreatedResult] = useState(null);

    const [form, setForm] = useState({
        store_id: '',
        bike_id: '',
        customer_name: '',
        customer_phone: '',
        driving_licence_number: '',
        start_date: todayIso(),
        end_date: tomorrowIso(),
        pickup_time: '09:00',
        return_time: '08:00',
        pickup_point_id: '',
        return_point_id: '',
        payment_mode: 'cash',
    });

    useEffect(() => {
        if (!open) return;
        setError('');
        setCreatedResult(null);
        setLoadingOptions(true);
        axios
            .get(optionsUrl)
            .then((res) => {
                const data = res.data || { stores: [], bikes: [], pickup_points: [] };
                setOptions(data);
                const defaultStoreId = data.stores?.[0]?.id ? String(data.stores[0].id) : '';
                const storeBikes = (data.bikes || []).filter((b) => String(b.store_id) === defaultStoreId);
                const storePoints = (data.pickup_points || []).filter((p) => String(p.store_id) === defaultStoreId);
                const defaultPoint = storePoints.find((p) => p.is_default) || storePoints[0];

                setForm((prev) => ({
                    ...prev,
                    store_id: defaultStoreId,
                    bike_id: storeBikes[0]?.id ? String(storeBikes[0].id) : '',
                    pickup_point_id: defaultPoint?.id ? String(defaultPoint.id) : '',
                    return_point_id: defaultPoint?.id ? String(defaultPoint.id) : '',
                    start_date: todayIso(),
                    end_date: tomorrowIso(),
                }));
            })
            .catch((err) => {
                setError(err?.response?.data?.message || 'Unable to load available bikes and hubs.');
            })
            .finally(() => setLoadingOptions(false));
    }, [open, optionsUrl]);

    const storeBikes = useMemo(
        () => (options.bikes || []).filter((b) => String(b.store_id) === String(form.store_id)),
        [options.bikes, form.store_id]
    );

    const storePoints = useMemo(
        () => (options.pickup_points || []).filter((p) => String(p.store_id) === String(form.store_id)),
        [options.pickup_points, form.store_id]
    );

    const selectedBike = useMemo(
        () => storeBikes.find((b) => String(b.id) === String(form.bike_id)) || null,
        [storeBikes, form.bike_id]
    );

    const selectedPickupPoint = useMemo(
        () => storePoints.find((p) => String(p.id) === String(form.pickup_point_id)) || null,
        [storePoints, form.pickup_point_id]
    );

    const selectedReturnPoint = useMemo(
        () => storePoints.find((p) => String(p.id) === String(form.return_point_id)) || null,
        [storePoints, form.return_point_id]
    );

    const handleStoreChange = (newStoreId) => {
        const nextBikes = (options.bikes || []).filter((b) => String(b.store_id) === String(newStoreId));
        const nextPoints = (options.pickup_points || []).filter((p) => String(p.store_id) === String(newStoreId));
        const defaultPoint = nextPoints.find((p) => p.is_default) || nextPoints[0];
        setForm((prev) => ({
            ...prev,
            store_id: String(newStoreId),
            bike_id: nextBikes[0]?.id ? String(nextBikes[0].id) : '',
            pickup_point_id: defaultPoint?.id ? String(defaultPoint.id) : '',
            return_point_id: defaultPoint?.id ? String(defaultPoint.id) : '',
        }));
    };

    const estimate = useMemo(() => {
        if (!selectedBike) return null;
        const start = new Date(`${form.start_date}T${form.pickup_time || '09:00'}:00`);
        const end = new Date(`${form.end_date}T${form.return_time || '08:00'}:00`);
        const hours = Math.max(1, Math.ceil((end - start) / 3600000));
        const days = Math.max(1, Math.ceil(hours / 24));
        const rental = Number(selectedBike.daily_rate || 400) * days;
        const deliveryFee = Number(selectedPickupPoint?.delivery_fee || 0);
        const returnFee = Number(selectedReturnPoint?.return_fee || 0);
        const total = Math.round((rental + deliveryFee + returnFee) * 100) / 100;
        const gstRate = Number(selectedBike.gst_rate || 5);
        const taxAmount = Math.round(((total * gstRate) / (100 + gstRate)) * 100) / 100;
        const taxableAmount = Math.round((total - taxAmount) * 100) / 100;
        const paidNow = form.payment_mode === 'advance_100' ? Math.min(100, total) : total;
        const balanceDue = Math.max(0, Math.round((total - paidNow) * 100) / 100);
        return {
            days,
            total,
            gstRate,
            sacCode: selectedBike.sac_code || '997311',
            taxableAmount,
            taxAmount,
            paidNow,
            balanceDue,
        };
    }, [selectedBike, form.start_date, form.end_date, form.pickup_time, form.return_time, form.payment_mode, selectedPickupPoint, selectedReturnPoint]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSubmitting(true);
        try {
            const payload = {
                ...form,
                store_id: Number(form.store_id),
                bike_id: Number(form.bike_id),
                pickup_point_id: form.pickup_point_id ? Number(form.pickup_point_id) : null,
                return_point_id: form.return_point_id ? Number(form.return_point_id) : null,
            };
            const res = await axios.post(submitUrl, payload);
            setCreatedResult(res.data);
            if (onCreated) onCreated(res.data);
        } catch (err) {
            const errors = err?.response?.data?.errors;
            if (errors) {
                const firstKey = Object.keys(errors)[0];
                setError(errors[firstKey]?.[0] || 'Validation failed.');
            } else {
                setError(err?.response?.data?.message || 'Could not create walk-in booking.');
            }
        } finally {
            setSubmitting(false);
        }
    };

    const handleResetAndClose = () => {
        setCreatedResult(null);
        setError('');
        onClose();
    };

    return (
        <Dialog
            open={open}
            onClose={handleResetAndClose}
            fullWidth
            maxWidth="sm"
            className="ww-bottom-sheet-dialog"
            PaperProps={{ sx: { overflowX: 'hidden', borderRadius: 3 } }}
        >
            <Box className="md:hidden w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600 mx-auto mt-2.5 mb-0.5" />
            <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 700 }}>
                <DirectionsBikeIcon color="primary" />
                {createdResult ? 'Walk-In Ground Pass Ready' : '30-Second Walk-In Counter Book'}
            </DialogTitle>

            <DialogContent dividers sx={{ overflowX: 'hidden' }}>
                {loadingOptions ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
                        <CircularProgress size={32} />
                    </Box>
                ) : createdResult ? (
                    <Box sx={{ textAlign: 'center', py: 1 }}>
                        <Chip
                            icon={<CheckCircleIcon />}
                            label={`Booked & Locked: ${createdResult.booking_reference}`}
                            color="success"
                            sx={{ fontWeight: 700, mb: 2 }}
                        />
                        {createdResult.qr_data_uri && (
                            <Box
                                sx={{
                                    display: 'inline-flex',
                                    p: 1.5,
                                    borderRadius: 2,
                                    border: '1px solid',
                                    borderColor: 'divider',
                                    bgcolor: '#fff',
                                    mb: 2,
                                }}
                            >
                                <img
                                    src={createdResult.qr_data_uri}
                                    alt="Ground Pass QR"
                                    style={{ width: 170, height: 170, display: 'block' }}
                                />
                            </Box>
                        )}
                        <Box
                            sx={{
                                textAlign: 'left',
                                p: 2,
                                borderRadius: 2,
                                bgcolor: 'action.hover',
                                mb: 2,
                            }}
                        >
                            <Typography variant="body2" fontWeight={700}>
                                Total: ₹{Number(createdResult.total_amount).toFixed(2)} (Inclusive GST)
                            </Typography>
                            <Typography variant="caption" color="text.secondary" display="block">
                                SAC {createdResult.sac_code} · {createdResult.gst_rate}% GST (Taxable ₹{Number(createdResult.taxable_amount).toFixed(2)} + Tax ₹{Number(createdResult.tax_amount).toFixed(2)})
                            </Typography>
                            <Typography variant="body2" sx={{ mt: 0.75 }}>
                                Paid Now: <strong>₹{Number(createdResult.paid_amount).toFixed(2)}</strong> · Balance Due:{' '}
                                <strong>₹{Number(createdResult.balance_due).toFixed(2)}</strong>
                            </Typography>
                        </Box>

                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, justifyContent: 'center' }}>
                            <Button
                                variant="contained"
                                color="success"
                                startIcon={<WhatsAppIcon />}
                                href={createdResult.whatsapp_url}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                Send Pass on WhatsApp ↗
                            </Button>
                            {createdResult.scan_url && (
                                <Button
                                    variant="outlined"
                                    startIcon={<QrCode2Icon />}
                                    href={createdResult.scan_url}
                                >
                                    Open Handover Scanner
                                </Button>
                            )}
                        </Box>
                    </Box>
                ) : (
                    <Box component="form" id="walk-in-quick-book-form" onSubmit={handleSubmit}>
                        {error && (
                            <Alert severity="error" sx={{ mb: 2 }}>
                                {error}
                            </Alert>
                        )}
                        <Grid container spacing={2} disableEqualOverflow>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <FormControl fullWidth size="small" required>
                                    <InputLabel>Branch Hub</InputLabel>
                                    <Select
                                        label="Branch Hub"
                                        value={form.store_id}
                                        onChange={(e) => handleStoreChange(e.target.value)}
                                        disabled={options.stores.length <= 1}
                                    >
                                        {options.stores.map((s) => (
                                            <MenuItem key={s.id} value={String(s.id)}>
                                                {s.name}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>

                            <Grid size={{ xs: 12, sm: 6 }}>
                                <FormControl fullWidth size="small" required>
                                    <InputLabel>Available Bike</InputLabel>
                                    <Select
                                        label="Available Bike"
                                        value={form.bike_id}
                                        onChange={(e) => setForm((p) => ({ ...p, bike_id: e.target.value }))}
                                    >
                                        {storeBikes.length === 0 && (
                                            <MenuItem value="" disabled>
                                                No available bikes at this hub
                                            </MenuItem>
                                        )}
                                        {storeBikes.map((b) => (
                                            <MenuItem key={b.id} value={String(b.id)}>
                                                {b.name} ({b.registration_number}) — ₹{b.daily_rate}/d
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>

                            <Grid size={{ xs: 12, sm: 6 }}>
                                <TextField
                                    fullWidth
                                    size="small"
                                    required
                                    label="Customer Name"
                                    value={form.customer_name}
                                    onChange={(e) => setForm((p) => ({ ...p, customer_name: e.target.value }))}
                                />
                            </Grid>

                            <Grid size={{ xs: 12, sm: 6 }}>
                                <TextField
                                    fullWidth
                                    size="small"
                                    required
                                    label="10-Digit Mobile"
                                    placeholder="9876543210"
                                    value={form.customer_phone}
                                    onChange={(e) => setForm((p) => ({ ...p, customer_phone: e.target.value }))}
                                    InputProps={{
                                        startAdornment: <InputAdornment position="start">+91</InputAdornment>,
                                    }}
                                />
                            </Grid>

                            <Grid size={{ xs: 12 }}>
                                <TextField
                                    fullWidth
                                    size="small"
                                    required
                                    label="Driving Licence Number"
                                    placeholder="KA30 20200012345"
                                    value={form.driving_licence_number}
                                    onChange={(e) =>
                                        setForm((p) => ({
                                            ...p,
                                            driving_licence_number: e.target.value.toUpperCase(),
                                        }))
                                    }
                                />
                            </Grid>

                            <Grid size={{ xs: 6, sm: 3 }}>
                                <TextField
                                    fullWidth
                                    size="small"
                                    required
                                    type="date"
                                    label="Pickup Date"
                                    InputLabelProps={{ shrink: true }}
                                    value={form.start_date}
                                    onChange={(e) => setForm((p) => ({ ...p, start_date: e.target.value }))}
                                />
                            </Grid>
                            <Grid size={{ xs: 6, sm: 3 }}>
                                <TextField
                                    fullWidth
                                    size="small"
                                    type="time"
                                    label="Pickup Time"
                                    InputLabelProps={{ shrink: true }}
                                    value={form.pickup_time}
                                    onChange={(e) => setForm((p) => ({ ...p, pickup_time: e.target.value }))}
                                />
                            </Grid>
                            <Grid size={{ xs: 6, sm: 3 }}>
                                <TextField
                                    fullWidth
                                    size="small"
                                    required
                                    type="date"
                                    label="Return Date"
                                    InputLabelProps={{ shrink: true }}
                                    value={form.end_date}
                                    onChange={(e) => setForm((p) => ({ ...p, end_date: e.target.value }))}
                                />
                            </Grid>
                            <Grid size={{ xs: 6, sm: 3 }}>
                                <TextField
                                    fullWidth
                                    size="small"
                                    type="time"
                                    label="Return Time"
                                    InputLabelProps={{ shrink: true }}
                                    value={form.return_time}
                                    onChange={(e) => setForm((p) => ({ ...p, return_time: e.target.value }))}
                                />
                            </Grid>

                            <Grid size={{ xs: 12, sm: 6 }}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Pickup Point</InputLabel>
                                    <Select
                                        label="Pickup Point"
                                        value={form.pickup_point_id}
                                        onChange={(e) => setForm((p) => ({ ...p, pickup_point_id: e.target.value }))}
                                    >
                                        {storePoints.map((pt) => (
                                            <MenuItem key={pt.id} value={String(pt.id)}>
                                                {pt.name} {Number(pt.delivery_fee) > 0 ? `(+₹${pt.delivery_fee})` : ''}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>

                            <Grid size={{ xs: 12, sm: 6 }}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Return Point</InputLabel>
                                    <Select
                                        label="Return Point"
                                        value={form.return_point_id}
                                        onChange={(e) => setForm((p) => ({ ...p, return_point_id: e.target.value }))}
                                    >
                                        {storePoints.map((pt) => (
                                            <MenuItem key={pt.id} value={String(pt.id)}>
                                                {pt.name} {Number(pt.return_fee) > 0 ? `(+₹${pt.return_fee})` : ''}
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Grid>

                            <Grid size={{ xs: 12 }}>
                                <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.75 }}>
                                    Counter Payment Collected
                                </Typography>
                                <ToggleButtonGroup
                                    exclusive
                                    fullWidth
                                    size="small"
                                    value={form.payment_mode}
                                    onChange={(_, val) => val && setForm((p) => ({ ...p, payment_mode: val }))}
                                >
                                    <ToggleButton value="cash">Cash (Full)</ToggleButton>
                                    <ToggleButton value="upi">UPI QR (Full)</ToggleButton>
                                    <ToggleButton value="advance_100">₹100 Advance</ToggleButton>
                                </ToggleButtonGroup>
                            </Grid>

                            {estimate && (
                                <Grid size={{ xs: 12 }}>
                                    <Divider sx={{ my: 0.5 }} />
                                    <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'action.hover' }}>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <Typography variant="body2" fontWeight={700}>
                                                Estimated Total ({estimate.days} {estimate.days === 1 ? 'day' : 'days'})
                                            </Typography>
                                            <Typography variant="body2" fontWeight={800} color="primary">
                                                ₹{estimate.total.toFixed(2)}
                                            </Typography>
                                        </Box>
                                        <Typography variant="caption" color="text.secondary" display="block">
                                            SAC {estimate.sacCode} · Incl. {estimate.gstRate}% GST (Taxable ₹{estimate.taxableAmount.toFixed(2)} + GST ₹{estimate.taxAmount.toFixed(2)})
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary" display="block">
                                            Collecting Now: ₹{estimate.paidNow.toFixed(2)} · Balance at Return: ₹{estimate.balanceDue.toFixed(2)}
                                        </Typography>
                                    </Box>
                                </Grid>
                            )}
                        </Grid>
                    </Box>
                )}
            </DialogContent>

            <DialogActions sx={{ px: 3, py: 2 }}>
                <Button onClick={handleResetAndClose} color="inherit">
                    {createdResult ? 'Done' : 'Cancel'}
                </Button>
                {!createdResult && (
                    <Button
                        type="submit"
                        form="walk-in-quick-book-form"
                        variant="contained"
                        disabled={submitting || !form.bike_id}
                    >
                        {submitting ? 'Booking…' : 'Confirm & Generate QR Pass'}
                    </Button>
                )}
            </DialogActions>
        </Dialog>
    );
}
