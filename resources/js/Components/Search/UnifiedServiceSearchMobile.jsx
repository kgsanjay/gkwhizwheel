import React, { useState, useEffect, useRef } from 'react';
import { Box, Typography, Button, Checkbox, FormControlLabel } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import CheckIcon from '@mui/icons-material/Check';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import HouseIcon from '@mui/icons-material/House';
import SailingIcon from '@mui/icons-material/Sailing';
import ScubaDivingIcon from '@mui/icons-material/ScubaDiving';
import HikingIcon from '@mui/icons-material/Hiking';
import CardTravelIcon from '@mui/icons-material/CardTravel';

import { useColorMode } from '../../theme/ColorModeContext';
import { getIstDate } from '../../utils/istDate';
import NearestHubButton from '@/Components/Common/NearestHubButton';
import CustomLocationGpsField from '@/Components/Search/CustomLocationGpsField';

const SERVICE_ICONS = {
    bikes: <TwoWheelerIcon sx={{ fontSize: 15 }} />,
    cabs: <DirectionsCarIcon sx={{ fontSize: 15 }} />,
    homestays: <HouseIcon sx={{ fontSize: 15 }} />,
    rooms: <HouseIcon sx={{ fontSize: 15 }} />,
    boating: <SailingIcon sx={{ fontSize: 15 }} />,
    scuba: <ScubaDivingIcon sx={{ fontSize: 15 }} />,
    guide: <HikingIcon sx={{ fontSize: 15 }} />,
    guides: <HikingIcon sx={{ fontSize: 15 }} />,
    tours: <CardTravelIcon sx={{ fontSize: 15 }} />,
};

const normalizeServiceSlug = (slug) => {
    const s = String(slug || 'bikes').toLowerCase().trim();
    if (s === 'two_wheelers' || s === 'two-wheelers') return 'bikes';
    if (s === 'taxi') return 'cabs';
    if (s === 'homestay') return 'homestays';
    if (s === 'guides') return 'guide';
    return s;
};

