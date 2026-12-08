import React, { useState } from 'react';
import {
    Alert,
    Box,
    Button,
    Chip,
    FormControl,
    Grid,
    IconButton,
    InputLabel,
    MenuItem,
    Select,
    TextField,
    Typography,
} from '@mui/material';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import CloseIcon from '@mui/icons-material/Close';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { compressImageFile } from '@/utils/imageCompressor';

export const FUEL_LEVEL_OPTIONS = ['Full', '3/4', '1/2', '1/4', 'Reserve'];

export default function InspectionChecklistFields({
    mode = 'handover',
    odometer,
    onOdometerChange,
    fuelLevel,
    onFuelLevelChange,
    helmetsIssued = 1,
    onHelmetsIssuedChange,
    photos = [],
    onPhotosChange,
    pickupSummary = null,
    showOdometer = true,
    showFuel = true,
}) {
    const [compressing, setCompressing] = useState(false);

    const handleFileSelect = async (e) => {
        const selected = Array.from(e.target.files || []);
        e.target.value = '';
        if (!selected.length) return;

        const remaining = Math.max(0, 4 - photos.length);
        const batch = selected.slice(0, remaining);
        if (!batch.length) return;

        setCompressing(true);
        try {
            const processed = await Promise.all(
                batch.map(async (rawFile) => {
                    const res = await compressImageFile(rawFile, {
                        maxWidth: 1200,
                        quality: 0.8,
                        thresholdBytes: 0,
                    });
                    return {
                        file: res.file,
                        previewUrl: URL.createObjectURL(res.file),
                        label: `${res.compressedSizeKb} KB WebP`,
                    };
                })
            );
            onPhotosChange([...photos, ...processed].slice(0, 4));
        } finally {
            setCompressing(false);
        }
    };

    const handleRemovePhoto = (idx) => {
        const target = photos[idx];
        if (target?.previewUrl) {
            URL.revokeObjectURL(target.previewUrl);
        }
        onPhotosChange(photos.filter((_, i) => i !== idx));
    };

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {mode === 'return' && pickupSummary && (
                <Box
                    sx={{
                        p: 1.5,
                        borderRadius: 2,
                        border: '1px solid',
                        borderColor: 'divider',
                        bgcolor: 'action.hover',
                    }}
                >
                    <Typography variant="caption" fontWeight={800} color="text.secondary" display="block" sx={{ mb: 1 }}>
                        PICKUP BASELINE COMPARISON
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: pickupSummary.photos?.length ? 1 : 0 }}>
                        <Chip
                            size="small"
                            label={`Pickup Odo: ${pickupSummary.odometer ?? '—'} km`}
                            variant="outlined"
                        />
                        <Chip
                            size="small"
                            label={`Pickup Fuel: ${pickupSummary.fuelLevel || '—'}`}
                            variant="outlined"
                        />
                        {pickupSummary.helmetsIssued != null && (
                            <Chip
                                size="small"
                                label={`Helmets: ${pickupSummary.helmetsIssued}`}
                                variant="outlined"
                            />
                        )}
                    </Box>
                    {Array.isArray(pickupSummary.photos) && pickupSummary.photos.length > 0 && (
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                            {pickupSummary.photos.map((path, i) => {
                                const src = String(path).startsWith('http') || String(path).startsWith('/storage/')
                                    ? path
                                    : `/storage/${path}`;
                                return (
                                    <a key={i} href={src} target="_blank" rel="noopener noreferrer">
                                        <img
                                            src={src}
                                            alt={`Pickup ${i + 1}`}
                                            style={{
                                                width: 60,
                                                height: 60,
                                                objectFit: 'cover',
                                                borderRadius: 8,
                                                border: '1px solid rgba(148,163,184,0.4)',
                                            }}
                                        />
                                    </a>
                                );
                            })}
                        </Box>
                    )}
                </Box>
            )}

            {mode === 'return' && Number(pickupSummary?.overdueHours || 0) > 0 && (
                <Alert severity="warning" icon={<WarningAmberIcon fontSize="inherit" />} sx={{ py: 0.5 }}>
                    <Typography variant="caption" fontWeight={700}>
                        Overdue Return: {pickupSummary.overdueHours} hr(s) past scheduled return. Auto late fee:{' '}
                        <strong>₹{Number(pickupSummary.estimatedLateFee || 0).toFixed(0)}</strong> (₹100/hr).
                    </Typography>
                </Alert>
            )}

            {(showOdometer || showFuel) && (
                <Grid container spacing={1.5} disableEqualOverflow>
                    {showOdometer && (
                        <Grid size={{ xs: 12, sm: mode === 'handover' ? 4 : 6 }}>
                            <TextField
                                fullWidth
                                size="small"
                                type="number"
                                label={mode === 'handover' ? 'Pickup Odometer (km)' : 'Return Odometer (km)'}
                                value={odometer}
                                onChange={(e) => onOdometerChange(e.target.value)}
                                inputProps={{ min: 0 }}
                            />
                        </Grid>
                    )}
                    {showFuel && (
                        <Grid size={{ xs: 12, sm: mode === 'handover' ? 4 : 6 }}>
                            <FormControl fullWidth size="small">
                                <InputLabel>{mode === 'handover' ? 'Pickup Fuel' : 'Return Fuel'}</InputLabel>
                                <Select
                                    label={mode === 'handover' ? 'Pickup Fuel' : 'Return Fuel'}
                                    value={fuelLevel}
                                    onChange={(e) => onFuelLevelChange(e.target.value)}
                                >
                                    {FUEL_LEVEL_OPTIONS.map((lvl) => (
                                        <MenuItem key={lvl} value={lvl}>
                                            {lvl}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>
                    )}
                    {mode === 'handover' && onHelmetsIssuedChange && (
                        <Grid size={{ xs: 12, sm: 4 }}>
                            <TextField
                                fullWidth
                                size="small"
                                type="number"
                                label="Helmets Issued"
                                value={helmetsIssued}
                                onChange={(e) => onHelmetsIssuedChange(Math.max(0, Number(e.target.value || 0)))}
                                inputProps={{ min: 0, max: 6 }}
                            />
                        </Grid>
                    )}
                </Grid>
            )}

            <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.75 }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary">
                        {mode === 'handover' ? 'Handover Condition Photos (Max 4, WebP)' : 'Return Condition Photos (Max 4, WebP)'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                        {photos.length}/4
                    </Typography>
                </Box>

                <Button
                    component="label"
                    variant="outlined"
                    size="small"
                    startIcon={<PhotoCameraIcon />}
                    disabled={compressing || photos.length >= 4}
                    sx={{ textTransform: 'none', borderRadius: 2 }}
                >
                    {compressing ? 'Compressing WebP…' : photos.length >= 4 ? 'Max 4 Photos Added' : 'Capture / Add Photos'}
                    <input
                        hidden
                        type="file"
                        accept="image/*"
                        capture="environment"
                        multiple
                        onChange={handleFileSelect}
                    />
                </Button>

                {photos.length > 0 && (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                        {photos.map((item, idx) => (
                            <Box
                                key={idx}
                                sx={{
                                    position: 'relative',
                                    width: 72,
                                    height: 72,
                                    borderRadius: 1.5,
                                    overflow: 'hidden',
                                    border: '1px solid',
                                    borderColor: 'divider',
                                }}
                            >
                                <img
                                    src={item.previewUrl}
                                    alt={`Condition ${idx + 1}`}
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                />
                                <IconButton
                                    size="small"
                                    onClick={() => handleRemovePhoto(idx)}
                                    sx={{
                                        position: 'absolute',
                                        top: 2,
                                        right: 2,
                                        bgcolor: 'rgba(15,23,42,0.72)',
                                        color: '#fff',
                                        p: 0.25,
                                        '&:hover': { bgcolor: 'rgba(15,23,42,0.9)' },
                                    }}
                                >
                                    <CloseIcon sx={{ fontSize: 14 }} />
                                </IconButton>
                                <Box
                                    sx={{
                                        position: 'absolute',
                                        bottom: 0,
                                        left: 0,
                                        right: 0,
                                        bgcolor: 'rgba(15,23,42,0.68)',
                                        color: '#fff',
                                        fontSize: '9px',
                                        textAlign: 'center',
                                        py: 0.15,
                                    }}
                                >
                                    {item.label}
                                </Box>
                            </Box>
                        ))}
                    </Box>
                )}
            </Box>
        </Box>
    );
}
