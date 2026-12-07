import React, { useState } from 'react';
import { Alert, Box, Button, Chip, CircularProgress, TextField } from '@mui/material';
import MyLocationIcon from '@mui/icons-material/MyLocation';

const HONNAVAR_HOMESTAYS = [
    '2BHK Non-AC (Honnavar Homestay)',
    '1BHK AC (Honnavar Homestay)',
    '1BHK Non-AC (Honnavar Homestay)',
    '1 Room Non-AC (Honnavar Homestay)',
];

/**
 * Inline custom homestay/hotel/landmark input paired with 1-tap Geolocation GPS pin capture.
 */
export default function CustomLocationGpsField({
    label = 'Pickup Homestay / Landmark',
    value = '',
    onChange,
    mapsUrl = '',
    onMapsUrlChange,
    showHonnavarSuggestions = false,
    isDark = false,
}) {
    const [locating, setLocating] = useState(false);
    const [gpsError, setGpsError] = useState('');

    const handleGps = () => {
        setGpsError('');
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
            setGpsError('Geolocation is not supported by your browser. Please type your landmark manually.');
            return;
        }
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const lat = Number(pos.coords.latitude.toFixed(6));
                const lng = Number(pos.coords.longitude.toFixed(6));
                const url = `https://maps.google.com/?q=${lat},${lng}`;
                onMapsUrlChange?.(url);
                if (!String(value || '').trim()) {
                    onChange?.(`Current GPS Location (${lat.toFixed(5)}, ${lng.toFixed(5)})`);
                }
                setLocating(false);
            },
            () => {
                setGpsError('Location permission denied or unavailable. Type your homestay/landmark below.');
                setLocating(false);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    return (
        <Box
            sx={{
                p: 1.5,
                borderRadius: 2,
                bgcolor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#F8FAFC',
                border: 1,
                borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#E2E8F0',
            }}
        >
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 1, alignItems: { sm: 'center' } }}>
                <TextField
                    fullWidth
                    size="small"
                    label={label}
                    placeholder="Enter Homestay, Hotel Name, or Landmark..."
                    value={value}
                    onChange={(e) => onChange?.(e.target.value)}
                    inputProps={{ maxLength: 255 }}
                    sx={{ '& .MuiInputBase-root': { minHeight: 44 } }}
                />
                <Button
                    type="button"
                    variant="outlined"
                    size="small"
                    disabled={locating}
                    onClick={handleGps}
                    startIcon={locating ? <CircularProgress size={14} /> : <MyLocationIcon sx={{ fontSize: 16 }} />}
                    sx={{
                        minHeight: 44,
                        px: 1.75,
                        borderRadius: 2,
                        textTransform: 'none',
                        fontWeight: 750,
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                    }}
                >
                    {locating ? 'Locating…' : 'Use Current Location'}
                </Button>
                {mapsUrl && (
                    <Chip
                        size="small"
                        color="success"
                        label="GPS Pin Attached ✓"
                        component="a"
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        clickable
                        onDelete={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            onMapsUrlChange?.('');
                        }}
                        sx={{ fontWeight: 700, flexShrink: 0 }}
                    />
                )}
            </Box>
            {showHonnavarSuggestions && (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mt: 1 }}>
                    {HONNAVAR_HOMESTAYS.map((stay) => (
                        <Chip
                            key={stay}
                            size="small"
                            label={stay}
                            variant={value === stay ? 'filled' : 'outlined'}
                            color={value === stay ? 'primary' : 'default'}
                            onClick={() => onChange?.(stay)}
                            clickable
                            sx={{ fontSize: '0.72rem', fontWeight: 650 }}
                        />
                    ))}
                </Box>
            )}
            {gpsError && <Alert severity="warning" sx={{ mt: 1 }}>{gpsError}</Alert>}
        </Box>
    );
}