export default function UnifiedServiceSearchMobile({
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

    const [openDropdown, setOpenDropdown] = useState(null);
    const containerRef = useRef(null);

    useEffect(() => {
        if (!openDropdown) return undefined;
        const onPointerDown = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setOpenDropdown(null);
            }
        };
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setOpenDropdown(null);
        };
        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('touchstart', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('touchstart', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [openDropdown]);

    const inputStyle = {
        backgroundColor: isDark ? '#0B1120' : '#F8FAFC',
        borderColor: isDark ? 'rgba(255,255,255,0.14)' : '#CBD5E1',
        color: isDark ? '#F8FAFC' : '#0F172A',
    };

    const [sameCustomAsPickup, setSameCustomAsPickup] = useState(
        !customDropLocation || customDropLocation === customPickupLocation
    );

    const selectedPickup = pickupPoints.find((p) => String(p.id) === String(selectedPickupPointId)) || pickupPoints[0];
    const selectedPickupFee = Number(selectedPickup?.delivery_fee || selectedPickup?.pickup_fee || 0);
    const selectedReturn = pickupPoints.find((p) => String(p.id) === String(selectedReturnPointId)) || pickupPoints[0];
    const selectedReturnFee = Number(selectedReturn?.return_fee || 0);
    const isCustomPickup = selectedPickup?.slug === 'hotel-delivery';
    const isCustomReturn = selectedReturn?.slug === 'hotel-delivery';

    useEffect(() => {
        if (isCustomPickup && isCustomReturn && sameCustomAsPickup) {
            if (customDropLocation !== customPickupLocation) setCustomDropLocation?.(customPickupLocation);
            if (customDropMapsUrl !== customPickupMapsUrl) setCustomDropMapsUrl?.(customPickupMapsUrl);
        }
    }, [isCustomPickup, isCustomReturn, sameCustomAsPickup, customPickupLocation, customPickupMapsUrl]);

    const cabTripOptions = [
        { value: 'local', label: 'Local / Point-to-Point' },
        { value: 'transfer', label: 'Railway / Airport Transfer' },
        { value: 'outstation', label: 'Outstation' },
    ];

    const resolvedCta = ctaLabel || (
        isBikes
            ? `Search Bikes in ${branchLabel} →`
            : isCabs
                ? `Search Cabs in ${branchLabel} →`
                : `Search ${activeSvc.label || 'Options'} in ${branchLabel} →`
    );

    return (
        <Box
            ref={containerRef}
            className="p-3.5 rounded-2xl border shadow-sm"
            sx={{
                bgcolor: isDark ? '#131D2F' : '#FFFFFF',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : '#E2E8F0',
            }}
        >
            {/* Selectable Service Tabs (1:1 with activeBranch.enabled_services) */}
            {showServiceTabs && enabledServices.length > 0 && (
                <Box className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pr-6 pb-2.5 mb-2.5 border-b" sx={{ borderColor: isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0' }}>
                    {enabledServices.map((svc) => {
                        const selected = normalizeServiceSlug(svc.slug) === normalizedActiveSlug;
                        return (
                            <button
                                key={svc.slug}
                                type="button"
                                onClick={() => {
                                    onSelectService?.(normalizeServiceSlug(svc.slug));
                                    setOpenDropdown(null);
                                }}
                                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                                    selected
                                        ? 'bg-amber-400 text-slate-950 border-amber-400'
                                        : (isDark ? 'bg-[#0B1120] text-slate-300 border-white/10' : 'bg-slate-50 text-slate-700 border-slate-200')
                                }`}
                            >
                                {SERVICE_ICONS[svc.slug]}
                                <span>{svc.label}</span>
                            </button>
                        );
                    })}
                </Box>
            )}

            <Box className="flex flex-col gap-2.5">
                {/* Explicit Branch Selector */}
                {showBranchSelector && branches.length > 0 && (
                    <Box className="relative w-full">
                        <div className="flex items-center justify-between gap-2 mb-1">
                            <Typography variant="caption" sx={{ display: 'block', fontWeight: 750, color: isDark ? '#CBD5E1' : '#334155' }}>
                                Branch
                            </Typography>
                            <NearestHubButton branches={branches} onSelectBranch={onSelectBranch} className="items-end" />
                        </div>
                        <button
                            type="button"
                            onClick={() => setOpenDropdown(openDropdown === 'branch' ? null : 'branch')}
                            className="w-full h-11 px-3 rounded-xl border text-base font-medium flex items-center justify-between gap-2 text-left outline-none"
                            style={inputStyle}
                        >
                            <span className="truncate flex items-center gap-1.5">
                                <LocationOnIcon sx={{ fontSize: 17, color: '#F59E0B' }} />
                                {activeBranch?.name || `${branchLabel} Hub`}
                            </span>
                            <ExpandMoreIcon sx={{ fontSize: 18, transform: openDropdown === 'branch' ? 'rotate(180deg)' : 'none' }} />
                        </button>
                        {openDropdown === 'branch' && (
                            <Box className={`absolute top-full left-0 right-0 mt-1.5 z-50 rounded-xl border shadow-xl ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
                                {branches.map((b) => (
                                    <button
                                        key={b.id || b.slug}
                                        type="button"
                                        onClick={() => {
                                            onSelectBranch?.(b);
                                            setOpenDropdown(null);
                                        }}
                                        className={`w-full min-h-[44px] px-3.5 py-2.5 flex items-center justify-between text-left text-sm border-b last:border-b-0 ${isDark ? 'border-slate-800 text-slate-100' : 'border-slate-100 text-slate-900'}`}
                                    >
                                        <span>{b.name || `${b.city} Hub`}</span>
                                        {b.slug === activeBranch?.slug && <CheckIcon sx={{ fontSize: 16, color: '#0F766E' }} />}
                                    </button>
                                ))}
                            </Box>
                        )}
                    </Box>
                )}

                {isBikes ? (
                    <>
                        {/* Pickup Point Dropdown */}
                        <Box className="relative w-full">
                            <Typography variant="caption" sx={{ display: 'block', fontWeight: 750, mb: 0.4, color: isDark ? '#CBD5E1' : '#334155' }}>
                                Pickup Point
                            </Typography>
                            <button
                                type="button"
                                onClick={() => setOpenDropdown(openDropdown === 'pickup' ? null : 'pickup')}
                                className="w-full h-[46px] px-3 rounded-xl border text-base font-medium flex items-center justify-between gap-2 text-left outline-none"
                                style={inputStyle}
                            >
                                <span className="truncate min-w-0 flex-1 pr-2">
                                    {selectedPickup
                                        ? `${selectedPickup.slug === 'hotel-delivery' ? 'Custom / Homestay' : selectedPickup.name} (${selectedPickupFee > 0 ? `+₹${selectedPickupFee}` : 'Free'})`
                                        : `${branchLabel} Hub`}
                                </span>
                                <ExpandMoreIcon className="shrink-0" sx={{ fontSize: 18, transform: openDropdown === 'pickup' ? 'rotate(180deg)' : 'none' }} />
                            </button>
                            {openDropdown === 'pickup' && pickupPoints.length > 0 && (
                                <Box className={`absolute top-full left-0 right-0 mt-1.5 z-50 max-h-60 overflow-y-auto rounded-xl border shadow-xl ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
                                    {pickupPoints.map((point) => {
                                        const pFee = Number(point.delivery_fee || point.pickup_fee || 0);
                                        const isSelected = String(point.id) === String(selectedPickupPointId);
                                        return (
                                            <button
                                                key={point.id}
                                                type="button"
                                                onClick={() => {
                                                    setSelectedPickupPointId?.(point.id);
                                                    setOpenDropdown(null);
                                                }}
                                                className={`w-full min-h-[44px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left text-sm border-b last:border-b-0 ${isDark ? 'border-slate-800 text-slate-100' : 'border-slate-100 text-slate-900'}`}
                                            >
                                                <span className="truncate font-medium">{point.name}</span>
                                                <span className="flex items-center gap-1.5 shrink-0">
                                                    <span className={`text-xs font-bold ${pFee > 0 ? 'text-amber-500' : 'text-emerald-600'}`}>
                                                        {pFee > 0 ? `+₹${pFee}` : 'Free'}
                                                    </span>
                                                    {isSelected && <CheckIcon sx={{ fontSize: 16, color: '#0F766E' }} />}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </Box>
                            )}
                        </Box>

                        {/* Return Point Dropdown */}
                        <Box className="relative w-full">
                            <Typography variant="caption" sx={{ display: 'block', fontWeight: 750, mb: 0.4, color: isDark ? '#CBD5E1' : '#334155' }}>
                                Drop-off / Return Point
                            </Typography>
                            <button
                                type="button"
                                onClick={() => setOpenDropdown(openDropdown === 'return' ? null : 'return')}
                                className="w-full h-[46px] px-3 rounded-xl border text-base font-medium flex items-center justify-between gap-2 text-left outline-none"
                                style={inputStyle}
                            >
                                <span className="truncate min-w-0 flex-1 pr-2">
                                    {selectedReturn
                                        ? `${selectedReturn.slug === 'hotel-delivery' ? 'Custom / Homestay' : selectedReturn.name} (${selectedReturnFee > 0 ? `+₹${selectedReturnFee}` : 'Free'})`
                                        : `${branchLabel} Hub`}
                                </span>
                                <ExpandMoreIcon className="shrink-0" sx={{ fontSize: 18, transform: openDropdown === 'return' ? 'rotate(180deg)' : 'none' }} />
                            </button>
                            {openDropdown === 'return' && pickupPoints.length > 0 && (
                                <Box className={`absolute top-full left-0 right-0 mt-1.5 z-50 max-h-60 overflow-y-auto rounded-xl border shadow-xl ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
                                    {pickupPoints.map((point) => {
                                        const rFee = Number(point.return_fee || 0);
                                        const isSelected = String(point.id) === String(selectedReturnPointId);
                                        return (
                                            <button
                                                key={point.id}
                                                type="button"
                                                onClick={() => {
                                                    setSelectedReturnPointId?.(point.id);
                                                    setOpenDropdown(null);
                                                }}
                                                className={`w-full min-h-[44px] px-3.5 py-2.5 flex items-center justify-between gap-2 text-left text-sm border-b last:border-b-0 ${isDark ? 'border-slate-800 text-slate-100' : 'border-slate-100 text-slate-900'}`}
                                            >
                                                <span className="truncate font-medium">{point.name}</span>
                                                <span className="flex items-center gap-1.5 shrink-0">
                                                    <span className={`text-xs font-bold ${rFee > 0 ? 'text-amber-500' : 'text-emerald-600'}`}>
                                                        {rFee > 0 ? `+₹${rFee}` : 'Free'}
                                                    </span>
                                                    {isSelected && <CheckIcon sx={{ fontSize: 16, color: '#0F766E' }} />}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </Box>
                            )}
                        </Box>

                        {(isCustomPickup || isCustomReturn) && (
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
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
                                        sx={{ ml: 0, '& .MuiFormControlLabel-label': { fontSize: '0.8rem', fontWeight: 650 } }}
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
                        )}

                        <Box className="grid grid-cols-2 gap-2">
                            <Box className="min-w-0">
                                <Typography variant="caption" sx={{ display: 'block', fontWeight: 750, mb: 0.4, color: isDark ? '#CBD5E1' : '#334155' }}>
                                    Pickup Date
                                </Typography>
                                <input
                                    type="date"
                                    value={pickupDate}
                                    min={today}
                                    onChange={(e) => onPickupDateChange?.(e.target.value)}
                                    className="w-full h-[46px] px-2.5 rounded-xl border text-base font-medium outline-none"
                                    style={inputStyle}
                                />
                            </Box>
                            <Box className="min-w-0">
                                <Typography variant="caption" sx={{ display: 'block', fontWeight: 750, mb: 0.4, color: isDark ? '#CBD5E1' : '#334155' }}>
                                    Pickup Time
                                </Typography>
                                <input
                                    type="time"
                                    value={pickupTime}
                                    onChange={(e) => setPickupTime?.(e.target.value)}
                                    className="w-full h-[46px] px-2.5 rounded-xl border text-base font-medium outline-none"
                                    style={inputStyle}
                                />
                            </Box>
                        </Box>

                        <Box className="grid grid-cols-2 gap-2">
                            <Box className="min-w-0">
                                <Typography variant="caption" sx={{ display: 'block', fontWeight: 750, mb: 0.4, color: isDark ? '#CBD5E1' : '#334155' }}>
                                    Return Date
                                </Typography>
                                <input
                                    type="date"
                                    value={returnDate}
                                    min={pickupDate || today}
                                    onChange={(e) => onReturnDateChange?.(e.target.value)}
                                    className="w-full h-[46px] px-2.5 rounded-xl border text-base font-medium outline-none"
                                    style={inputStyle}
                                />
                            </Box>
                            <Box className="min-w-0">
                                <Typography variant="caption" sx={{ display: 'block', fontWeight: 750, mb: 0.4, color: isDark ? '#CBD5E1' : '#334155' }}>
                                    Return Time
                                </Typography>
                                <input
                                    type="time"
                                    value={returnTime}
                                    onChange={(e) => setReturnTime?.(e.target.value)}
                                    className="w-full h-[46px] px-2.5 rounded-xl border text-base font-medium outline-none"
                                    style={inputStyle}
                                />
                            </Box>
                        </Box>

                        <Box className="flex items-center justify-between text-xs pt-0.5">
                            <Typography variant="caption" sx={{ fontWeight: 750, color: isDark ? '#38BDF8' : '#0F766E' }}>
                                Duration: {rentalDuration.label}
                            </Typography>
                            <Typography variant="caption" sx={{ fontWeight: 750, color: totalLocationFee > 0 ? '#F59E0B' : '#10B981' }}>
                                {totalLocationFee > 0 ? `Delivery: +₹${totalLocationFee}` : 'Free Hub Pickup'}
                            </Typography>
                        </Box>
                    </>
                ) : isCabs ? (
                    <>
                        <Box className="relative w-full">
                            <Typography variant="caption" sx={{ display: 'block', fontWeight: 750, mb: 0.4, color: isDark ? '#CBD5E1' : '#334155' }}>
                                Trip Type
                            </Typography>
                            <button
                                type="button"
                                onClick={() => setOpenDropdown(openDropdown === 'cabTrip' ? null : 'cabTrip')}
                                className="w-full h-11 px-3 rounded-xl border text-base font-medium flex items-center justify-between gap-2 text-left outline-none"
                                style={inputStyle}
                            >
                                <span className="truncate">{cabTripOptions.find((o) => o.value === cabTripType)?.label}</span>
                                <ExpandMoreIcon sx={{ fontSize: 18, transform: openDropdown === 'cabTrip' ? 'rotate(180deg)' : 'none' }} />
                            </button>
                            {openDropdown === 'cabTrip' && (
                                <Box className={`absolute top-full left-0 right-0 mt-1.5 z-50 rounded-xl border shadow-xl ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
                                    {cabTripOptions.map((opt) => (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            onClick={() => {
                                                setCabTripType?.(opt.value);
                                                setOpenDropdown(null);
                                            }}
                                            className={`w-full min-h-[44px] px-3.5 py-2.5 flex items-center justify-between text-left text-sm border-b last:border-b-0 ${isDark ? 'border-slate-800 text-slate-100' : 'border-slate-100 text-slate-900'}`}
                                        >
                                            <span>{opt.label}</span>
                                            {opt.value === cabTripType && <CheckIcon sx={{ fontSize: 16, color: '#0F766E' }} />}
                                        </button>
                                    ))}
                                </Box>
                            )}
                        </Box>

                        <Box>
                            <Typography variant="caption" sx={{ display: 'block', fontWeight: 750, mb: 0.4, color: isDark ? '#CBD5E1' : '#334155' }}>
                                Pickup Location
                            </Typography>
                            <input
                                type="text"
                                value={cabPickupLocation}
                                onChange={(e) => setCabPickupLocation?.(e.target.value)}
                                placeholder={`${branchLabel} Hub / Railway Station`}
                                className="w-full h-11 px-3 rounded-xl border text-base font-medium outline-none"
                                style={inputStyle}
                            />
                        </Box>

                        <Box>
                            <Typography variant="caption" sx={{ display: 'block', fontWeight: 750, mb: 0.4, color: isDark ? '#CBD5E1' : '#334155' }}>
                                Drop Location / Destination
                            </Typography>
                            <input
                                type="text"
                                value={cabDropLocation}
                                onChange={(e) => setCabDropLocation?.(e.target.value)}
                                placeholder="e.g. Gokarna, Murudeshwar, Goa Airport"
                                className="w-full h-11 px-3 rounded-xl border text-base font-medium outline-none"
                                style={inputStyle}
                            />
                        </Box>

                        <Box className="grid grid-cols-2 gap-2">
                            <Box className="min-w-0">
                                <Typography variant="caption" sx={{ display: 'block', fontWeight: 750, mb: 0.4, color: isDark ? '#CBD5E1' : '#334155' }}>
                                    Pickup Date
                                </Typography>
                                <input
                                    type="date"
                                    value={cabPickupDate}
                                    min={today}
                                    onChange={(e) => setCabPickupDate?.(e.target.value || today)}
                                    className="w-full h-11 px-2.5 rounded-xl border text-base font-medium outline-none"
                                    style={inputStyle}
                                />
                            </Box>
                            <Box className="min-w-0">
                                <Typography variant="caption" sx={{ display: 'block', fontWeight: 750, mb: 0.4, color: isDark ? '#CBD5E1' : '#334155' }}>
                                    Pickup Time
                                </Typography>
                                <input
                                    type="time"
                                    value={cabPickupTime}
                                    onChange={(e) => setCabPickupTime?.(e.target.value)}
                                    className="w-full h-11 px-2.5 rounded-xl border text-base font-medium outline-none"
                                    style={inputStyle}
                                />
                            </Box>
                        </Box>
                    </>
                ) : isHomestays ? (
                    <>
                        <Box className="grid grid-cols-2 gap-2">
                            <Box className="min-w-0">
                                <Typography variant="caption" sx={{ display: 'block', fontWeight: 750, mb: 0.4, color: isDark ? '#CBD5E1' : '#334155' }}>
                                    Check-In Date
                                </Typography>
                                <input
                                    type="date"
                                    value={serviceDate || today}
                                    min={today}
                                    onChange={(e) => setServiceDate?.(e.target.value || today)}
                                    className="w-full h-11 px-2.5 rounded-xl border text-base font-medium outline-none"
                                    style={inputStyle}
                                />
                            </Box>
                            <Box className="min-w-0">
                                <Typography variant="caption" sx={{ display: 'block', fontWeight: 750, mb: 0.4, color: isDark ? '#CBD5E1' : '#334155' }}>
                                    Check-Out Date
                                </Typography>
                                <input
                                    type="date"
                                    value={serviceEndDate || today}
                                    min={serviceDate || today}
                                    onChange={(e) => setServiceEndDate?.(e.target.value || serviceDate || today)}
                                    className="w-full h-11 px-2.5 rounded-xl border text-base font-medium outline-none"
                                    style={inputStyle}
                                />
                            </Box>
                        </Box>
                        <Box className="grid grid-cols-2 gap-2">
                            <Box className="min-w-0">
                                <Typography variant="caption" sx={{ display: 'block', fontWeight: 750, mb: 0.4, color: isDark ? '#CBD5E1' : '#334155' }}>
                                    Guests
                                </Typography>
                                <select
                                    value={guests}
                                    onChange={(e) => setGuests?.(e.target.value)}
                                    className="w-full h-11 px-2.5 rounded-xl border text-base font-medium outline-none"
                                    style={inputStyle}
                                >
                                    {['1', '2', '3', '4', '6', '8', '10+'].map((n) => (
                                        <option key={n} value={n}>{n} {n === '1' ? 'Guest' : 'Guests'}</option>
                                    ))}
                                </select>
                            </Box>
                            <Box className="min-w-0">
                                <Typography variant="caption" sx={{ display: 'block', fontWeight: 750, mb: 0.4, color: isDark ? '#CBD5E1' : '#334155' }}>
                                    Stay Type
                                </Typography>
                                <select
                                    value={stayType}
                                    onChange={(e) => setStayType?.(e.target.value)}
                                    className="w-full h-11 px-2.5 rounded-xl border text-base font-medium outline-none"
                                    style={inputStyle}
                                >
                                    <option value="all">All Stay Types</option>
                                    <option value="cottage">Riverfront Cottage</option>
                                    <option value="villa">Beachfront Villa</option>
                                    <option value="room">AC Deluxe Room</option>
                                </select>
                            </Box>
                        </Box>
                    </>
                ) : (
                    <>
                        <Box className="grid grid-cols-2 gap-2">
                            <Box className="min-w-0">
                                <Typography variant="caption" sx={{ display: 'block', fontWeight: 750, mb: 0.4, color: isDark ? '#CBD5E1' : '#334155' }}>
                                    Activity Date
                                </Typography>
                                <input
                                    type="date"
                                    value={serviceDate || today}
                                    min={today}
                                    onChange={(e) => setServiceDate?.(e.target.value || today)}
                                    className="w-full h-11 px-2.5 rounded-xl border text-base font-medium outline-none"
                                    style={inputStyle}
                                />
                            </Box>
                            <Box className="min-w-0">
                                <Typography variant="caption" sx={{ display: 'block', fontWeight: 750, mb: 0.4, color: isDark ? '#CBD5E1' : '#334155' }}>
                                    Guests
                                </Typography>
                                <select
                                    value={guests}
                                    onChange={(e) => setGuests?.(e.target.value)}
                                    className="w-full h-11 px-2.5 rounded-xl border text-base font-medium outline-none"
                                    style={inputStyle}
                                >
                                    {['1', '2', '3', '4', '6', '8', '12', '15+'].map((n) => (
                                        <option key={n} value={n}>{n} {n === '1' ? 'Guest' : 'Guests'}</option>
                                    ))}
                                </select>
                            </Box>
                        </Box>
                        <Box>
                            <Typography variant="caption" sx={{ display: 'block', fontWeight: 750, mb: 0.4, color: isDark ? '#CBD5E1' : '#334155' }}>
                                Time Slot
                            </Typography>
                            <select
                                value={timeSlot}
                                onChange={(e) => setTimeSlot?.(e.target.value)}
                                className="w-full h-11 px-3 rounded-xl border text-base font-medium outline-none"
                                style={inputStyle}
                            >
                                <option value="morning">Morning (7:00 AM – 11:00 AM)</option>
                                <option value="afternoon">Afternoon (12:00 PM – 3:00 PM)</option>
                                <option value="sunset">Sunset (4:00 PM – 6:30 PM)</option>
                            </select>
                        </Box>
                    </>
                )}

                <Button
                    fullWidth
                    variant="contained"
                    onClick={onSubmit}
                    sx={{
                        height: 46,
                        px: 3,
                        borderRadius: '12px',
                        fontWeight: 600,
                        fontSize: '0.92rem',
                        textTransform: 'none',
                        bgcolor: '#F59E0B',
                        color: '#0F172A',
                        boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                        '&:hover': { bgcolor: '#D97706' },
                    }}
                >
                    {resolvedCta}
                </Button>
            </Box>
        </Box>
    );
}
