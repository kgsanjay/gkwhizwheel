import React, { useEffect, useState } from 'react';
import {
    Box,
    Paper,
    TextField,
    MenuItem,
    Button,
    Chip,
    Checkbox,
    FormControlLabel,
    Typography,
    InputAdornment,
} from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import NavigationIcon from '@mui/icons-material/Navigation';
import SearchIcon from '@mui/icons-material/Search';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import NearestHubButton from '@/Components/Common/NearestHubButton';
import CustomLocationGpsField from '@/Components/Search/CustomLocationGpsField';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import HouseIcon from '@mui/icons-material/House';
import SailingIcon from '@mui/icons-material/Sailing';
import ScubaDivingIcon from '@mui/icons-material/ScubaDiving';
import HikingIcon from '@mui/icons-material/Hiking';
import CardTravelIcon from '@mui/icons-material/CardTravel';

import { useColorMode } from '../../theme/ColorModeContext';
import { getIstDate } from '../../utils/istDate';

const SERVICE_ICONS = {
    bikes: <TwoWheelerIcon sx={{ fontSize: 17 }} />,
    cabs: <DirectionsCarIcon sx={{ fontSize: 17 }} />,
    homestays: <HouseIcon sx={{ fontSize: 17 }} />,
    rooms: <HouseIcon sx={{ fontSize: 17 }} />,
    boating: <SailingIcon sx={{ fontSize: 17 }} />,
    scuba: <ScubaDivingIcon sx={{ fontSize: 17 }} />,
    guide: <HikingIcon sx={{ fontSize: 17 }} />,
    guides: <HikingIcon sx={{ fontSize: 17 }} />,
    tours: <CardTravelIcon sx={{ fontSize: 17 }} />,
};

const normalizeServiceSlug = (slug) => {
    const s = String(slug || 'bikes').toLowerCase().trim();
    if (s === 'two_wheelers' || s === 'two-wheelers') return 'bikes';
    if (s === 'taxi') return 'cabs';
    if (s === 'homestay') return 'homestays';
    if (s === 'guides') return 'guide';
    return s;
};

