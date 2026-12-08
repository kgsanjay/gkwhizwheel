import React, { useState, useEffect } from 'react';
import { router } from '@inertiajs/react';
import { useWakeLock } from '@/hooks/useWakeLock';
import VoiceDictationButton from '@/Components/Common/VoiceDictationButton';
import SignaturePad from '@/Components/Common/SignaturePad';
import InspectionChecklistFields from '@/Components/Common/InspectionChecklistFields';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Box,
    Typography,
    Button,
    TextField,
    Grid,
    FormControl,
    FormLabel,
    RadioGroup,
    FormControlLabel,
    Radio,
    Checkbox,
    Alert,
    IconButton,
    Divider,
    MenuItem,
} from '@mui/material';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloseIcon from '@mui/icons-material/Close';
import BadgeIcon from '@mui/icons-material/Badge';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';

export default function HandoverWizardModal({ open, onClose, booking }) {
    if (!booking) return null;

    const [submitting, setSubmitting] = useState(false);
    const [dlVerified, setDlVerified] = useState(false);
    const [collectBalance, setCollectBalance] = useState(true);
    const [paymentMethod, setPaymentMethod] = useState('upi');
    const [helmetsIssued, setHelmetsIssued] = useState(1);
    const [odometerReading, setOdometerReading] = useState(
        booking.bike?.odometer_reading != null ? String(booking.bike.odometer_reading) : '0'
    );
    const [fuelLevel, setFuelLevel] = useState('Full');
    const [photos, setPhotos] = useState([]);
    const [notes, setNotes] = useState('');
    const [signatureDataUrl, setSignatureDataUrl] = useState('');
    const [formError, setFormError] = useState('');

    const totalAmount = Number(booking.total_amount ?? 0);
    const paidAmount = Number(booking.paid_amount ?? 0);
    const balanceDue = Math.max(0, Number(booking.balance_due ?? (totalAmount - paidAmount)));

    useWakeLock(Boolean(open));

    useEffect(() => {
        if (open) {
            setSubmitting(false);
            setDlVerified(false);
            setCollectBalance(true);
            setPaymentMethod('upi');
            setHelmetsIssued(1);
            setOdometerReading(booking.bike?.odometer_reading != null ? String(booking.bike.odometer_reading) : '0');
            setFuelLevel('Full');
            setPhotos([]);
            setNotes('');
            setSignatureDataUrl('');
            setFormError('');
        }
    }, [open, booking]);

    const handleSubmit = () => {
        setFormError('');
        if (!dlVerified) {
            setFormError("Please confirm you have verified the rider's original Driving Licence.");
            return;
        }
        if (!signatureDataUrl) {
            setFormError('Please capture customer signature before completing Vehicle Handover.');
            return;
        }

        const odo = parseInt(odometerReading, 10);
        if (isNaN(odo) || odo < 0) {
            setFormError('Valid odometer reading is required.');
            return;
        }

        setSubmitting(true);

        const formData = new FormData();
        formData.append('physical_dl_verified', '1');
        if (balanceDue > 0 && collectBalance) {
            formData.append('collect_balance', '1');
            formData.append('payment_method', paymentMethod);
        }
        formData.append('odometer_reading', odo);
        formData.append('helmets_issued', helmetsIssued);
        formData.append('fuel_level', fuelLevel);
        if (notes.trim()) formData.append('notes', notes.trim());
        photos.forEach((p) => {
            if (p?.file) formData.append('condition_photos[]', p.file);
        });
        formData.append('signature', signatureDataUrl);

        router.post(`/admin/bookings/${booking.id}/handover`, formData, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setSubmitting(false);
                onClose();
            },
            onError: (errors) => {
                setSubmitting(false);
                const firstErr = Object.values(errors)[0] || 'Handover submission failed. Please review inputs.';
                setFormError(firstErr);
            },
        });
    };

    return (
        <Dialog
            open={open}
            onClose={submitting ? null : onClose}
            maxWidth="sm"
            fullWidth
            PaperProps={{ sx: { overflowX: 'hidden', borderRadius: 3 } }}
        >
            <DialogTitle
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    pb: 1.5,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                }}
            >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Box
                        sx={{
                            width: 40,
                            height: 40,
                            borderRadius: 2,
                            bgcolor: 'success.main',
                            color: 'common.white',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <TwoWheelerIcon />
                    </Box>
                    <Box>
                        <Typography variant="h6" fontWeight={800}>
                            Verify DL &amp; Handover Bike
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                            #{booking.booking_reference} • {booking.bike?.model || booking.bike?.model_name} ({booking.bike?.registration_number})
                        </Typography>
                    </Box>
                </Box>
                <IconButton onClick={onClose} disabled={submitting} size="small">
                    <CloseIcon />
                </IconButton>
            </DialogTitle>

            <DialogContent sx={{ pt: 2.5, overflowX: 'hidden' }}>
                {Array.isArray(booking.bike?.compliance_issues) && booking.bike.compliance_issues.length > 0 && (
                    <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
                        <strong>Compliance Warning:</strong> {booking.bike.compliance_issues.join(' • ')}
                    </Alert>
                )}

                {formError && (
                    <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
                        {formError}
                    </Alert>
                )}

                <Grid container spacing={2} disableEqualOverflow>
                    {/* Rider Summary */}
                    <Grid size={{ xs: 12 }}>
                        <Box
                            sx={{
                                p: 1.5,
                                borderRadius: 2,
                                bgcolor: 'action.hover',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: 1,
                            }}
                        >
                            <Box>
                                <Typography variant="body2" fontWeight={700}>
                                    {booking.user?.name || 'Customer'}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                    {booking.user?.phone || booking.user?.email}
                                </Typography>
                            </Box>
                            <Typography variant="caption" fontWeight={700} color="success.main">
                                Paid Online: ₹{paidAmount.toLocaleString('en-IN')}
                            </Typography>
                        </Box>
                    </Grid>

                    {/* Physical DL Verification Gate */}
                    <Grid size={{ xs: 12 }}>
                        <Box
                            sx={{
                                p: 1.75,
                                borderRadius: 2,
                                border: '1px solid',
                                borderColor: dlVerified ? 'success.main' : 'warning.main',
                                bgcolor: dlVerified ? 'rgba(16, 185, 129, 0.06)' : 'rgba(245, 158, 11, 0.06)',
                            }}
                        >
                            <FormControlLabel
                                control={
                                    <Checkbox
                                        checked={dlVerified}
                                        onChange={(e) => setDlVerified(e.target.checked)}
                                        color="success"
                                    />
                                }
                                label={
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <BadgeIcon fontSize="small" color={dlVerified ? 'success' : 'warning'} />
                                        <Box>
                                            <Typography variant="body2" fontWeight={700}>
                                                Original Driving Licence Verified
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                Checked physical two-wheeler DL in person at hub (no file upload stored)
                                            </Typography>
                                        </Box>
                                    </Box>
                                }
                            />
                        </Box>
                    </Grid>

                    {/* Balance Collection at Hub (if remaining due > 0) */}
                    {balanceDue > 0 && (
                        <Grid size={{ xs: 12 }}>
                            <Box
                                sx={{
                                    p: 1.75,
                                    borderRadius: 2,
                                    border: '1px solid',
                                    borderColor: 'warning.light',
                                    bgcolor: 'rgba(245, 158, 11, 0.08)',
                                }}
                            >
                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <AccountBalanceWalletIcon fontSize="small" color="warning" />
                                        <Typography variant="body2" fontWeight={800}>
                                            Balance at Pickup: ₹{balanceDue.toLocaleString('en-IN')}
                                        </Typography>
                                    </Box>
                                </Box>
                                <FormControlLabel
                                    control={
                                        <Checkbox
                                            checked={collectBalance}
                                            onChange={(e) => setCollectBalance(e.target.checked)}
                                            color="success"
                                            size="small"
                                        />
                                    }
                                    label={
                                        <Typography variant="body2" fontWeight={600}>
                                            Mark ₹{balanceDue.toLocaleString('en-IN')} balance collected at hub
                                        </Typography>
                                    }
                                />
                                {collectBalance && (
                                    <FormControl component="fieldset" sx={{ mt: 1, display: 'block' }}>
                                        <FormLabel sx={{ fontSize: '0.75rem', fontWeight: 700 }}>Payment Mode</FormLabel>
                                        <RadioGroup
                                            row
                                            value={paymentMethod}
                                            onChange={(e) => setPaymentMethod(e.target.value)}
                                        >
                                            <FormControlLabel value="upi" control={<Radio size="small" />} label="UPI / QR" />
                                            <FormControlLabel value="cash" control={<Radio size="small" />} label="Cash" />
                                            <FormControlLabel value="card" control={<Radio size="small" />} label="Card" />
                                        </RadioGroup>
                                    </FormControl>
                                )}
                            </Box>
                        </Grid>
                    )}

                    {/* Quick Handover Checklist */}
                    <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField
                            fullWidth
                            size="small"
                            type="number"
                            label="Odometer Reading (km)"
                            value={odometerReading}
                            onChange={(e) => setOdometerReading(e.target.value)}
                        />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField
                            fullWidth
                            size="small"
                            select
                            label="Helmets Issued"
                            value={helmetsIssued}
                            onChange={(e) => setHelmetsIssued(Number(e.target.value))}
                        >
                            <MenuItem value={1}>1 Complimentary ISI Helmet (Included)</MenuItem>
                            <MenuItem value={2}>2 Helmets (1 Included + 1 Extra Pillion)</MenuItem>
                        </TextField>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField
                            fullWidth
                            size="small"
                            select
                            label="Fuel Level"
                            value={fuelLevel}
                            onChange={(e) => setFuelLevel(e.target.value)}
                        >
                            <MenuItem value="Full">Full (100%)</MenuItem>
                            <MenuItem value="3/4">3/4 Tank</MenuItem>
                            <MenuItem value="1/2">1/2 Tank</MenuItem>
                            <MenuItem value="1/4">1/4 Tank</MenuItem>
                            <MenuItem value="Reserve">Reserve</MenuItem>
                        </TextField>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                        <div className="flex items-center justify-between mb-1">
                            <Typography variant="caption" fontWeight={700} color="text.secondary">
                                Handover Notes (Optional)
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
                            placeholder="Scratch note, remarks..."
                        />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                        <InspectionChecklistFields
                            mode="handover"
                            showOdometer={false}
                            showFuel={false}
                            photos={photos}
                            onPhotosChange={setPhotos}
                        />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                        <SignaturePad onChange={setSignatureDataUrl} />
                    </Grid>
                </Grid>
            </DialogContent>

            <Divider />

            <DialogActions sx={{ px: 3, py: 2, justifyContent: 'space-between' }}>
                <Button onClick={onClose} disabled={submitting} color="inherit">
                    Cancel
                </Button>
                <Button
                    onClick={handleSubmit}
                    variant="contained"
                    color="success"
                    disabled={submitting || !dlVerified || (balanceDue > 0 && !collectBalance)}
                    startIcon={<CheckCircleIcon />}
                    sx={{ fontWeight: 800, px: 3 }}
                >
                    {submitting ? 'Confirming Handover...' : 'Confirm Handover'}
                </Button>
            </DialogActions>
        </Dialog>
    );
}
