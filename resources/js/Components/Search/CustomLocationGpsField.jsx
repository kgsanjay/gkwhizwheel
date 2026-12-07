import React, { useState } from 'react';
import { Alert, Box, InputAdornment, TextField } from '@mui/material';
import MyLocationIcon from '@mui/icons-material/MyLocation';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloseIcon from '@mui/icons-material/Close';
import { resolvePlaceName } from '@/utils/reverseGeocode';

/**
 * Borderless custom homestay/hotel/landmark input with embedded Uber/MMT-style GPS locate button.
 */
export default function CustomLocationGpsField({
    label = 'Pickup Homestay / Landmark',
    value = '',
    onChange,
    mapsUrl = '',
    onMapsUrlChange,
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
            async (pos) => {
                const lat = Number(pos.coords.latitude.toFixed(6));
                const lng = Number(pos.coords.longitude.toFixed(6));
                const url = `https://maps.google.com/?q=${lat},${lng}`;
                onMapsUrlChange?.(url);
                const current = String(value || '').trim();
                if (!current || /^Current GPS Location/i.test(current)) {
                    const placeName = await resolvePlaceName(lat, lng);
                    onChange?.(placeName);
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

    const embeddedControl = mapsUrl ? (
        <span className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30 text-xs font-semibold whitespace-nowrap shrink-0">
            <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-inherit no-underline hover:underline"
                title="Open attached GPS pin in Google Maps"
            >
                <CheckCircleIcon sx={{ fontSize: 14 }} />
                <span>Pinned ✓</span>
            </a>
            <button
                type="button"
                onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onMapsUrlChange?.('');
                }}
                aria-label="Clear GPS pin"
                className="ml-0.5 p-0.5 rounded hover:bg-emerald-100 dark:hover:bg-emerald-500/25 inline-flex items-center justify-center cursor-pointer"
            >
                <CloseIcon sx={{ fontSize: 13 }} />
            </button>
        </span>
    ) : (
        <button
            type="button"
            disabled={locating}
            onClick={handleGps}
            className="h-8 px-2.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/25 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition cursor-pointer disabled:opacity-60"
        >
            <MyLocationIcon sx={{ fontSize: 14 }} className={locating ? 'animate-spin' : ''} />
            <span>{locating ? 'Locating…' : 'GPS'}</span>
        </button>
    );

    return (
        <Box sx={{ width: '100%' }}>
            <TextField
                fullWidth
                size="small"
                label={label}
                placeholder="Enter Homestay, Hotel Name, or Landmark..."
                value={value}
                onChange={(e) => onChange?.(e.target.value)}
                slotProps={{
                    htmlInput: { maxLength: 255 },
                    input: {
                        endAdornment: (
                            <InputAdornment position="end" sx={{ mr: -0.25 }}>
                                {embeddedControl}
                            </InputAdornment>
                        ),
                    },
                }}
                sx={{
                    '& .MuiInputBase-root': {
                        height: 46,
                        borderRadius: '12px',
                        bgcolor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#FFFFFF',
                    },
                }}
            />
            {gpsError && <Alert severity="warning" sx={{ mt: 1, borderRadius: '12px' }}>{gpsError}</Alert>}
        </Box>
    );
}