export default function UnifiedServiceSearchDesktop({
    activeBranch = null,
    branches = [],
    activeServiceSlug = 'bikes',
    onSelectService,
    onSelectBranch,
    showServiceTabs = false,
    showBranchSelector = false,
    // Bike props
    pickupPoints = [],
    selectedPickupPointId = '',
    setSelectedPickupPointId,
    selectedReturnPointId = '',
    setSelectedReturnPointId,
    pickupDate = '',
    onPickupDateChange,
    returnDate = '',
    onReturnDateChange,
    pickupTime = '09:00',
    setPickupTime,
    returnTime = '08:00',
    setReturnTime,
    rentalDuration = { label: '1 Day (Min)' },
    totalLocationFee = 0,
    onPresetSelection,
    customPickupLocation = '',
    setCustomPickupLocation,
    customPickupMapsUrl = '',
    setCustomPickupMapsUrl,
    customDropLocation = '',
    setCustomDropLocation,
    customDropMapsUrl = '',
    setCustomDropMapsUrl,
    // Cab props
    cabTripType = 'local',
    setCabTripType,
    cabPickupLocation = '',
    setCabPickupLocation,
    cabDropLocation = '',
    setCabDropLocation,
    cabPickupDate = '',
    setCabPickupDate,
    cabPickupTime = '09:00',
    setCabPickupTime,
    // Other service props
    serviceDate = '',
    setServiceDate,
    serviceEndDate = '',
    setServiceEndDate,
    guests = '2',
    setGuests,
    stayType = 'all',
    setStayType,
    timeSlot = 'morning',
    setTimeSlot,
    searchQuery = '',
    setSearchQuery,
    // Submit
    onSubmit,
    ctaLabel = '',
}) {
    const { mode } = useColorMode();
    const isDark = mode === 'dark';
    const today = getIstDate(0);

    const normalizedActiveSlug = normalizeServiceSlug(activeServiceSlug);
    const branchLabel = activeBranch?.city || activeBranch?.name || branches?.[0]?.city || 'Hub';
    const enabledServices = Array.isArray(activeBranch?.enabled_services) ? activeBranch.enabled_services : [];
    const activeSvc = enabledServices.find((s) => normalizeServiceSlug(s.slug) === normalizedActiveSlug)
        || { slug: normalizedActiveSlug, label: 'Bike Rentals' };

    const isBikes = normalizedActiveSlug === 'bikes';
    const isCabs = normalizedActiveSlug === 'cabs';
    const isHomestays = normalizedActiveSlug === 'homestays' || normalizedActiveSlug === 'rooms';

    useEffect(() => {
        if (!Array.isArray(pickupPoints) || pickupPoints.length === 0) return;
        const hasPickup = pickupPoints.some((p) => String(p.id) === String(selectedPickupPointId));
        if (!hasPickup) {
            setSelectedPickupPointId?.(String(pickupPoints[0].id));
        }
        const hasReturn = pickupPoints.some((p) => String(p.id) === String(selectedReturnPointId));
        if (!hasReturn) {
            setSelectedReturnPointId?.(String(pickupPoints[0].id));
        }
    }, [activeBranch?.id, pickupPoints]);

    const [sameCustomAsPickup, setSameCustomAsPickup] = useState(
        !customDropLocation || customDropLocation === customPickupLocation
    );

    const selectedPickup = pickupPoints.find((p) => String(p.id) === String(selectedPickupPointId)) || pickupPoints[0];
    const selectedReturn = pickupPoints.find((p) => String(p.id) === String(selectedReturnPointId)) || pickupPoints[0];
    const isCustomPickup = selectedPickup?.slug === 'hotel-delivery';
    const isCustomReturn = selectedReturn?.slug === 'hotel-delivery';

    useEffect(() => {
        if (isCustomPickup && isCustomReturn && sameCustomAsPickup) {
            if (customDropLocation !== customPickupLocation) setCustomDropLocation?.(customPickupLocation);
            if (customDropMapsUrl !== customPickupMapsUrl) setCustomDropMapsUrl?.(customPickupMapsUrl);
        }
    }, [isCustomPickup, isCustomReturn, sameCustomAsPickup, customPickupLocation, customPickupMapsUrl]);

    const rawCta = ctaLabel || (
        isBikes
            ? `Search Bikes in ${branchLabel}`
            : isCabs
                ? `Search Cabs in ${branchLabel}`
                : `Search ${activeSvc.label || 'Options'} in ${branchLabel}`
    );
    const resolvedCta = String(rawCta).replace(/\s*→\s*$/, '');

    return (
        <Paper
            elevation={isDark ? 8 : 4}
            className="ww-search-card"
            sx={{
                borderRadius: 4,
                overflow: 'hidden',
                bgcolor: isDark ? '#131D2F' : '#FFFFFF',
                border: 1,
                borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : '#E2E8F0',
                boxShadow: isDark
                    ? '0 20px 40px -15px rgba(0, 0, 0, 0.5)'
                    : '0 20px 40px -15px rgba(15, 118, 110, 0.12)',
            }}
        >
            {/* Top Bar: Selectable Service Tabs (1:1 with activeBranch.enabled_services) + Explicit Branch Selector */}
            {(showServiceTabs || showBranchSelector) && (
                <Box
                    sx={{
                        px: 2.5,
                        py: 1.5,
                        bgcolor: isDark ? 'rgba(7, 13, 25, 0.55)' : '#F8FAFC',
                        borderBottom: 1,
                        borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 2,
                        flexWrap: 'wrap',
                    }}
                >
                    {showServiceTabs && (
                        <Box
                            role="tablist"
                            aria-label="Select a service"
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 0.9,
                                overflowX: 'auto',
                                scrollbarWidth: 'none',
                                '&::-webkit-scrollbar': { display: 'none' },
                                flex: 1,
                            }}
                        >
                            {enabledServices.map((svc) => {
                                const selected = normalizeServiceSlug(svc.slug) === normalizedActiveSlug;
                                const isBikesTab = normalizeServiceSlug(svc.slug) === 'bikes';
                                return (
                                    <Box key={svc.slug} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                                        <Button
                                            role="tab"
                                            aria-selected={selected}
                                            onClick={() => onSelectService?.(normalizeServiceSlug(svc.slug))}
                                            startIcon={SERVICE_ICONS[svc.slug]}
                                            size="small"
                                            sx={{
                                                flexShrink: 0,
                                                whiteSpace: 'nowrap',
                                                height: 40,
                                                borderRadius: 9999,
                                                px: 1.75,
                                                py: 0.75,
                                                fontSize: '0.82rem',
                                                fontWeight: selected ? 800 : 600,
                                                textTransform: 'none',
                                                bgcolor: selected
                                                    ? (isDark ? '#38BDF8' : '#0F172A')
                                                    : (isDark ? 'rgba(255, 255, 255, 0.04)' : '#FFFFFF'),
                                                color: selected
                                                    ? (isDark ? '#0F172A' : '#FFFFFF')
                                                    : (isDark ? '#CBD5E1' : '#334155'),
                                                border: 1,
                                                borderColor: selected
                                                    ? (isDark ? '#38BDF8' : '#0F172A')
                                                    : (isDark ? 'rgba(255, 255, 255, 0.12)' : '#CBD5E1'),
                                                '& .MuiButton-startIcon': {
                                                    color: selected ? (isDark ? '#0F172A' : '#F59E0B') : '#F59E0B',
                                                },
                                            }}
                                        >
                                            {svc.label}
                                        </Button>
                                        {selected && isBikesTab && (
                                            <div aria-hidden="true" className="mt-1 h-[3px] w-10 rounded-full ww-led-strip" />
                                        )}
                                    </Box>
                                );
                            })}
                        </Box>
                    )}

                    {showBranchSelector && branches.length > 0 && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                            <TextField
                                select
                                size="small"
                                label="Branch Hub"
                                value={activeBranch?.id || ''}
                                onChange={(e) => {
                                    const found = branches.find((b) => String(b.id) === String(e.target.value));
                                    if (found) onSelectBranch?.(found);
                                }}
                                sx={{
                                    minWidth: 200,
                                    flexShrink: 0,
                                    '& .MuiInputBase-root': { height: 40, borderRadius: '12px' },
                                }}
                                slotProps={{
                                    input: {
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <LocationOnIcon sx={{ color: '#F59E0B', fontSize: 18 }} />
                                            </InputAdornment>
                                        ),
                                    },
                                }}
                            >
                                {branches.map((b) => (
                                    <MenuItem key={b.id} value={b.id}>
                                        {b.name || `${b.city} Hub`}
                                    </MenuItem>
                                ))}
                            </TextField>
                            <NearestHubButton branches={branches} onSelectBranch={onSelectBranch} />
                        </Box>
                    )}
                </Box>
            )}

            {/* Form Body */}
            <Box sx={{ p: 2.5 }}>
                {isBikes ? (
                    <>
                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: { md: 'repeat(3, 1fr)', lg: '1.45fr 1.45fr 1fr 0.9fr 1fr 0.9fr' },
                                gap: 1.5,
                            }}
                        >
                            <TextField
                                select
                                fullWidth
                                size="small"
                                label={`Pickup Point (${branchLabel})`}
                                value={selectedPickupPointId}
                                onChange={(e) => setSelectedPickupPointId?.(e.target.value)}
                                sx={{
                                    '& .MuiInputBase-root': { height: 46, borderRadius: '12px' },
                                    '& .MuiSelect-select': {
                                        pr: '32px !important',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                        display: 'block',
                                    },
                                }}
                                slotProps={{
                                    select: {
                                        renderValue: (val) => {
                                            const pt = pickupPoints.find((p) => String(p.id) === String(val));
                                            if (!pt) return '';
                                            return pt.slug === 'hotel-delivery' ? 'Custom / Homestay' : pt.name;
                                        },
                                    },
                                    input: {
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <LocationOnIcon sx={{ color: isDark ? '#38BDF8' : '#0F766E', fontSize: 18 }} />
                                            </InputAdornment>
                                        ),
                                    },
                                }}
                            >
                                {pickupPoints.map((point) => {
                                    const pFee = Number(point.delivery_fee || point.pickup_fee || 0);
                                    return (
                                        <MenuItem key={point.id} value={point.id}>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                                                <Typography variant="body2" sx={{ fontWeight: 600 }}>{point.name}</Typography>
                                                <Typography variant="caption" sx={{ fontWeight: 750, color: pFee > 0 ? '#F59E0B' : '#10B981', ml: 1 }}>
                                                    {pFee > 0 ? `+₹${pFee}` : 'Free'}
                                                </Typography>
                                            </Box>
                                        </MenuItem>
                                    );
                                })}
                            </TextField>

                            <TextField
                                select
                                fullWidth
                                size="small"
                                label="Return Point"
                                value={selectedReturnPointId}
                                onChange={(e) => setSelectedReturnPointId?.(e.target.value)}
                                sx={{
                                    '& .MuiInputBase-root': { height: 46, borderRadius: '12px' },
                                    '& .MuiSelect-select': {
                                        pr: '32px !important',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                        display: 'block',
                                    },
                                }}
                                slotProps={{
                                    select: {
                                        renderValue: (val) => {
                                            const pt = pickupPoints.find((p) => String(p.id) === String(val));
                                            if (!pt) return '';
                                            return pt.slug === 'hotel-delivery' ? 'Custom / Homestay' : pt.name;
                                        },
                                    },
                                    input: {
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <LocationOnIcon sx={{ color: '#F59E0B', fontSize: 18 }} />
                                            </InputAdornment>
                                        ),
                                    },
                                }}
                            >
                                {pickupPoints.map((point) => {
                                    const rFee = Number(point.return_fee || 0);
                                    return (
                                        <MenuItem key={point.id} value={point.id}>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                                                <Typography variant="body2" sx={{ fontWeight: 600 }}>{point.name}</Typography>
                                                <Typography variant="caption" sx={{ fontWeight: 750, color: rFee > 0 ? '#F59E0B' : '#10B981', ml: 1 }}>
                                                    {rFee > 0 ? `+₹${rFee}` : 'Free'}
                                                </Typography>
                                            </Box>
                                        </MenuItem>
                                    );
                                })}
                            </TextField>

                            <TextField
                                fullWidth
                                type="date"
                                size="small"
                                label="Pickup Date"
                                value={pickupDate}
                                onChange={(e) => onPickupDateChange?.(e.target.value)}
                                slotProps={{ htmlInput: { min: today }, inputLabel: { shrink: true } }}
                                sx={{ '& .MuiInputBase-root': { height: 46, borderRadius: '12px' } }}
                            />

                            <TextField
                                fullWidth
                                type="time"
                                size="small"
                                label="Pickup Time"
                                value={pickupTime}
                                onChange={(e) => setPickupTime?.(e.target.value)}
                                slotProps={{ inputLabel: { shrink: true } }}
                                sx={{ '& .MuiInputBase-root': { height: 46, borderRadius: '12px' } }}
                            />

                            <TextField
                                fullWidth
                                type="date"
                                size="small"
                                label="Return Date"
                                value={returnDate}
                                onChange={(e) => onReturnDateChange?.(e.target.value)}
                                slotProps={{ htmlInput: { min: pickupDate || today }, inputLabel: { shrink: true } }}
                                sx={{ '& .MuiInputBase-root': { height: 46, borderRadius: '12px' } }}
                            />

                            <TextField
                                fullWidth
                                type="time"
                                size="small"
                                label="Return Time"
                                value={returnTime}
                                onChange={(e) => setReturnTime?.(e.target.value)}
                                slotProps={{ inputLabel: { shrink: true } }}
                                sx={{ '& .MuiInputBase-root': { height: 46, borderRadius: '12px' } }}
                            />
                        </Box>

                        {(isCustomPickup || isCustomReturn) && (
                            <Box sx={{ mt: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }}>
                                <Box
                                    sx={{
                                        display: 'grid',
                                        gridTemplateColumns: {
                                            xs: '1fr',
                                            md: isCustomPickup && isCustomReturn && !sameCustomAsPickup ? '1fr 1fr' : '1fr',
                                        },
                                        gap: 1.5,
                                    }}
                                >
                                    {isCustomPickup && (
                                        <CustomLocationGpsField
                                            label="Pickup Homestay / Hotel / Landmark"
                                            value={customPickupLocation}
                                            onChange={setCustomPickupLocation}
                                            mapsUrl={customPickupMapsUrl}
                                            onMapsUrlChange={setCustomPickupMapsUrl}
                                            isDark={isDark}
                                        />
                                    )}
                                    {isCustomReturn && (!isCustomPickup || !sameCustomAsPickup) && (
                                        <CustomLocationGpsField
                                            label="Drop Homestay / Hotel / Landmark"
                                            value={customDropLocation}
                                            onChange={setCustomDropLocation}
                                            mapsUrl={customDropMapsUrl}
                                            onMapsUrlChange={setCustomDropMapsUrl}
                                            isDark={isDark}
                                        />
                                    )}
                                </Box>
                                {isCustomPickup && isCustomReturn && (
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                size="small"
                                                checked={sameCustomAsPickup}
                                                onChange={(e) => setSameCustomAsPickup(e.target.checked)}
                                            />
                                        }
                                        label="Return location same as Pickup"
                                        sx={{ ml: 0, width: 'fit-content', '& .MuiFormControlLabel-label': { fontSize: '0.8rem', fontWeight: 600 } }}
                                    />
                                )}
                            </Box>
                        )}

                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                flexWrap: 'wrap',
                                gap: 2,
                                mt: 2,
                                pt: 2,
                                borderTop: 1,
                                borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F1F5F9',
                            }}
                        >
                            {onPresetSelection ? (
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                                    <Typography variant="caption" sx={{ fontWeight: 750, color: isDark ? '#94A3B8' : '#64748B' }}>
                                        Presets:
                                    </Typography>
                                    <Chip label="23h Day Trip" size="small" onClick={() => onPresetSelection('24h')} clickable sx={{ fontSize: '0.72rem', fontWeight: 700 }} />
                                    <Chip label="48h 2-Day Ride" size="small" onClick={() => onPresetSelection('48h')} clickable sx={{ fontSize: '0.72rem', fontWeight: 700 }} />
                                    <Chip label="3-Day Coastal Tour" size="small" onClick={() => onPresetSelection('weekend')} clickable sx={{ fontSize: '0.72rem', fontWeight: 700 }} />
                                </Box>
                            ) : <Box />}

                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                                <Box
                                    className="inline-flex items-center gap-3 px-3.5 py-2 rounded-full bg-slate-100/90 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/60"
                                >
                                    <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B' }}>
                                        Duration:{' '}
                                        <Box component="strong" sx={{ color: isDark ? '#38BDF8' : '#0F766E' }}>
                                            {rentalDuration.label}
                                        </Box>
                                    </Typography>
                                    <span className="text-slate-300 dark:text-slate-600">·</span>
                                    <Typography variant="caption" sx={{ color: isDark ? '#94A3B8' : '#64748B' }}>
                                        Delivery:{' '}
                                        <Box component="strong" sx={{ color: totalLocationFee > 0 ? '#F59E0B' : '#10B981' }}>
                                            {totalLocationFee > 0 ? `+₹${totalLocationFee}` : 'Free'}
                                        </Box>
                                    </Typography>
                                </Box>

                                <Button
                                    variant="contained"
                                    onClick={onSubmit}
                                    endIcon={<ArrowForwardIcon />}
                                    sx={{
                                        height: 46,
                                        px: 3,
                                        borderRadius: '12px',
                                        fontWeight: 600,
                                        fontSize: '0.92rem',
                                        textTransform: 'none',
                                        bgcolor: '#F59E0B',
                                        color: '#0F172A',
                                        '&:hover': { bgcolor: '#D97706' },
                                        boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                                    }}
                                >
                                    {resolvedCta}
                                </Button>
                            </Box>
                        </Box>
                    </>
                ) : isCabs ? (
                    <>
                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: { md: 'repeat(3, 1fr)', lg: '1.15fr 1.35fr 1.45fr 0.95fr 0.85fr' },
                                gap: 1.5,
                            }}
                        >
                            <TextField
                                select
                                fullWidth
                                size="small"
                                label="Trip Type"
                                value={cabTripType}
                                onChange={(e) => setCabTripType?.(e.target.value)}
                            >
                                <MenuItem value="local">Local / Point-to-Point</MenuItem>
                                <MenuItem value="transfer">Railway / Airport Transfer</MenuItem>
                                <MenuItem value="outstation">Outstation</MenuItem>
                            </TextField>

                            <TextField
                                fullWidth
                                size="small"
                                label="Pickup Location"
                                value={cabPickupLocation}
                                onChange={(e) => setCabPickupLocation?.(e.target.value)}
                                placeholder={`${branchLabel} Hub / Railway Station`}
                                slotProps={{
                                    input: {
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <LocationOnIcon sx={{ color: isDark ? '#38BDF8' : '#0F766E', fontSize: 18 }} />
                                            </InputAdornment>
                                        ),
                                    },
                                }}
                            />

                            <TextField
                                fullWidth
                                size="small"
                                label="Drop Location / Destination"
                                value={cabDropLocation}
                                onChange={(e) => setCabDropLocation?.(e.target.value)}
                                placeholder="e.g. Gokarna, Murudeshwar, Goa Airport"
                                slotProps={{
                                    input: {
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <NavigationIcon sx={{ color: '#F59E0B', fontSize: 18 }} />
                                            </InputAdornment>
                                        ),
                                    },
                                }}
                            />

                            <TextField
                                fullWidth
                                type="date"
                                size="small"
                                label="Pickup Date"
                                value={cabPickupDate}
                                onChange={(e) => setCabPickupDate?.(e.target.value || today)}
                                slotProps={{ htmlInput: { min: today }, inputLabel: { shrink: true } }}
                            />

                            <TextField
                                fullWidth
                                type="time"
                                size="small"
                                label="Pickup Time"
                                value={cabPickupTime}
                                onChange={(e) => setCabPickupTime?.(e.target.value)}
                                slotProps={{ inputLabel: { shrink: true } }}
                            />
                        </Box>

                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                flexWrap: 'wrap',
                                gap: 2,
                                mt: 2,
                                pt: 2,
                                borderTop: 1,
                                borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F1F5F9',
                            }}
                        >
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                                <Typography variant="caption" sx={{ fontWeight: 750, color: isDark ? '#94A3B8' : '#64748B' }}>
                                    Quick Trip:
                                </Typography>
                                <Chip
                                    label="Railway Station Transfer"
                                    size="small"
                                    onClick={() => {
                                        setCabTripType?.('transfer');
                                        setCabPickupLocation?.(`${branchLabel} Railway Station`);
                                    }}
                                    clickable
                                    sx={{ fontSize: '0.72rem', fontWeight: 700 }}
                                />
                                <Chip
                                    label="Gokarna / Murudeshwar Day Trip"
                                    size="small"
                                    onClick={() => {
                                        setCabTripType?.('outstation');
                                        setCabDropLocation?.('Gokarna & Murudeshwar');
                                    }}
                                    clickable
                                    sx={{ fontSize: '0.72rem', fontWeight: 700 }}
                                />
                                <Chip
                                    label="Airport Drop (IXE / GOI)"
                                    size="small"
                                    onClick={() => {
                                        setCabTripType?.('transfer');
                                        setCabDropLocation?.('Mangalore / Goa Airport');
                                    }}
                                    clickable
                                    sx={{ fontSize: '0.72rem', fontWeight: 700 }}
                                />
                            </Box>

                            <Button
                                variant="contained"
                                onClick={onSubmit}
                                endIcon={<ArrowForwardIcon />}
                                sx={{
                                    px: 3,
                                    py: 1.1,
                                    borderRadius: 2.5,
                                    fontWeight: 850,
                                    fontSize: '0.92rem',
                                    textTransform: 'none',
                                    bgcolor: '#F59E0B',
                                    color: '#0F172A',
                                    '&:hover': { bgcolor: '#D97706' },
                                    boxShadow: '0 8px 20px -4px rgba(245, 158, 11, 0.4)',
                                }}
                            >
                                {resolvedCta}
                            </Button>
                        </Box>
                    </>
                ) : isHomestays ? (
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: { md: '1fr 1fr 0.9fr 1.2fr auto' },
                            gap: 1.5,
                            alignItems: 'center',
                        }}
                    >
                        <TextField
                            fullWidth
                            type="date"
                            size="small"
                            label="Check-In Date"
                            value={serviceDate || today}
                            onChange={(e) => setServiceDate?.(e.target.value || today)}
                            slotProps={{ htmlInput: { min: today }, inputLabel: { shrink: true } }}
                        />
                        <TextField
                            fullWidth
                            type="date"
                            size="small"
                            label="Check-Out Date"
                            value={serviceEndDate || today}
                            onChange={(e) => setServiceEndDate?.(e.target.value || serviceDate || today)}
                            slotProps={{ htmlInput: { min: serviceDate || today }, inputLabel: { shrink: true } }}
                        />
                        <TextField
                            select
                            fullWidth
                            size="small"
                            label="Guests"
                            value={guests}
                            onChange={(e) => setGuests?.(e.target.value)}
                        >
                            {['1', '2', '3', '4', '6', '8', '10+'].map((n) => (
                                <MenuItem key={n} value={n}>{n} {n === '1' ? 'Guest' : 'Guests'}</MenuItem>
                            ))}
                        </TextField>
                        <TextField
                            select
                            fullWidth
                            size="small"
                            label="Room / Stay Type"
                            value={stayType}
                            onChange={(e) => setStayType?.(e.target.value)}
                        >
                            <MenuItem value="all">All Stay Types</MenuItem>
                            <MenuItem value="cottage">Riverfront Cottage</MenuItem>
                            <MenuItem value="villa">Beachfront Villa</MenuItem>
                            <MenuItem value="room">AC Deluxe Room</MenuItem>
                        </TextField>
                        <Button
                            variant="contained"
                            onClick={onSubmit}
                            endIcon={<ArrowForwardIcon />}
                            sx={{
                                px: 3,
                                py: 1.1,
                                borderRadius: 2.5,
                                fontWeight: 850,
                                fontSize: '0.92rem',
                                textTransform: 'none',
                                bgcolor: '#F59E0B',
                                color: '#0F172A',
                                whiteSpace: 'nowrap',
                                '&:hover': { bgcolor: '#D97706' },
                            }}
                        >
                            {resolvedCta}
                        </Button>
                    </Box>
                ) : (
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: { md: '1fr 1.2fr 0.9fr auto' },
                            gap: 1.5,
                            alignItems: 'center',
                        }}
                    >
                        <TextField
                            fullWidth
                            type="date"
                            size="small"
                            label="Activity Date"
                            value={serviceDate || today}
                            onChange={(e) => setServiceDate?.(e.target.value || today)}
                            slotProps={{ htmlInput: { min: today }, inputLabel: { shrink: true } }}
                        />
                        <TextField
                            select
                            fullWidth
                            size="small"
                            label="Time Slot"
                            value={timeSlot}
                            onChange={(e) => setTimeSlot?.(e.target.value)}
                        >
                            <MenuItem value="morning">Morning (7:00 AM – 11:00 AM)</MenuItem>
                            <MenuItem value="afternoon">Afternoon (12:00 PM – 3:00 PM)</MenuItem>
                            <MenuItem value="sunset">Sunset (4:00 PM – 6:30 PM)</MenuItem>
                        </TextField>
                        <TextField
                            select
                            fullWidth
                            size="small"
                            label="Guests"
                            value={guests}
                            onChange={(e) => setGuests?.(e.target.value)}
                        >
                            {['1', '2', '3', '4', '6', '8', '12', '15+'].map((n) => (
                                <MenuItem key={n} value={n}>{n} {n === '1' ? 'Guest' : 'Guests'}</MenuItem>
                            ))}
                        </TextField>
                        <Button
                            variant="contained"
                            onClick={onSubmit}
                            endIcon={<ArrowForwardIcon />}
                            sx={{
                                px: 3,
                                py: 1.1,
                                borderRadius: 2.5,
                                fontWeight: 850,
                                fontSize: '0.92rem',
                                textTransform: 'none',
                                bgcolor: '#F59E0B',
                                color: '#0F172A',
                                whiteSpace: 'nowrap',
                                '&:hover': { bgcolor: '#D97706' },
                            }}
                        >
                            {resolvedCta}
                        </Button>
                    </Box>
                )}
            </Box>
        </Paper>
    );
}
