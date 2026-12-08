import React, { useState, useMemo } from 'react';
import { Head, Link, usePage, router } from '@inertiajs/react';
import { useTheme } from '@mui/material/styles';
import AdminLayout from '../../Layouts/AdminLayout';
import { usePullToRefresh, PullToRefreshPill } from '@/hooks/usePullToRefresh';
import {
    Box,
    Typography,
    Grid,
    Card,
    CardContent,
    Button,
    Chip,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    Stack,
    Divider,
    IconButton,
    Tooltip,
    LinearProgress,
    Avatar,
    Tabs,
    Tab,
    Menu,
    MenuItem,
} from '@mui/material';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import SwapHorizontalCircleIcon from '@mui/icons-material/SwapHorizontalCircle';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import ContactEmergencyIcon from '@mui/icons-material/ContactEmergency';
import CurrencyRupeeIcon from '@mui/icons-material/CurrencyRupee';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ElectricBoltIcon from '@mui/icons-material/ElectricBolt';
import StoreIcon from '@mui/icons-material/Store';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import DirectionsBoatIcon from '@mui/icons-material/DirectionsBoat';
import PoolIcon from '@mui/icons-material/Pool';
import HotelIcon from '@mui/icons-material/Hotel';
import ExploreIcon from '@mui/icons-material/Explore';
import PersonPinIcon from '@mui/icons-material/PersonPin';
import AddIcon from '@mui/icons-material/Add';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import PhoneIcon from '@mui/icons-material/Phone';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckIcon from '@mui/icons-material/Check';
import FilterListIcon from '@mui/icons-material/FilterList';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';

export default function AdminDashboard({
    metrics = {},
    service_metrics = [],
    recent_service_bookings = [],
    assigned_services = [],
    recent_bookings = [],
    pending_relocations = [],
    current_store = null,
    stores = [],
    branch_comparison = [],
    compliance_alerts_list = [],
    upcoming_dispatch = [],
}) {
    const { auth } = usePage().props;
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const user = auth?.admin || auth?.user;
    const userRole = user?.role || 'staff';
    const isSuperAdmin = userRole === 'super_admin';
    const isStoreManager = userRole === 'store_manager';

    const [activeTab, setActiveTab] = useState(0); // 0: Integrated Pipeline, 1: Bike Fleet, 2: Travel Services
    const [statusFilter, setStatusFilter] = useState('all');
    const [copiedRef, setCopiedRef] = useState(null);
    const [storeAnchorEl, setStoreAnchorEl] = useState(null);
    const { pullDistance, refreshing } = usePullToRefresh();

    const handleCopy = (text) => {
        navigator.clipboard.writeText(text);
        setCopiedRef(text);
        setTimeout(() => setCopiedRef(null), 2000);
    };

    const getServiceIcon = (type) => {
        switch (type) {
            case 'taxi': return <DirectionsCarIcon sx={{ fontSize: 18 }} />;
            case 'boating': return <DirectionsBoatIcon sx={{ fontSize: 18 }} />;
            case 'scuba': return <PoolIcon sx={{ fontSize: 18 }} />;
            case 'homestay': return <HotelIcon sx={{ fontSize: 18 }} />;
            case 'guide': return <PersonPinIcon sx={{ fontSize: 18 }} />;
            case 'tours': return <ExploreIcon sx={{ fontSize: 18 }} />;
            default: return <TwoWheelerIcon sx={{ fontSize: 18 }} />;
        }
    };

    const getServiceMeta = (type) => {
        switch (type) {
            case 'two_wheelers': return { label: 'Two Wheelers', color: '#0284C7', bg: isDark ? 'rgba(2, 132, 199, 0.16)' : '#E0F2FE', border: isDark ? 'rgba(2, 132, 199, 0.35)' : '#BAE6FD' };
            case 'taxi': return { label: 'Cab & Taxi', color: '#D97706', bg: isDark ? 'rgba(217, 119, 6, 0.16)' : '#FEF3C7', border: isDark ? 'rgba(217, 119, 6, 0.35)' : '#FDE68A' };
            case 'boating': return { label: 'Boating', color: '#0284C7', bg: isDark ? 'rgba(2, 132, 199, 0.16)' : '#E0F2FE', border: isDark ? 'rgba(2, 132, 199, 0.35)' : '#BAE6FD' };
            case 'scuba': return { label: 'Scuba Diving', color: '#0D9488', bg: isDark ? 'rgba(13, 148, 136, 0.16)' : '#CCFBF1', border: isDark ? 'rgba(13, 148, 136, 0.35)' : '#99F6E4' };
            case 'homestay': return { label: 'Homestay', color: '#8B5CF6', bg: isDark ? 'rgba(139, 92, 246, 0.16)' : '#EDE9FE', border: isDark ? 'rgba(139, 92, 246, 0.35)' : '#DDD6FE' };
            case 'guide': return { label: 'Tour Guide', color: '#10B981', bg: isDark ? 'rgba(16, 185, 129, 0.16)' : '#D1FAE5', border: isDark ? 'rgba(16, 185, 129, 0.35)' : '#A7F3D0' };
            case 'tours': return { label: 'Tour Package', color: '#F59E0B', bg: isDark ? 'rgba(245, 158, 11, 0.16)' : '#FFEDD5', border: isDark ? 'rgba(245, 158, 11, 0.35)' : '#FED7AA' };
            default: return { label: 'Two Wheeler', color: '#38BDF8', bg: isDark ? 'rgba(56, 189, 248, 0.16)' : '#DBEAFE', border: isDark ? 'rgba(56, 189, 248, 0.35)' : '#BFDBFE' };
        }
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'confirmed':
                return (
                    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.6, px: 1, py: 0.3, borderRadius: 1.5, bgcolor: isDark ? 'rgba(56, 189, 248, 0.18)' : '#EFF6FF', border: '1px solid', borderColor: isDark ? 'rgba(56, 189, 248, 0.35)' : '#BFDBFE', color: isDark ? '#7DD3FC' : '#1D4ED8', fontSize: '0.72rem', fontWeight: 700 }}>
                        <FiberManualRecordIcon sx={{ fontSize: 8, color: isDark ? '#38BDF8' : '#2563EB' }} />
                        Confirmed
                    </Box>
                );
            case 'handed_over':
            case 'in_progress':
                return (
                    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.6, px: 1, py: 0.3, borderRadius: 1.5, bgcolor: isDark ? 'rgba(16, 185, 129, 0.18)' : '#ECFDF5', border: '1px solid', borderColor: isDark ? 'rgba(16, 185, 129, 0.35)' : '#A7F3D0', color: isDark ? '#6EE7B7' : '#047857', fontSize: '0.72rem', fontWeight: 700 }}>
                        <FiberManualRecordIcon sx={{ fontSize: 8, color: 'success.main', animation: 'pulse 1.8s infinite' }} />
                        Active / On Trip
                    </Box>
                );
            case 'returned':
            case 'completed':
                return (
                    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.6, px: 1, py: 0.3, borderRadius: 1.5, bgcolor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F8FAFC', border: '1px solid', borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : '#E2E8F0', color: isDark ? '#94A3B8' : '#475569', fontSize: '0.72rem', fontWeight: 700 }}>
                        <CheckCircleIcon sx={{ fontSize: 11, color: isDark ? '#94A3B8' : '#64748B' }} />
                        Completed
                    </Box>
                );
            case 'pending':
            case 'held':
                return (
                    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.6, px: 1, py: 0.3, borderRadius: 1.5, bgcolor: isDark ? 'rgba(245, 158, 11, 0.18)' : '#FFFBEB', border: '1px solid', borderColor: isDark ? 'rgba(245, 158, 11, 0.35)' : '#FDE68A', color: isDark ? '#FCD34D' : '#B45309', fontSize: '0.72rem', fontWeight: 700 }}>
                        <AccessTimeIcon sx={{ fontSize: 10, color: 'warning.main' }} />
                        Pending Hold
                    </Box>
                );
            case 'cancelled':
                return (
                    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.6, px: 1, py: 0.3, borderRadius: 1.5, bgcolor: isDark ? 'rgba(239, 68, 68, 0.18)' : '#FEF2F2', border: '1px solid', borderColor: isDark ? 'rgba(239, 68, 68, 0.35)' : '#FECACA', color: isDark ? '#FCA5A5' : '#B91C1C', fontSize: '0.72rem', fontWeight: 700 }}>
                        Cancelled
                    </Box>
                );
            default:
                return (
                    <Box sx={{ display: 'inline-flex', alignItems: 'center', px: 1, py: 0.3, borderRadius: 1.5, bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : '#F1F5F9', border: '1px solid', borderColor: 'divider', color: 'text.secondary', fontSize: '0.72rem', fontWeight: 700 }}>
                        {status}
                    </Box>
                );
        }
    };

    // Calculate aggregated metrics
    const totalServiceActive = service_metrics.reduce((acc, curr) => acc + (curr.active_bookings || 0), 0);
    const totalTripsActive = (metrics.active_rentals || 0) + totalServiceActive;
    const fleetPercent = metrics.fleet_total > 0
        ? Math.round((metrics.fleet_available / metrics.fleet_total) * 100)
        : 0;

    const totalServiceMonthRevenue = service_metrics.reduce((acc, curr) => acc + (curr.month_revenue || 0), 0);
    const combinedMonthRevenue = (metrics.month_revenue || 0) + totalServiceMonthRevenue;

    // Filter recent service bookings
    const filteredServiceBookings = useMemo(() => {
        if (statusFilter === 'all') return recent_service_bookings;
        return recent_service_bookings.filter(b => b.status === statusFilter);
    }, [recent_service_bookings, statusFilter]);

    // Filter recent bike bookings
    const filteredBikeBookings = useMemo(() => {
        if (statusFilter === 'all') return recent_bookings;
        return recent_bookings.filter(b => b.status === statusFilter);
    }, [recent_bookings, statusFilter]);

    return (
        <AdminLayout title="Operational Dashboard" currentStore={current_store}>
            <PullToRefreshPill pullDistance={pullDistance} refreshing={refreshing} />
            <Head title="Operations Console - GK WhizWheels" />

            {pending_relocations.length > 0 && (
                <Box sx={{ mb: 2.5, px: 2.5, py: 2, border: '1px solid', borderColor: 'warning.light', bgcolor: 'background.paper', borderRadius: 2.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
                    <Stack spacing={0.5}>
                        <Typography variant="subtitle2" fontWeight={800}>Fleet relocation requires attention</Typography>
                        <Typography variant="body2" color="text.secondary">
                            {pending_relocations.length} upcoming pickup {pending_relocations.length === 1 ? 'conflict' : 'conflicts'} need branch review.
                        </Typography>
                    </Stack>
                    <Button component={Link} href="/admin/relocations" variant="outlined" size="small" endIcon={<ArrowForwardIcon />}>Review relocations</Button>
                </Box>
            )}

            {/* Compact Page Header */}
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1.5, mb: 2.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                    <Typography variant="h5" component="h1" sx={{ fontWeight: 800, color: 'text.primary', letterSpacing: '-0.02em' }}>
                        Dashboard
                    </Typography>
                    <Chip
                        label={`${metrics.active_rentals ?? 0} Active`}
                        size="small"
                        sx={{ fontWeight: 800, height: 22, fontSize: '0.72rem', fontVariantNumeric: 'tabular-nums' }}
                    />
                </Box>
                <Button
                    component={Link}
                    href="/staff/scan"
                    variant="outlined"
                    size="small"
                    startIcon={<QrCodeScannerIcon sx={{ fontSize: 16 }} />}
                    sx={{
                        textTransform: 'none',
                        fontWeight: 700,
                        borderRadius: 2,
                        fontSize: '0.8rem',
                    }}
                >
                    Scan Pass
                </Button>
            </Box>

            {/* 4-Action Hub Console for Branch Admin / Manager / Staff */}
            {userRole !== 'super_admin' && (
                <Grid container spacing={1.5} disableEqualOverflow sx={{ mb: 3 }}>
                    {[
                        { label: 'Scan QR / Handover', sub: 'Verify DL & settle balance', href: '/staff/scan', color: '#059669' },
                        { label: 'Process Return', sub: '1-tap close & free bike', href: '/admin/bookings?status=handed_over', color: '#0284C7' },
                        { label: 'Quick Walk-In Booking', sub: 'Fast counter reservation', href: '/admin/services/two_wheelers/bookings/create', color: '#D97706' },
                        { label: 'Live Fleet Toggle', sub: 'Available / Maintenance', href: '/admin/bikes', color: '#7C3AED' },
                    ].map((action) => (
                        <Grid key={action.label} size={{ xs: 6, md: 3 }}>
                            <Box
                                component={Link}
                                href={action.href}
                                sx={{
                                    display: 'block',
                                    p: 1.75,
                                    borderRadius: 2.5,
                                    bgcolor: 'background.paper',
                                    border: '1px solid',
                                    borderColor: 'divider',
                                    textDecoration: 'none',
                                    transition: 'all 0.15s ease',
                                    '&:hover': { borderColor: action.color, transform: 'translateY(-1px)' },
                                }}
                            >
                                <Typography sx={{ fontWeight: 800, fontSize: '0.88rem', color: 'text.primary' }}>
                                    {action.label}
                                </Typography>
                                <Typography sx={{ fontSize: '0.73rem', color: 'text.secondary', mt: 0.25 }}>
                                    {action.sub}
                                </Typography>
                            </Box>
                        </Grid>
                    ))}
                </Grid>
            )}

            {/* Compact Compliance Alerts Counter */}
            <Box
                component={Link}
                href="/admin/bikes"
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1.5,
                    p: 1.5,
                    mb: compliance_alerts_list.length > 0 ? 1.5 : 2.5,
                    borderRadius: 2.5,
                    textDecoration: 'none',
                    border: '1px solid',
                    borderColor: Number(metrics.compliance_alerts || 0) > 0 ? 'warning.main' : 'divider',
                    bgcolor: Number(metrics.compliance_alerts || 0) > 0
                        ? (isDark ? 'rgba(245, 158, 11, 0.08)' : '#FFFBEB')
                        : 'background.paper',
                }}
            >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                    <Chip
                        size="small"
                        color={Number(metrics.compliance_alerts || 0) > 0 ? 'warning' : 'success'}
                        label={`Compliance Alerts: ${Number(metrics.compliance_alerts || 0)}`}
                        sx={{ fontWeight: 800 }}
                    />
                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                        {Number(metrics.compliance_alerts || 0) > 0
                            ? `${metrics.compliance_alerts} bike(s) need PUC / Insurance / RC renewal this month`
                            : 'All fleet RC, Insurance & PUC documents are valid'}
                    </Typography>
                </Box>
                <Typography variant="caption" sx={{ fontWeight: 800, color: 'primary.main', whiteSpace: 'nowrap' }}>
                    Review Fleet →
                </Typography>
            </Box>

            {compliance_alerts_list.length > 0 && (
                <Card
                    sx={{
                        mb: 2.5,
                        borderRadius: 2.5,
                        border: '1px solid',
                        borderColor: 'warning.main',
                        bgcolor: 'background.paper',
                    }}
                >
                    <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.25 }}>
                            <Typography variant="subtitle2" fontWeight={800}>
                                Compliance & Service Alerts ({compliance_alerts_list.length})
                            </Typography>
                            <Button component={Link} href="/admin/bikes" size="small" sx={{ textTransform: 'none', fontWeight: 700 }}>
                                Manage Fleet
                            </Button>
                        </Box>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                            {compliance_alerts_list.map((item) => (
                                <Chip
                                    key={item.id}
                                    component={Link}
                                    href={`/admin/bikes/${item.id}/edit`}
                                    clickable
                                    size="small"
                                    color={item.status === 'expired' ? 'error' : 'warning'}
                                    variant="outlined"
                                    label={`${item.name} (${item.registration_number}): ${(item.issues || []).join(' · ')}`}
                                    sx={{ fontWeight: 700 }}
                                />
                            ))}
                        </Box>
                    </CardContent>
                </Card>
            )}

            {/* Ground Manager Action Queue (Front-and-Center for Staff / Ground Manager) */}
            {userRole === 'staff' && (
                <Card
                    sx={{
                        mb: 3.5,
                        borderRadius: 3,
                        border: '2px solid',
                        borderColor: isDark ? 'rgba(16, 185, 129, 0.4)' : '#6EE7B7',
                        bgcolor: isDark ? 'rgba(16, 185, 129, 0.04)' : '#F0FDF4',
                        boxShadow: '0 2px 8px rgba(16, 185, 129, 0.08)',
                    }}
                >
                    <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1.5 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                <Box sx={{ p: 1, borderRadius: 2, bgcolor: isDark ? 'rgba(16, 185, 129, 0.2)' : '#DCFCE7', color: isDark ? '#34D399' : '#059669', display: 'flex' }}>
                                    <QrCodeScannerIcon sx={{ fontSize: 22 }} />
                                </Box>
                                <Box>
                                    <Typography sx={{ fontWeight: 800, fontSize: '1rem', color: 'text.primary', letterSpacing: '-0.01em' }}>
                                        Ground Operations Action Queue
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.8rem' }}>
                                        Live on-ground tasks for {current_store?.name || 'Assigned Branch Hub'}.
                                    </Typography>
                                </Box>
                            </Box>
                            <Button
                                component={Link}
                                href="/staff/scan"
                                variant="contained"
                                size="small"
                                startIcon={<QrCodeScannerIcon />}
                                sx={{
                                    textTransform: 'none',
                                    fontWeight: 800,
                                    fontSize: '0.82rem',
                                    borderRadius: 2,
                                    px: 2,
                                    py: 0.8,
                                    bgcolor: isDark ? '#10B981' : '#059669',
                                    color: '#FFFFFF',
                                    '&:hover': { bgcolor: isDark ? '#059669' : '#047857' },
                                }}
                            >
                                Scan QR / Handover
                            </Button>
                        </Box>

                        {/* Mobile Multi-Service Capacity Horizontal Snap Carousel (< md) */}
                    <div className="md:hidden -mx-4 px-4 flex gap-3 overflow-x-auto snap-x no-scrollbar pb-1">
                        {service_metrics.map((sm) => {
                            const meta = getServiceMeta(sm.type);
                            const isTwoWheeler = sm.type === 'two_wheelers';
                            const availPct = sm.items_count > 0
                                ? Math.round(((sm.available_items ?? 0) / sm.items_count) * 100)
                                : 0;
                            const bookingsUrl = isTwoWheeler ? '/admin/bookings' : `/admin/services/${sm.type}/bookings`;
                            const itemsUrl = isTwoWheeler ? '/admin/bikes' : `/admin/services/${sm.type}/items`;

                            return (
                                <div
                                    key={sm.type}
                                    className="w-[78vw] max-w-[300px] shrink-0 snap-start rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 overflow-hidden flex flex-col"
                                >
                                    <div className="h-1" style={{ backgroundColor: meta.color }} />
                                    <div className="p-3.5 flex-1 flex flex-col">
                                        <div className="flex items-center justify-between gap-2 mb-2.5">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <Box sx={{ p: 0.6, bgcolor: meta.bg, color: meta.color, borderRadius: 1.5, display: 'flex', flexShrink: 0 }}>
                                                    {getServiceIcon(sm.type)}
                                                </Box>
                                                <span className="text-sm font-extrabold text-slate-900 dark:text-white truncate">{sm.label}</span>
                                            </div>
                                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 shrink-0 tabular-nums">
                                                {sm.available_items ?? 0}/{sm.items_count ?? 0}
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-3 gap-1.5 text-center p-2 rounded-lg bg-slate-50 dark:bg-white/5 mb-2.5">
                                            <div>
                                                <div className="text-[10px] text-slate-500 dark:text-slate-400">Avail</div>
                                                <div className="text-sm font-black tabular-nums text-slate-900 dark:text-white">{sm.available_items ?? 0}</div>
                                            </div>
                                            <div>
                                                <div className="text-[10px] text-slate-500 dark:text-slate-400">Active</div>
                                                <div className="text-sm font-black tabular-nums text-blue-600 dark:text-blue-400">{sm.active_bookings ?? 0}</div>
                                            </div>
                                            <div>
                                                <div className="text-[10px] text-slate-500 dark:text-slate-400">Ready</div>
                                                <div className="text-sm font-black tabular-nums text-emerald-600 dark:text-emerald-400">{availPct}%</div>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between text-xs mb-2.5">
                                            <span className="text-slate-500 dark:text-slate-400">{sm.booked_items || 0} Booked · {sm.maintenance_items || 0} Maint</span>
                                            <span className="font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                                                ₹{Number(sm.month_revenue || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 mt-auto">
                                            <Button component={Link} href={bookingsUrl} variant="outlined" size="small" sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, minHeight: 36 }}>
                                                Bookings
                                            </Button>
                                            <Button component={Link} href={itemsUrl} variant="outlined" size="small" sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, minHeight: 36 }}>
                                                Items
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <Grid container spacing={2} disableEqualOverflow sx={{ display: { xs: 'none', md: 'flex' } }}>
                            <Grid size={{ xs: 12, sm: 4 }}>
                                <Box
                                    component={Link}
                                    href="/admin/bookings?status=confirmed"
                                    sx={{
                                        display: 'block',
                                        p: 2,
                                        borderRadius: 2,
                                        bgcolor: 'background.paper',
                                        border: '1px solid',
                                        borderColor: 'divider',
                                        textDecoration: 'none',
                                        transition: 'all 0.15s ease',
                                        '&:hover': { borderColor: isDark ? '#FBBF24' : '#D97706', transform: 'translateY(-1px)' },
                                    }}
                                >
                                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                                        <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase' }}>
                                            Today&apos;s Pickups
                                        </Typography>
                                        <Chip label="Awaiting Handover" size="small" sx={{ height: 18, fontSize: '0.62rem', fontWeight: 700, bgcolor: isDark ? 'rgba(245,158,11,0.18)' : '#FFFBEB', color: isDark ? '#FBBF24' : '#D97706' }} />
                                    </Box>
                                    <Typography variant="h4" sx={{ fontWeight: 900, color: 'text.primary' }}>
                                        {metrics.pending_handovers ?? 0}
                                    </Typography>
                                    <Typography sx={{ fontSize: '0.75rem', color: isDark ? '#FBBF24' : '#D97706', fontWeight: 600, mt: 0.5 }}>
                                        Verify physical DL &amp; handover keys
                                    </Typography>
                                </Box>
                            </Grid>

                            <Grid size={{ xs: 12, sm: 4 }}>
                                <Box
                                    component={Link}
                                    href="/admin/bookings?status=handed_over"
                                    sx={{
                                        display: 'block',
                                        p: 2,
                                        borderRadius: 2,
                                        bgcolor: 'background.paper',
                                        border: '1px solid',
                                        borderColor: 'divider',
                                        textDecoration: 'none',
                                        transition: 'all 0.15s ease',
                                        '&:hover': { borderColor: isDark ? '#34D399' : '#059669', transform: 'translateY(-1px)' },
                                    }}
                                >
                                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                                        <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase' }}>
                                            Returns Due Today
                                        </Typography>
                                        <Chip label="Check-In" size="small" sx={{ height: 18, fontSize: '0.62rem', fontWeight: 700, bgcolor: isDark ? 'rgba(16,185,129,0.18)' : '#ECFDF5', color: isDark ? '#34D399' : '#059669' }} />
                                    </Box>
                                    <Typography variant="h4" sx={{ fontWeight: 900, color: 'text.primary' }}>
                                        {metrics.expected_returns ?? 0}
                                    </Typography>
                                    <Typography sx={{ fontSize: '0.75rem', color: isDark ? '#34D399' : '#059669', fontWeight: 600, mt: 0.5 }}>
                                        Inspect fuel, damages & close booking
                                    </Typography>
                                </Box>
                            </Grid>

                            <Grid size={{ xs: 12, sm: 4 }}>
                                <Box
                                    component={Link}
                                    href="/admin/check-in"
                                    sx={{
                                        display: 'block',
                                        p: 2,
                                        borderRadius: 2,
                                        bgcolor: 'background.paper',
                                        border: '1px solid',
                                        borderColor: 'divider',
                                        textDecoration: 'none',
                                        transition: 'all 0.15s ease',
                                        '&:hover': { borderColor: isDark ? '#60A5FA' : '#2563EB', transform: 'translateY(-1px)' },
                                    }}
                                >
                                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                                        <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase' }}>
                                            Quick Check-In / Out
                                        </Typography>
                                        <Chip label="Scan QR" size="small" sx={{ height: 18, fontSize: '0.62rem', fontWeight: 700, bgcolor: isDark ? 'rgba(59,130,246,0.18)' : '#EFF6FF', color: isDark ? '#60A5FA' : '#2563EB' }} />
                                    </Box>
                                    <Typography variant="h4" sx={{ fontWeight: 900, color: 'text.primary' }}>
                                        Scanner
                                    </Typography>
                                    <Typography sx={{ fontSize: '0.75rem', color: isDark ? '#60A5FA' : '#2563EB', fontWeight: 600, mt: 0.5 }}>
                                        Instant lookup by booking ref or QR
                                    </Typography>
                                </Box>
                            </Grid>
                        </Grid>
                    </CardContent>
                </Card>
            )}

            {/* Executive Operations Command Center */}
            <Grid container spacing={2} disableEqualOverflow sx={{ mb: 3 }}>
                <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
                    <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%' }}>
                        <CardContent sx={{ p: 2.25 }}>
                            <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase' }}>
                                Today&apos;s Revenue
                            </Typography>
                            <Typography variant="h5" fontWeight={900} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                                ₹{Number(metrics.today_revenue_gross || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                                SAC 997311 GST: ₹{Number(metrics.today_revenue_gst || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                            </Typography>
                            <Typography variant="caption" color="success.main" fontWeight={700} display="block" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                                PhonePe ₹{Number(metrics.today_phonepe_revenue || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })} · Counter ₹{Number(metrics.today_counter_revenue || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>

                <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
                    <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%' }}>
                        <CardContent sx={{ p: 2.25 }}>
                            <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase' }}>
                                Live Fleet Utilization
                            </Typography>
                            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mt: 0.5 }}>
                                <Typography variant="h5" fontWeight={900} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                                    {metrics.active_rentals ?? 0}
                                </Typography>
                                <Typography variant="body2" color="text.secondary" fontWeight={700} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                                    / {metrics.fleet_total ?? 0} Bikes
                                </Typography>
                            </Box>
                            <LinearProgress
                                variant="determinate"
                                value={Number(metrics.fleet_total || 0) > 0 ? Math.min(100, Math.round((Number(metrics.active_rentals || 0) / Number(metrics.fleet_total || 1)) * 100)) : 0}
                                sx={{ mt: 1, mb: 0.75, height: 6, borderRadius: 3 }}
                            />
                            <Typography variant="caption" color="text.secondary" display="block">
                                {(branch_comparison || []).map((b) => `${(b.store_name || b.name || '').replace(/\s*Hub$/i, '')}: ${b.available_bikes ?? 0} free`).join(' · ') || 'Multi-branch live fleet'}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>

                <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
                    <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%' }}>
                        <CardContent sx={{ p: 2.25 }}>
                            <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase' }}>
                                Today&apos;s Handovers &amp; Returns
                            </Typography>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mt: 0.75 }}>
                                <Box>
                                    <Typography variant="h5" fontWeight={900} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                                        {metrics.pending_handovers ?? 0}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">Pickups</Typography>
                                </Box>
                                <Divider orientation="vertical" flexItem />
                                <Box>
                                    <Typography variant="h5" fontWeight={900} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                                        {metrics.expected_returns ?? 0}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">Returns</Typography>
                                </Box>
                                <Chip
                                    size="small"
                                    color={Number(metrics.overdue_returns_count || 0) > 0 ? 'error' : 'default'}
                                    label={`${metrics.overdue_returns_count ?? 0} Overdue`}
                                    sx={{ fontWeight: 800, ml: 'auto' }}
                                />
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>

                <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
                    <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%' }}>
                        <CardContent sx={{ p: 2.25 }}>
                            <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase' }}>
                                Compliance &amp; Alerts
                            </Typography>
                            <Typography variant="h5" fontWeight={900} color={Number(metrics.compliance_alerts || 0) > 0 ? 'warning.main' : 'success.main'} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                                {metrics.compliance_alerts ?? 0}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                                Insurance / PUC / Service ≤15d · {metrics.unread_notifications_count ?? 0} unread alerts
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>

            {/* Live Dispatch Queue & Branch Comparison Split View */}
            <Grid container spacing={2} disableEqualOverflow sx={{ mb: 3 }}>
                <Grid size={{ xs: 12, lg: 7 }}>
                    <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%' }}>
                        <CardContent sx={{ p: 2.25 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                                <Typography variant="subtitle2" fontWeight={800}>
                                    Today&apos;s Live Dispatch Queue ({upcoming_dispatch.length})
                                </Typography>
                                <Button component={Link} href="/staff/scan" size="small" sx={{ textTransform: 'none', fontWeight: 700 }}>
                                    Open Scanner →
                                </Button>
                            </Box>
                            {upcoming_dispatch.length === 0 ? (
                                <Typography variant="caption" color="text.secondary">
                                    No pending pickups or returns scheduled right now.
                                </Typography>
                            ) : (
                                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                                    {upcoming_dispatch.slice(0, 5).map((item) => (
                                        <Box
                                            key={item.id}
                                            sx={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                gap: 1.5,
                                                p: 1.25,
                                                borderRadius: 2,
                                                border: '1px solid',
                                                borderColor: item.overdue ? 'error.main' : 'divider',
                                                bgcolor: 'action.hover',
                                            }}
                                        >
                                            <Box sx={{ minWidth: 0 }}>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexWrap: 'wrap' }}>
                                                    <Chip
                                                        size="small"
                                                        label={item.type === 'pickup' ? 'PICKUP' : 'RETURN'}
                                                        color={item.type === 'pickup' ? 'warning' : 'info'}
                                                        sx={{ height: 18, fontSize: '0.62rem', fontWeight: 800 }}
                                                    />
                                                    {item.overdue && (
                                                        <Chip size="small" label="OVERDUE" color="error" sx={{ height: 18, fontSize: '0.62rem', fontWeight: 800 }} />
                                                    )}
                                                    <Typography variant="caption" fontWeight={800} sx={{ fontFamily: 'monospace' }}>
                                                        {item.booking_reference}
                                                    </Typography>
                                                </Box>
                                                <Typography variant="caption" color="text.secondary" noWrap display="block" sx={{ mt: 0.3 }}>
                                                    {item.customer_name} · {item.bike_name} · {item.store_name}
                                                </Typography>
                                            </Box>
                                            <Button
                                                component={Link}
                                                href={item.scan_url}
                                                size="small"
                                                variant="outlined"
                                                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, flexShrink: 0 }}
                                            >
                                                Scan / Handover →
                                            </Button>
                                        </Box>
                                    ))}
                                </Box>
                            )}
                        </CardContent>
                    </Card>
                </Grid>

                <Grid size={{ xs: 12, lg: 5 }}>
                    <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%' }}>
                        <CardContent sx={{ p: 2.25 }}>
                            <Typography variant="subtitle2" fontWeight={800} sx={{ mb: 1.5 }}>
                                Branch Comparison (Live Fleet &amp; Month Revenue)
                            </Typography>
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                                {branch_comparison.map((b) => (
                                    <Box
                                        key={b.id}
                                        sx={{
                                            p: 1.5,
                                            borderRadius: 2,
                                            border: '1px solid',
                                            borderColor: 'divider',
                                            bgcolor: 'action.hover',
                                        }}
                                    >
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <Typography variant="body2" fontWeight={800}>{b.name}</Typography>
                                            <Typography variant="body2" fontWeight={900} color="success.main" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                                                ₹{Number(b.month_revenue || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                                            </Typography>
                                        </Box>
                                        <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.4, fontVariantNumeric: 'tabular-nums' }}>
                                            Available: {b.available_bikes ?? 0} / {b.total_bikes ?? 0} · Active Rides: {b.active_rentals ?? 0} · Today Pickups: {b.today_pickups ?? 0}
                                        </Typography>
                                    </Box>
                                ))}
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>

            {/* Mobile 2x2 Compact KPI Grid (< md) */}
            <div className="md:hidden mb-5 space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 p-3">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Active On-Road</span>
                            <TwoWheelerIcon sx={{ fontSize: 15, color: isDark ? '#60A5FA' : '#2563EB' }} />
                        </div>
                        <div className="text-2xl font-black tabular-nums text-slate-900 dark:text-white leading-tight">{totalTripsActive}</div>
                        <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5 truncate">
                            {metrics.active_rentals ?? 0} Bikes · {totalServiceActive} Svc
                        </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 p-3">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Pickups Today</span>
                            <SwapHorizontalCircleIcon sx={{ fontSize: 15, color: isDark ? '#FBBF24' : '#D97706' }} />
                        </div>
                        <div className="text-2xl font-black tabular-nums text-slate-900 dark:text-white leading-tight">{metrics.pending_handovers ?? 0}</div>
                        <div className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 mt-0.5 truncate">Awaiting handover</div>
                    </div>
                    <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 p-3">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Returns Today</span>
                            <AssignmentTurnedInIcon sx={{ fontSize: 15, color: isDark ? '#34D399' : '#16A34A' }} />
                        </div>
                        <div className="text-2xl font-black tabular-nums text-slate-900 dark:text-white leading-tight">{metrics.expected_returns ?? 0}</div>
                        <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5 truncate">Scheduled check-in</div>
                    </div>
                    <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 p-3">
                        <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Available Fleet</span>
                            <ElectricBoltIcon sx={{ fontSize: 15, color: isDark ? '#34D399' : '#059669' }} />
                        </div>
                        <div className="flex items-baseline gap-1">
                            <span className="text-2xl font-black tabular-nums text-slate-900 dark:text-white leading-tight">{metrics.fleet_available ?? 0}</span>
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">/ {metrics.fleet_total ?? 0}</span>
                        </div>
                        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                            {fleetPercent}% ready · {metrics.fleet_maintenance ?? 0} maint
                        </div>
                    </div>
                </div>
                {(isSuperAdmin || isStoreManager) && (
                    <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                            <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex">
                                <TrendingUpIcon sx={{ fontSize: 16 }} />
                            </div>
                            <div className="min-w-0">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Month Revenue</div>
                                <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 truncate">
                                    Bikes: ₹{Number(metrics.month_revenue || 0).toLocaleString('en-IN')}
                                </div>
                            </div>
                        </div>
                        <div className="text-lg font-black tabular-nums text-slate-900 dark:text-white shrink-0">
                            ₹{Number(combinedMonthRevenue).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                        </div>
                    </div>
                )}
            </div>

            {/* High-Density KPI Metrics Deck (Desktop >= md) */}
            <Grid container spacing={2} disableEqualOverflow sx={{ display: { xs: 'none', md: 'flex' }, mb: 3.5 }}>
                {/* 1. Active Rentals / Trips */}
                <Grid size={{ xs: 12, sm: 6, md: isSuperAdmin || isStoreManager ? 2.4 : 3 }}>
                    <Card
                        sx={{
                            borderRadius: 2.5,
                            border: '1px solid',
                            borderColor: 'divider',
                            bgcolor: 'background.paper',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                            transition: 'all 0.15s ease',
                            '&:hover': { borderColor: isDark ? 'rgba(255,255,255,0.2)' : '#CBD5E1', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' },
                        }}
                    >
                        <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                                <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                    Active Trips / On Road
                                </Typography>
                                <Box sx={{ p: 0.6, bgcolor: isDark ? 'rgba(59,130,246,0.18)' : '#EFF6FF', color: isDark ? '#60A5FA' : '#2563EB', borderRadius: 1.5, display: 'flex' }}>
                                    <TwoWheelerIcon sx={{ fontSize: 16 }} />
                                </Box>
                            </Box>
                            <Typography variant="h4" sx={{ fontWeight: 900, color: 'text.primary', letterSpacing: '-0.03em' }}>
                                {totalTripsActive}
                            </Typography>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 1 }}>
                                <Typography sx={{ fontSize: '0.75rem', color: isDark ? '#34D399' : '#10B981', fontWeight: 600 }}>
                                    ● {metrics.active_rentals ?? 0} Bikes · {totalServiceActive} Services
                                </Typography>
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>

                {/* 2. Today's Pickups / Launches */}
                <Grid size={{ xs: 12, sm: 6, md: isSuperAdmin || isStoreManager ? 2.4 : 3 }}>
                    <Card
                        sx={{
                            borderRadius: 2.5,
                            border: '1px solid',
                            borderColor: 'divider',
                            bgcolor: 'background.paper',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                            transition: 'all 0.15s ease',
                            '&:hover': { borderColor: isDark ? 'rgba(255,255,255,0.2)' : '#CBD5E1', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' },
                        }}
                    >
                        <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                                <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                    Pickups Due Today
                                </Typography>
                                <Box sx={{ p: 0.6, bgcolor: isDark ? 'rgba(245,158,11,0.18)' : '#FFFBEB', color: isDark ? '#FBBF24' : '#D97706', borderRadius: 1.5, display: 'flex' }}>
                                    <SwapHorizontalCircleIcon sx={{ fontSize: 16 }} />
                                </Box>
                            </Box>
                            <Typography variant="h4" sx={{ fontWeight: 900, color: 'text.primary', letterSpacing: '-0.03em' }}>
                                {metrics.pending_handovers ?? 0}
                            </Typography>
                            <Typography sx={{ fontSize: '0.75rem', color: isDark ? '#FBBF24' : '#D97706', fontWeight: 600, mt: 1 }}>
                                Awaiting key handover
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>

                {/* 3. Today's Returns / Check-Ins */}
                <Grid size={{ xs: 12, sm: 6, md: isSuperAdmin || isStoreManager ? 2.4 : 3 }}>
                    <Card
                        sx={{
                            borderRadius: 2.5,
                            border: '1px solid',
                            borderColor: 'divider',
                            bgcolor: 'background.paper',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                            transition: 'all 0.15s ease',
                            '&:hover': { borderColor: isDark ? 'rgba(255,255,255,0.2)' : '#CBD5E1', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' },
                        }}
                    >
                        <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                                <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                    Returns Due Today
                                </Typography>
                                <Box sx={{ p: 0.6, bgcolor: isDark ? 'rgba(16,185,129,0.18)' : '#F0FDF4', color: isDark ? '#34D399' : '#16A34A', borderRadius: 1.5, display: 'flex' }}>
                                    <AssignmentTurnedInIcon sx={{ fontSize: 16 }} />
                                </Box>
                            </Box>
                            <Typography variant="h4" sx={{ fontWeight: 900, color: 'text.primary', letterSpacing: '-0.03em' }}>
                                {metrics.expected_returns ?? 0}
                            </Typography>
                            <Typography sx={{ fontSize: '0.75rem', color: isDark ? '#34D399' : '#16A34A', fontWeight: 600, mt: 1 }}>
                                Scheduled for check-in
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>

                {/* 4. Fleet Availability Gauge */}
                <Grid size={{ xs: 12, sm: 6, md: isSuperAdmin || isStoreManager ? 2.4 : 3 }}>
                    <Card
                        sx={{
                            borderRadius: 2.5,
                            border: '1px solid',
                            borderColor: 'divider',
                            bgcolor: 'background.paper',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                            transition: 'all 0.15s ease',
                            '&:hover': { borderColor: isDark ? 'rgba(255,255,255,0.2)' : '#CBD5E1', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' },
                        }}
                    >
                        <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                                <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                    Available Fleet
                                </Typography>
                                <Box sx={{ p: 0.6, bgcolor: isDark ? 'rgba(16,185,129,0.18)' : '#ECFDF5', color: isDark ? '#34D399' : '#059669', borderRadius: 1.5, display: 'flex' }}>
                                    <ElectricBoltIcon sx={{ fontSize: 16 }} />
                                </Box>
                            </Box>
                            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.8 }}>
                                <Typography variant="h4" sx={{ fontWeight: 900, color: 'text.primary', letterSpacing: '-0.03em' }}>
                                    {metrics.fleet_available ?? 0}
                                </Typography>
                                <Typography sx={{ fontSize: '0.85rem', color: 'text.secondary', fontWeight: 600 }}>
                                    / {metrics.fleet_total ?? 0} total ({fleetPercent}%)
                                </Typography>
                            </Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mt: 0.6, flexWrap: 'wrap' }}>
                                <Typography sx={{ fontSize: '0.72rem', color: isDark ? '#34D399' : '#059669', fontWeight: 700 }}>
                                    ● {metrics.fleet_available ?? 0} Avail
                                </Typography>
                                <Typography sx={{ fontSize: '0.72rem', color: isDark ? '#60A5FA' : '#2563EB', fontWeight: 600 }}>
                                    · {metrics.fleet_booked ?? 0} On Rent
                                </Typography>
                                <Typography sx={{ fontSize: '0.72rem', color: isDark ? '#F87171' : '#DC2626', fontWeight: 600 }}>
                                    · {metrics.fleet_maintenance ?? 0} Maint
                                </Typography>
                            </Box>
                            <Box sx={{ mt: 1.2 }}>
                                <LinearProgress
                                    variant="determinate"
                                    value={fleetPercent}
                                    sx={{
                                        height: 6,
                                        borderRadius: 3,
                                        bgcolor: isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9',
                                        '& .MuiLinearProgress-bar': {
                                            borderRadius: 3,
                                            bgcolor: fleetPercent > 30 ? '#10B981' : '#EF4444',
                                        },
                                    }}
                                />
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>

                {/* 5. Month Revenue Processed */}
                {(isSuperAdmin || isStoreManager) && (
                    <Grid size={{ xs: 12, sm: 6, md: 2.4 }}>
                        <Card
                            sx={{
                                borderRadius: 2.5,
                                border: '1px solid',
                                borderColor: 'divider',
                                bgcolor: 'background.paper',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                                transition: 'all 0.15s ease',
                                '&:hover': { borderColor: isDark ? 'rgba(255,255,255,0.2)' : '#CBD5E1', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' },
                            }}
                        >
                            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                                    <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                        Month Revenue
                                    </Typography>
                                    <Box sx={{ p: 0.6, bgcolor: isDark ? 'rgba(16,185,129,0.18)' : '#ECFDF5', color: isDark ? '#34D399' : '#059669', borderRadius: 1.5, display: 'flex' }}>
                                        <TrendingUpIcon sx={{ fontSize: 16 }} />
                                    </Box>
                                </Box>
                                <Typography variant="h5" sx={{ fontWeight: 900, color: 'text.primary', letterSpacing: '-0.02em' }}>
                                    ₹{Number(combinedMonthRevenue).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                                </Typography>
                                <Typography sx={{ fontSize: '0.75rem', color: isDark ? '#34D399' : '#059669', fontWeight: 600, mt: 1 }}>
                                    Bikes: ₹{Number(metrics.month_revenue || 0).toLocaleString('en-IN')}
                                </Typography>
                            </CardContent>
                        </Card>
                    </Grid>
                )}
            </Grid>

            {/* SuperAdmin Branch Comparison Matrix (Honnavar vs Murudeshwar) */}
            {isSuperAdmin && branch_comparison.length > 0 && (
                <Card
                    sx={{
                        mb: 3.5,
                        borderRadius: 3,
                        border: '1px solid',
                        borderColor: 'divider',
                        bgcolor: 'background.paper',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                        overflow: 'hidden',
                    }}
                >
                    <Box sx={{ p: 2.5, pb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
                        <Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <StoreIcon sx={{ color: isDark ? '#60A5FA' : '#2563EB', fontSize: 20 }} />
                                <Typography sx={{ fontSize: '0.95rem', fontWeight: 800, color: 'text.primary', letterSpacing: '-0.01em' }}>
                                    SuperAdmin Coastal Hubs Comparison Matrix
                                </Typography>
                                <Chip
                                    label={`${branch_comparison.length} Branches Live`}
                                    size="small"
                                    sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700, bgcolor: isDark ? 'rgba(59,130,246,0.18)' : '#EFF6FF', color: isDark ? '#60A5FA' : '#2563EB' }}
                                />
                            </Box>
                            <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '0.8rem', mt: 0.3 }}>
                                Side-by-side operational capacity, fleet utilization, today&apos;s active trips, monthly gross, enquiries, and compliance status.
                            </Typography>
                        </Box>
                    </Box>
                    {/* Mobile Coastal Hubs Comparison Cards (< md) */}
                    <div className="md:hidden p-3 space-y-2.5">
                        {branch_comparison.map((bc) => (
                            <div key={bc.store_id} className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-slate-900/60 p-3.5">
                                <div className="flex items-start justify-between gap-2 mb-2.5">
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-1.5">
                                            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                                            <h4 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">{bc.store_name}</h4>
                                        </div>
                                        {bc.city && (
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate pl-3.5">{bc.city}</p>
                                        )}
                                    </div>
                                    <Chip
                                        label={bc.expiring_documents > 0 ? `${bc.expiring_documents} expiring` : 'All valid'}
                                        size="small"
                                        sx={{
                                            height: 22,
                                            fontWeight: 700,
                                            fontSize: '0.68rem',
                                            flexShrink: 0,
                                            bgcolor: bc.expiring_documents > 0 ? (isDark ? 'rgba(239,68,68,0.18)' : '#FEF2F2') : (isDark ? 'rgba(16,185,129,0.18)' : '#ECFDF5'),
                                            color: bc.expiring_documents > 0 ? (isDark ? '#F87171' : '#DC2626') : (isDark ? '#34D399' : '#059669'),
                                        }}
                                    />
                                </div>
                                <div className="grid grid-cols-3 gap-2 p-2.5 rounded-lg bg-white dark:bg-slate-950/60 border border-slate-200/80 dark:border-white/10 mb-2.5">
                                    <div>
                                        <div className="text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">Fleet</div>
                                        <div className="text-sm font-extrabold tabular-nums text-slate-900 dark:text-white">{bc.total_fleet}</div>
                                    </div>
                                    <div>
                                        <div className="text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">Available</div>
                                        <div className={`text-sm font-extrabold tabular-nums ${bc.available_bikes > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                                            {bc.available_bikes}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="text-[10px] font-semibold uppercase text-slate-500 dark:text-slate-400">Revenue</div>
                                        <div className="text-sm font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                                            ₹{Number(bc.month_revenue || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs text-slate-600 dark:text-slate-300 font-semibold">
                                        {bc.active_bookings_today} active · {bc.pending_enquiries} enquiries
                                    </span>
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        onClick={() => router.get('/admin/dashboard', { store_id: bc.store_id })}
                                        sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.75rem', borderRadius: 2, minHeight: 36 }}
                                    >
                                        Open Hub →
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>

                    <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}>
                        <Table size="small">
                            <TableHead sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#F8FAFC' }}>
                                <TableRow>
                                    <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', py: 1.5 }}>Branch Hub</TableCell>
                                    <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Total Fleet</TableCell>
                                    <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Available Bikes</TableCell>
                                    <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Active Today</TableCell>
                                    <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Month Revenue</TableCell>
                                    <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Pending Enquiries</TableCell>
                                    <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Compliance Alerts</TableCell>
                                    <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.75rem', pr: 2.5 }}>Action</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {branch_comparison.map((bc) => (
                                    <TableRow key={bc.store_id} hover sx={{ '&:last-child td': { borderBottom: 0 } }}>
                                        <TableCell sx={{ py: 1.8 }}>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'success.main' }} />
                                                <Box>
                                                    <Typography sx={{ fontWeight: 800, fontSize: '0.85rem', color: 'text.primary' }}>
                                                        {bc.store_name}
                                                    </Typography>
                                                    <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary' }}>
                                                        {bc.address_line ? `${bc.address_line}, ${bc.city}` : bc.city}
                                                    </Typography>
                                                </Box>
                                            </Box>
                                        </TableCell>
                                        <TableCell align="center">
                                            <Typography sx={{ fontWeight: 700, fontSize: '0.85rem' }}>{bc.total_fleet}</Typography>
                                        </TableCell>
                                        <TableCell align="center">
                                            <Chip
                                                label={`${bc.available_bikes} Avail`}
                                                size="small"
                                                sx={{
                                                    height: 22,
                                                    fontWeight: 700,
                                                    fontSize: '0.72rem',
                                                    bgcolor: bc.available_bikes > 0 ? (isDark ? 'rgba(16,185,129,0.18)' : '#ECFDF5') : (isDark ? 'rgba(239,68,68,0.18)' : '#FEF2F2'),
                                                    color: bc.available_bikes > 0 ? (isDark ? '#34D399' : '#059669') : (isDark ? '#F87171' : '#DC2626'),
                                                }}
                                            />
                                        </TableCell>
                                        <TableCell align="center">
                                            <Typography sx={{ fontWeight: 800, fontSize: '0.85rem', color: isDark ? '#60A5FA' : '#2563EB' }}>
                                                {bc.active_bookings_today}
                                            </Typography>
                                        </TableCell>
                                        <TableCell align="right">
                                            <Typography sx={{ fontWeight: 800, fontSize: '0.88rem', color: isDark ? '#34D399' : '#059669' }}>
                                                ₹{Number(bc.month_revenue || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                                            </Typography>
                                        </TableCell>
                                        <TableCell align="center">
                                            <Chip
                                                label={bc.pending_enquiries}
                                                size="small"
                                                sx={{
                                                    height: 22,
                                                    fontWeight: 700,
                                                    fontSize: '0.72rem',
                                                    bgcolor: bc.pending_enquiries > 0 ? (isDark ? 'rgba(245,158,11,0.18)' : '#FFFBEB') : (isDark ? 'rgba(255,255,255,0.05)' : '#F1F5F9'),
                                                    color: bc.pending_enquiries > 0 ? (isDark ? '#FBBF24' : '#D97706') : 'text.secondary',
                                                }}
                                            />
                                        </TableCell>
                                        <TableCell align="center">
                                            <Chip
                                                label={bc.expiring_documents > 0 ? `${bc.expiring_documents} expiring` : 'All valid'}
                                                size="small"
                                                sx={{
                                                    height: 22,
                                                    fontWeight: 700,
                                                    fontSize: '0.72rem',
                                                    bgcolor: bc.expiring_documents > 0 ? (isDark ? 'rgba(239,68,68,0.18)' : '#FEF2F2') : (isDark ? 'rgba(16,185,129,0.18)' : '#ECFDF5'),
                                                    color: bc.expiring_documents > 0 ? (isDark ? '#F87171' : '#DC2626') : (isDark ? '#34D399' : '#059669'),
                                                }}
                                            />
                                        </TableCell>
                                        <TableCell align="right" sx={{ pr: 2.5 }}>
                                            <Button
                                                size="small"
                                                variant="outlined"
                                                onClick={() => router.get('/admin/dashboard', { store_id: bc.store_id })}
                                                sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.72rem', borderRadius: 1.5, py: 0.3, px: 1.2 }}
                                            >
                                                Filter Console
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </Card>
            )}

            {/* 7 Multi-Service Summary & Operations Deck */}
            {service_metrics.length > 0 && (
                <Box sx={{ mb: 4 }}>
                    <Box sx={{ mb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Typography sx={{ fontSize: '0.9rem', fontWeight: 800, color: 'text.primary', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                Multi-Service Operations & Fleet Capacity
                            </Typography>
                            <Chip
                                label={`${service_metrics.length} Service Lines Active`}
                                size="small"
                                sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700, bgcolor: isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9', color: 'text.secondary' }}
                            />
                        </Box>
                        <Button
                            component={Link}
                            href="/admin/services/bookings"
                            size="small"
                            endIcon={<ArrowForwardIcon sx={{ fontSize: 14 }} />}
                            sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.78rem', color: isDark ? '#60A5FA' : '#2563EB' }}
                        >
                            All Service Bookings
                        </Button>
                    </Box>

                    {/* Mobile Multi-Service Capacity Horizontal Snap Carousel (< md) */}
                    <div className="md:hidden -mx-4 px-4 flex gap-3 overflow-x-auto snap-x no-scrollbar pb-1">
                        {service_metrics.map((sm) => {
                            const meta = getServiceMeta(sm.type);
                            const isTwoWheeler = sm.type === 'two_wheelers';
                            const availPct = sm.items_count > 0
                                ? Math.round(((sm.available_items ?? 0) / sm.items_count) * 100)
                                : 0;
                            const bookingsUrl = isTwoWheeler ? '/admin/bookings' : `/admin/services/${sm.type}/bookings`;
                            const itemsUrl = isTwoWheeler ? '/admin/bikes' : `/admin/services/${sm.type}/items`;

                            return (
                                <div
                                    key={sm.type}
                                    className="w-[78vw] max-w-[300px] shrink-0 snap-start rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 overflow-hidden flex flex-col"
                                >
                                    <div className="h-1" style={{ backgroundColor: meta.color }} />
                                    <div className="p-3.5 flex-1 flex flex-col">
                                        <div className="flex items-center justify-between gap-2 mb-2.5">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <Box sx={{ p: 0.6, bgcolor: meta.bg, color: meta.color, borderRadius: 1.5, display: 'flex', flexShrink: 0 }}>
                                                    {getServiceIcon(sm.type)}
                                                </Box>
                                                <span className="text-sm font-extrabold text-slate-900 dark:text-white truncate">{sm.label}</span>
                                            </div>
                                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 shrink-0 tabular-nums">
                                                {sm.available_items ?? 0}/{sm.items_count ?? 0}
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-3 gap-1.5 text-center p-2 rounded-lg bg-slate-50 dark:bg-white/5 mb-2.5">
                                            <div>
                                                <div className="text-[10px] text-slate-500 dark:text-slate-400">Avail</div>
                                                <div className="text-sm font-black tabular-nums text-slate-900 dark:text-white">{sm.available_items ?? 0}</div>
                                            </div>
                                            <div>
                                                <div className="text-[10px] text-slate-500 dark:text-slate-400">Active</div>
                                                <div className="text-sm font-black tabular-nums text-blue-600 dark:text-blue-400">{sm.active_bookings ?? 0}</div>
                                            </div>
                                            <div>
                                                <div className="text-[10px] text-slate-500 dark:text-slate-400">Ready</div>
                                                <div className="text-sm font-black tabular-nums text-emerald-600 dark:text-emerald-400">{availPct}%</div>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between text-xs mb-2.5">
                                            <span className="text-slate-500 dark:text-slate-400">{sm.booked_items || 0} Booked · {sm.maintenance_items || 0} Maint</span>
                                            <span className="font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                                                ₹{Number(sm.month_revenue || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 mt-auto">
                                            <Button component={Link} href={bookingsUrl} variant="outlined" size="small" sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, minHeight: 36 }}>
                                                Bookings
                                            </Button>
                                            <Button component={Link} href={itemsUrl} variant="outlined" size="small" sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, minHeight: 36 }}>
                                                Items
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <Grid container spacing={2} disableEqualOverflow sx={{ display: { xs: 'none', md: 'flex' } }}>
                        {service_metrics.map((sm) => {
                            const meta = getServiceMeta(sm.type);
                            const isTwoWheeler = sm.type === 'two_wheelers';
                            const availPct = sm.items_count > 0
                                ? Math.round(((sm.available_items ?? 0) / sm.items_count) * 100)
                                : 0;

                            const walkInUrl = isTwoWheeler
                                ? '/admin/bookings/create'
                                : `/admin/services/${sm.type}/bookings/create`;
                            const bookingsUrl = isTwoWheeler
                                ? '/admin/bookings'
                                : `/admin/services/${sm.type}/bookings`;
                            const itemsUrl = isTwoWheeler
                                ? '/admin/bikes'
                                : `/admin/services/${sm.type}/items`;

                            return (
                                <Grid key={sm.type} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
                                    <Card
                                        sx={{
                                            borderRadius: 2.5,
                                            border: '1px solid',
                                            borderColor: 'divider',
                                            bgcolor: 'background.paper',
                                            boxShadow: '0 1px 2px rgba(0,0,0,0.02)',
                                            transition: 'all 0.15s ease',
                                            '&:hover': { borderColor: meta.color, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' },
                                            display: 'flex',
                                            flexDirection: 'column',
                                            height: '100%',
                                        }}
                                    >
                                        <Box sx={{ height: 3, bgcolor: meta.color }} />
                                        <CardContent sx={{ p: 2, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                                            {/* Header: Service Name & Availability Pill */}
                                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                    <Box sx={{ p: 0.6, bgcolor: meta.bg, color: meta.color, borderRadius: 1.5, display: 'flex' }}>
                                                        {getServiceIcon(sm.type)}
                                                    </Box>
                                                    <Typography sx={{ fontWeight: 800, fontSize: '0.85rem', color: 'text.primary' }}>
                                                        {sm.label}
                                                    </Typography>
                                                </Box>
                                                <Chip
                                                    label={`${sm.available_items ?? 0}/${sm.items_count ?? 0} Avail`}
                                                    size="small"
                                                    sx={{
                                                        height: 20,
                                                        fontSize: '0.68rem',
                                                        fontWeight: 700,
                                                        bgcolor: (sm.available_items ?? 0) > 0
                                                            ? (isDark ? 'rgba(16,185,129,0.15)' : '#ECFDF5')
                                                            : (isDark ? 'rgba(239,68,68,0.15)' : '#FEF2F2'),
                                                        color: (sm.available_items ?? 0) > 0
                                                            ? (isDark ? '#34D399' : '#059669')
                                                            : (isDark ? '#F87171' : '#DC2626'),
                                                        border: '1px solid',
                                                        borderColor: (sm.available_items ?? 0) > 0
                                                            ? (isDark ? 'rgba(16,185,129,0.3)' : '#A7F3D0')
                                                            : (isDark ? 'rgba(239,68,68,0.3)' : '#FECACA'),
                                                    }}
                                                />
                                            </Box>

                                            {/* 3 Core Summary Stats: Available Items, Active Bookings, Today's Check-ins */}
                                            <Grid container spacing={1} disableEqualOverflow sx={{ mb: 1.5 }}>
                                                {/* 1. Available Items */}
                                                <Grid size={{ xs: 4 }}>
                                                    <Box
                                                        sx={{
                                                            p: 1,
                                                            borderRadius: 2,
                                                            bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC',
                                                            border: '1px solid',
                                                            borderColor: 'divider',
                                                            textAlign: 'center',
                                                        }}
                                                    >
                                                        <Typography sx={{ fontSize: '0.62rem', fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.02em' }}>
                                                            Available
                                                        </Typography>
                                                        <Typography variant="h6" sx={{ fontWeight: 900, color: (sm.available_items ?? 0) > 0 ? (isDark ? '#34D399' : '#059669') : 'text.disabled', lineHeight: 1.2, my: 0.3 }}>
                                                            {sm.available_items ?? 0}
                                                        </Typography>
                                                        <Typography sx={{ fontSize: '0.62rem', color: 'text.disabled', fontWeight: 600 }}>
                                                            / {sm.items_count ?? 0} items
                                                        </Typography>
                                                    </Box>
                                                </Grid>

                                                {/* 2. Active Bookings */}
                                                <Grid size={{ xs: 4 }}>
                                                    <Box
                                                        sx={{
                                                            p: 1,
                                                            borderRadius: 2,
                                                            bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC',
                                                            border: '1px solid',
                                                            borderColor: 'divider',
                                                            textAlign: 'center',
                                                        }}
                                                    >
                                                        <Typography sx={{ fontSize: '0.62rem', fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.02em' }}>
                                                            Active
                                                        </Typography>
                                                        <Typography variant="h6" sx={{ fontWeight: 900, color: (sm.active_bookings ?? 0) > 0 ? (isDark ? '#60A5FA' : '#2563EB') : 'text.disabled', lineHeight: 1.2, my: 0.3 }}>
                                                            {sm.active_bookings ?? 0}
                                                        </Typography>
                                                        <Typography sx={{ fontSize: '0.62rem', color: 'text.disabled', fontWeight: 600 }}>
                                                            on trip/run
                                                        </Typography>
                                                    </Box>
                                                </Grid>

                                                {/* 3. Today's Service Check-ins */}
                                                <Grid size={{ xs: 4 }}>
                                                    <Box
                                                        sx={{
                                                            p: 1,
                                                            borderRadius: 2,
                                                            bgcolor: (sm.today_check_ins ?? 0) > 0
                                                                ? (isDark ? 'rgba(245,158,11,0.1)' : '#FFFBEB')
                                                                : (isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC'),
                                                            border: '1px solid',
                                                            borderColor: (sm.today_check_ins ?? 0) > 0
                                                                ? (isDark ? 'rgba(245,158,11,0.3)' : '#FDE68A')
                                                                : 'divider',
                                                            textAlign: 'center',
                                                        }}
                                                    >
                                                        <Typography sx={{ fontSize: '0.62rem', fontWeight: 700, color: (sm.today_check_ins ?? 0) > 0 ? (isDark ? '#FBBF24' : '#D97706') : 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.02em' }}>
                                                            Today's In
                                                        </Typography>
                                                        <Typography variant="h6" sx={{ fontWeight: 900, color: (sm.today_check_ins ?? 0) > 0 ? (isDark ? '#FBBF24' : '#D97706') : 'text.disabled', lineHeight: 1.2, my: 0.3 }}>
                                                            {sm.today_check_ins ?? 0}
                                                        </Typography>
                                                        <Typography sx={{ fontSize: '0.62rem', color: (sm.today_check_ins ?? 0) > 0 ? (isDark ? '#FBBF24' : '#D97706') : 'text.disabled', fontWeight: 600 }}>
                                                            check-ins
                                                        </Typography>
                                                    </Box>
                                                </Grid>
                                            </Grid>

                                            {/* Capacity Utilization Progress Bar */}
                                            <Box sx={{ mb: 1.5 }}>
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                                                    <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary', fontWeight: 600 }}>
                                                        Capacity Ready
                                                    </Typography>
                                                    <Typography sx={{ fontSize: '0.68rem', fontWeight: 700, color: availPct > 30 ? (isDark ? '#34D399' : '#059669') : '#EF4444' }}>
                                                        {availPct}%
                                                    </Typography>
                                                </Box>
                                                <LinearProgress
                                                    variant="determinate"
                                                    value={availPct}
                                                    sx={{
                                                        height: 5,
                                                        borderRadius: 2.5,
                                                        bgcolor: isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9',
                                                        '& .MuiLinearProgress-bar': {
                                                            borderRadius: 2.5,
                                                            bgcolor: availPct > 30 ? meta.color : '#EF4444',
                                                        },
                                                    }}
                                                />
                                            </Box>

                                            {/* Detailed Fleet Status & Revenue Row */}
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5, px: 0.5 }}>
                                                <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary', fontWeight: 600 }}>
                                                    ● {sm.booked_items || 0} Booked · {sm.maintenance_items || 0} Maint
                                                </Typography>
                                                <Typography sx={{ fontSize: '0.8rem', fontWeight: 800, color: isDark ? '#34D399' : '#059669' }}>
                                                    ₹{Number(sm.month_revenue || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                                                </Typography>
                                            </Box>

                                            <Divider sx={{ my: 0.5 }} />

                                            {/* Action Buttons */}
                                            <Stack direction="row" spacing={0.8} sx={{ mt: 'auto', pt: 1.2 }}>
                                                <Button
                                                    component={Link}
                                                    href={walkInUrl}
                                                    variant="contained"
                                                    size="small"
                                                    sx={{
                                                        textTransform: 'none',
                                                        fontWeight: 700,
                                                        borderRadius: 1.5,
                                                        fontSize: '0.72rem',
                                                        py: 0.4,
                                                        px: 1,
                                                        flexGrow: 1,
                                                        bgcolor: isDark ? '#2563EB' : '#0F172A',
                                                        color: 'common.white',
                                                        '&:hover': { bgcolor: isDark ? '#1D4ED8' : '#1E293B' },
                                                    }}
                                                >
                                                    + Walk-In
                                                </Button>
                                                <Button
                                                    component={Link}
                                                    href={bookingsUrl}
                                                    variant="outlined"
                                                    size="small"
                                                    sx={{
                                                        textTransform: 'none',
                                                        fontWeight: 600,
                                                        borderRadius: 1.5,
                                                        fontSize: '0.72rem',
                                                        py: 0.4,
                                                        px: 1,
                                                        color: 'text.primary',
                                                        borderColor: 'divider',
                                                        '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.05)' : '#F8FAFC' },
                                                    }}
                                                >
                                                    Bookings
                                                </Button>
                                                <Button
                                                    component={Link}
                                                    href={itemsUrl}
                                                    variant="outlined"
                                                    size="small"
                                                    sx={{
                                                        textTransform: 'none',
                                                        fontWeight: 600,
                                                        borderRadius: 1.5,
                                                        fontSize: '0.72rem',
                                                        py: 0.4,
                                                        px: 1,
                                                        color: 'text.primary',
                                                        borderColor: 'divider',
                                                        '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.05)' : '#F8FAFC' },
                                                    }}
                                                >
                                                    Items
                                                </Button>
                                            </Stack>
                                        </CardContent>
                                    </Card>
                                </Grid>
                            );
                        })}
                    </Grid>
                </Box>
            )}

            {/* Operations Live Stream Section (Tabbed Segmented Control) */}
            <Paper
                sx={{
                    borderRadius: 3,
                    border: '1px solid',
                    borderColor: 'divider',
                    overflow: 'hidden',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                    bgcolor: 'background.paper',
                }}
            >
                {/* Deck Controls Header */}
                <Box
                    sx={{
                        p: { xs: 2, sm: 2.5 },
                        borderBottom: '1px solid',
                        borderColor: 'divider',
                        display: 'flex',
                        flexDirection: { xs: 'column', md: 'row' },
                        justifyContent: 'space-between',
                        alignItems: { md: 'center' },
                        gap: 2,
                    }}
                >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                        <Tabs
                            value={activeTab}
                            onChange={(e, val) => setActiveTab(val)}
                            sx={{
                                minHeight: 36,
                                '& .MuiTab-root': {
                                    minHeight: 36,
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    fontSize: '0.85rem',
                                    px: 2,
                                    borderRadius: 2,
                                    color: 'text.secondary',
                                    '&.Mui-selected': {
                                        color: 'text.primary',
                                        bgcolor: isDark ? 'rgba(255,255,255,0.07)' : '#F1F5F9',
                                    },
                                },
                                '& .MuiTabs-indicator': { display: 'none' },
                            }}
                        >
                            <Tab label={`⚡ All Services Pipeline (${recent_service_bookings.length})`} />
                            <Tab label={`🛵 Bike Fleet Rentals (${recent_bookings.length})`} />
                        </Tabs>
                    </Box>

                    {/* Quick Filter Pills */}
                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                        <Typography sx={{ fontSize: '0.75rem', fontWeight: 600, color: 'text.disabled' }}>
                            Status:
                        </Typography>
                        {['all', 'confirmed', 'in_progress', 'returned', 'completed'].map((st) => (
                            <Chip
                                key={st}
                                label={st === 'all' ? 'All' : st.replace('_', ' ')}
                                size="small"
                                onClick={() => setStatusFilter(st)}
                                sx={{
                                    height: 24,
                                    fontSize: '0.72rem',
                                    fontWeight: statusFilter === st ? 800 : 600,
                                    textTransform: 'capitalize',
                                    cursor: 'pointer',
                                    bgcolor: statusFilter === st ? (isDark ? '#3B82F6' : '#0F172A') : (isDark ? 'rgba(255,255,255,0.05)' : '#F8FAFC'),
                                    color: statusFilter === st ? '#FFFFFF' : 'text.secondary',
                                    border: '1px solid',
                                    borderColor: statusFilter === st ? (isDark ? '#3B82F6' : '#0F172A') : 'divider',
                                    '&:hover': { bgcolor: statusFilter === st ? (isDark ? '#2563EB' : '#1E293B') : (isDark ? 'rgba(255,255,255,0.09)' : '#F1F5F9') },
                                }}
                            />
                        ))}
                    </Stack>
                </Box>

                {/* TAB 0: Multi-Service Bookings */}
                {activeTab === 0 && (
                    <>
                        {/* Mobile Cards (< md) */}
                        <div className="md:hidden p-3 space-y-2.5">
                            {filteredServiceBookings.length > 0 ? (
                                filteredServiceBookings.map((b) => {
                                    const meta = getServiceMeta(b.service_type);
                                    return (
                                        <div key={b.id} className="rounded-xl border border-slate-200 dark:border-white/10 p-3.5 bg-white dark:bg-slate-900">
                                            <div className="flex items-center justify-between gap-2 mb-2">
                                                <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white">
                                                    {b.booking_number}
                                                </span>
                                                <div className="shrink-0">{getStatusBadge(b.status)}</div>
                                            </div>
                                            <div className="mb-2">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-[11px] font-bold uppercase tracking-wide" style={{ color: meta.color }}>{meta.label}</span>
                                                    <span className="text-slate-300 dark:text-slate-600">·</span>
                                                    <span className="text-sm font-bold text-slate-900 dark:text-white truncate">{b.service_name}</span>
                                                </div>
                                                <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 mt-0.5">
                                                    {b.customer_name} {b.customer_phone ? `· ${b.customer_phone}` : ''}
                                                </div>
                                            </div>
                                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-white/10">
                                                <div className="min-w-0">
                                                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{b.start_date || '—'}</div>
                                                    <div className="text-sm font-extrabold tabular-nums text-slate-900 dark:text-white">
                                                        ₹{Number(b.total_amount || 0).toLocaleString('en-IN')}
                                                        {b.balance_due > 0 && (
                                                            <span className="ml-1.5 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                                                                (Due ₹{b.balance_due})
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                                <Button
                                                    component={Link}
                                                    href={`/admin/services/${b.service_type}/bookings/${b.id}`}
                                                    size="small"
                                                    variant="outlined"
                                                    sx={{ textTransform: 'none', borderRadius: 2, fontWeight: 700, minHeight: 38, flexShrink: 0 }}
                                                >
                                                    Details
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <p className="text-center text-sm text-slate-500 py-6">No service bookings found matching &quot;{statusFilter}&quot;.</p>
                            )}
                        </div>

                        <TableContainer sx={{ display: { xs: 'none', md: 'block' }, overflowX: 'auto' }}>
                        <Table sx={{ minWidth: 920 }} size="small">
                            <TableHead sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.04)' : '#F8FAFC' }}>
                                <TableRow>
                                    <TableCell sx={{ fontWeight: 800, fontSize: '0.72rem', color: 'text.secondary', textTransform: 'uppercase', py: 1.5 }}>Reference #</TableCell>
                                    <TableCell sx={{ fontWeight: 800, fontSize: '0.72rem', color: 'text.secondary', textTransform: 'uppercase', py: 1.5 }}>Service / Item</TableCell>
                                    <TableCell sx={{ fontWeight: 800, fontSize: '0.72rem', color: 'text.secondary', textTransform: 'uppercase', py: 1.5 }}>Customer</TableCell>
                                    <TableCell sx={{ fontWeight: 800, fontSize: '0.72rem', color: 'text.secondary', textTransform: 'uppercase', py: 1.5 }}>Schedule</TableCell>
                                    <TableCell sx={{ fontWeight: 800, fontSize: '0.72rem', color: 'text.secondary', textTransform: 'uppercase', py: 1.5 }}>Channel</TableCell>
                                    <TableCell sx={{ fontWeight: 800, fontSize: '0.72rem', color: 'text.secondary', textTransform: 'uppercase', py: 1.5 }}>Financials</TableCell>
                                    <TableCell sx={{ fontWeight: 800, fontSize: '0.72rem', color: 'text.secondary', textTransform: 'uppercase', py: 1.5 }}>Status</TableCell>
                                    <TableCell align="right" sx={{ fontWeight: 800, fontSize: '0.72rem', color: 'text.secondary', textTransform: 'uppercase', py: 1.5 }}>Action</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {filteredServiceBookings.length > 0 ? (
                                    filteredServiceBookings.map((b) => {
                                        const meta = getServiceMeta(b.service_type);
                                        return (
                                            <TableRow key={b.id} hover sx={{ '&:last-child td': { borderBottom: 0 } }}>
                                                {/* Ref */}
                                                <TableCell sx={{ py: 1.5 }}>
                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                                                        <Typography
                                                            sx={{
                                                                fontFamily: 'monospace',
                                                                fontWeight: 700,
                                                                fontSize: '0.8rem',
                                                                color: 'text.primary',
                                                                bgcolor: isDark ? 'rgba(255,255,255,0.07)' : '#F1F5F9',
                                                                px: 0.8,
                                                                py: 0.3,
                                                                borderRadius: 1.5,
                                                                border: '1px solid',
                                                                borderColor: 'divider',
                                                            }}
                                                        >
                                                            {b.booking_number}
                                                        </Typography>
                                                        <Tooltip title={copiedRef === b.booking_number ? 'Copied!' : 'Copy Reference'}>
                                                            <IconButton
                                                                size="small"
                                                                onClick={() => handleCopy(b.booking_number)}
                                                                sx={{ p: 0.3, color: copiedRef === b.booking_number ? '#10B981' : '#94A3B8' }}
                                                            >
                                                                {copiedRef === b.booking_number ? <CheckIcon sx={{ fontSize: 14 }} /> : <ContentCopyIcon sx={{ fontSize: 14 }} />}
                                                            </IconButton>
                                                        </Tooltip>
                                                    </Box>
                                                </TableCell>

                                                {/* Service / Item */}
                                                <TableCell sx={{ py: 1.5 }}>
                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                        <Box sx={{ p: 0.5, bgcolor: meta.bg, color: meta.color, borderRadius: 1.5, display: 'flex' }}>
                                                            {getServiceIcon(b.service_type)}
                                                        </Box>
                                                        <Box>
                                                            <Typography sx={{ fontWeight: 700, fontSize: '0.85rem', color: 'text.primary' }}>
                                                                {b.service_name}
                                                            </Typography>
                                                            <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary', fontWeight: 600 }}>
                                                                {meta.label}
                                                            </Typography>
                                                        </Box>
                                                    </Box>
                                                </TableCell>

                                                {/* Customer */}
                                                <TableCell sx={{ py: 1.5 }}>
                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
                                                        <Avatar
                                                            sx={{
                                                                width: 28,
                                                                height: 28,
                                                                fontSize: '0.75rem',
                                                                fontWeight: 800,
                                                                bgcolor: isDark ? 'rgba(255,255,255,0.12)' : '#E2E8F0',
                                                                color: 'text.primary',
                                                            }}
                                                        >
                                                            {(b.customer_name || 'U').charAt(0).toUpperCase()}
                                                        </Avatar>
                                                        <Box>
                                                            <Typography sx={{ fontWeight: 700, fontSize: '0.82rem', color: 'text.primary' }}>
                                                                {b.customer_name}
                                                            </Typography>
                                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mt: 0.2 }}>
                                                                <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary', fontFamily: 'monospace' }}>
                                                                    {b.customer_phone}
                                                                </Typography>
                                                                {b.customer_phone && (
                                                                    <Tooltip title="Chat on WhatsApp">
                                                                        <IconButton
                                                                            size="small"
                                                                            component="a"
                                                                            href={`https://wa.me/91${b.customer_phone.replace(/\D/g, '')}`}
                                                                            target="_blank"
                                                                            sx={{ p: 0.2, color: 'success.main' }}
                                                                        >
                                                                            <WhatsAppIcon sx={{ fontSize: 13 }} />
                                                                        </IconButton>
                                                                    </Tooltip>
                                                                )}
                                                            </Box>
                                                        </Box>
                                                    </Box>
                                                </TableCell>

                                                {/* Schedule */}
                                                <TableCell sx={{ py: 1.5 }}>
                                                    <Typography sx={{ fontWeight: 600, fontSize: '0.8rem', color: 'text.primary' }}>
                                                        {b.start_datetime}
                                                    </Typography>
                                                </TableCell>

                                                {/* Channel */}
                                                <TableCell sx={{ py: 1.5 }}>
                                                    <Chip
                                                        label={b.booking_channel === 'walk_in' ? 'Counter Walk-In' : 'Online Booking'}
                                                        size="small"
                                                        sx={{
                                                            height: 20,
                                                            fontSize: '0.68rem',
                                                            fontWeight: 700,
                                                            bgcolor: b.booking_channel === 'walk_in' ? (isDark ? 'rgba(255,255,255,0.07)' : '#F1F5F9') : (isDark ? 'rgba(59,130,246,0.18)' : '#EFF6FF'),
                                                            color: b.booking_channel === 'walk_in' ? 'text.secondary' : (isDark ? '#60A5FA' : '#1D4ED8'),
                                                        }}
                                                    />
                                                </TableCell>

                                                {/* Financials */}
                                                <TableCell align="right" sx={{ py: 1.5 }}>
                                                    <Typography sx={{ fontWeight: 800, fontSize: '0.85rem', color: 'text.primary' }}>
                                                        ₹{Number(b.total_amount || 0).toLocaleString('en-IN')}
                                                    </Typography>
                                                    <Typography
                                                        sx={{
                                                            fontSize: '0.72rem',
                                                            fontWeight: 700,
                                                            color: b.balance_due > 0 ? 'warning.main' : 'success.main',
                                                        }}
                                                    >
                                                        {b.balance_due > 0 ? `Due: ₹${b.balance_due}` : 'Paid in Full'}
                                                    </Typography>
                                                </TableCell>

                                                {/* Status */}
                                                <TableCell sx={{ py: 1.5 }}>
                                                    {getStatusBadge(b.status)}
                                                </TableCell>

                                                {/* Action */}
                                                <TableCell align="right" sx={{ py: 1.5 }}>
                                                    <Button
                                                        component={Link}
                                                        href={`/admin/services/${b.service_type}/bookings/${b.id}`}
                                                        size="small"
                                                        variant="outlined"
                                                        sx={{
                                                            textTransform: 'none',
                                                            borderRadius: 1.5,
                                                            fontWeight: 700,
                                                            py: 0.4,
                                                            px: 1.5,
                                                            fontSize: '0.75rem',
                                                            color: 'text.primary',
                                                            borderColor: 'divider',
                                                            '&:hover': { bgcolor: 'action.hover', borderColor: 'divider' },
                                                        }}
                                                    >
                                                        Details
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={8} align="center" sx={{ py: 5, color: 'text.disabled' }}>
                                            <Typography sx={{ fontSize: '0.85rem', fontWeight: 600 }}>
                                                No service bookings matching "{statusFilter}".
                                            </Typography>
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                    </>
                )}

                {/* TAB 1: Bike Fleet Bookings */}
                {activeTab === 1 && (
                    <>
                        {/* Mobile Cards (< md) */}
                        <div className="md:hidden p-3 space-y-2.5">
                            {filteredBikeBookings.length > 0 ? (
                                filteredBikeBookings.map((b) => (
                                    <div key={b.id} className="rounded-xl border border-slate-200 dark:border-white/10 p-3.5 bg-white dark:bg-slate-900">
                                        <div className="flex items-center justify-between gap-2 mb-2">
                                            <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white">
                                                {b.booking_reference}
                                            </span>
                                            <div className="shrink-0">{getStatusBadge(b.status)}</div>
                                        </div>
                                        <div className="mb-2">
                                            <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                                {b.bike?.brand} {b.bike?.model_name}
                                                {b.bike?.registration_number ? ` · ${b.bike.registration_number}` : ''}
                                            </div>
                                            <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 mt-0.5">
                                                {b.user?.name || 'Walk-in Customer'} {b.user?.phone ? `· ${b.user.phone}` : ''}
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-white/10">
                                            <div className="min-w-0">
                                                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                                    {b.start_date} → {b.end_date}
                                                </div>
                                                <div className="text-sm font-extrabold tabular-nums text-slate-900 dark:text-white">
                                                    ₹{Number(b.total_amount || 0).toLocaleString('en-IN')}
                                                </div>
                                            </div>
                                            <Button
                                                component={Link}
                                                href={`/admin/bookings/${b.id}/edit`}
                                                size="small"
                                                variant="outlined"
                                                sx={{ textTransform: 'none', borderRadius: 2, fontWeight: 700, minHeight: 38, flexShrink: 0 }}
                                            >
                                                Manage
                                            </Button>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <p className="text-center text-sm text-slate-500 py-6">No bike bookings found matching &quot;{statusFilter}&quot;.</p>
                            )}
                        </div>

                        <TableContainer sx={{ display: { xs: 'none', md: 'block' }, overflowX: 'auto' }}>
                        <Table sx={{ minWidth: 920 }} size="small">
                            <TableHead sx={{ bgcolor: 'action.hover' }}>
                                <TableRow>
                                    <TableCell sx={{ fontWeight: 800, fontSize: '0.72rem', color: 'text.secondary', textTransform: 'uppercase', py: 1.5 }}>Booking Reference</TableCell>
                                    <TableCell sx={{ fontWeight: 800, fontSize: '0.72rem', color: 'text.secondary', textTransform: 'uppercase', py: 1.5 }}>Customer</TableCell>
                                    <TableCell sx={{ fontWeight: 800, fontSize: '0.72rem', color: 'text.secondary', textTransform: 'uppercase', py: 1.5 }}>Vehicle Assigned</TableCell>
                                    <TableCell sx={{ fontWeight: 800, fontSize: '0.72rem', color: 'text.secondary', textTransform: 'uppercase', py: 1.5 }}>Pickup Hub</TableCell>
                                    <TableCell sx={{ fontWeight: 800, fontSize: '0.72rem', color: 'text.secondary', textTransform: 'uppercase', py: 1.5 }}>Trip Window</TableCell>
                                    <TableCell sx={{ fontWeight: 800, fontSize: '0.72rem', color: 'text.secondary', textTransform: 'uppercase', py: 1.5 }}>Status</TableCell>
                                    <TableCell align="right" sx={{ fontWeight: 800, fontSize: '0.72rem', color: 'text.secondary', textTransform: 'uppercase', py: 1.5 }}>Gross Fare</TableCell>
                                    <TableCell align="right" sx={{ fontWeight: 800, fontSize: '0.72rem', color: 'text.secondary', textTransform: 'uppercase', py: 1.5 }}>Action</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {filteredBikeBookings.length > 0 ? (
                                    filteredBikeBookings.map((b) => (
                                        <TableRow key={b.id} hover sx={{ '&:last-child td': { borderBottom: 0 } }}>
                                            {/* Ref */}
                                            <TableCell sx={{ py: 1.5 }}>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                                                    <Typography
                                                        sx={{
                                                            fontFamily: 'monospace',
                                                            fontWeight: 700,
                                                            fontSize: '0.8rem',
                                                            color: 'text.primary',
                                                            bgcolor: 'action.hover',
                                                            px: 0.8,
                                                            py: 0.3,
                                                            borderRadius: 1.5,
                                                            border: '1px solid',
                                                            borderColor: 'divider',
                                                        }}
                                                    >
                                                        {b.booking_reference}
                                                    </Typography>
                                                    <Tooltip title={copiedRef === b.booking_reference ? 'Copied!' : 'Copy Reference'}>
                                                        <IconButton
                                                            size="small"
                                                            onClick={() => handleCopy(b.booking_reference)}
                                                            sx={{ p: 0.3, color: copiedRef === b.booking_reference ? 'success.main' : 'text.disabled' }}
                                                        >
                                                            {copiedRef === b.booking_reference ? <CheckIcon sx={{ fontSize: 14 }} /> : <ContentCopyIcon sx={{ fontSize: 14 }} />}
                                                        </IconButton>
                                                    </Tooltip>
                                                </Box>
                                            </TableCell>

                                            {/* Customer */}
                                            <TableCell sx={{ py: 1.5 }}>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2 }}>
                                                    <Avatar
                                                        sx={{
                                                            width: 28,
                                                            height: 28,
                                                            fontSize: '0.75rem',
                                                            fontWeight: 800,
                                                            bgcolor: 'action.selected',
                                                            color: 'text.primary',
                                                        }}
                                                    >
                                                        {(b.user?.name || 'W').charAt(0).toUpperCase()}
                                                    </Avatar>
                                                    <Box>
                                                        <Typography sx={{ fontWeight: 700, fontSize: '0.82rem', color: 'text.primary' }}>
                                                            {b.user?.name || 'Walk-in Customer'}
                                                        </Typography>
                                                        <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary', fontFamily: 'monospace' }}>
                                                            {b.user?.phone}
                                                        </Typography>
                                                    </Box>
                                                </Box>
                                            </TableCell>

                                            {/* Vehicle */}
                                            <TableCell sx={{ py: 1.5 }}>
                                                <Typography sx={{ fontWeight: 700, fontSize: '0.82rem', color: 'text.primary' }}>
                                                    {b.bike?.brand} {b.bike?.model_name}
                                                </Typography>
                                                <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary', fontFamily: 'monospace', fontWeight: 600 }}>
                                                    {b.bike?.registration_number}
                                                </Typography>
                                            </TableCell>

                                            {/* Hub */}
                                            <TableCell sx={{ py: 1.5 }}>
                                                <Typography sx={{ fontSize: '0.8rem', fontWeight: 600, color: 'text.primary' }}>
                                                    {b.pickup_store?.name || b.pickup_store?.city || 'Hub'}
                                                </Typography>
                                            </TableCell>

                                            {/* Schedule */}
                                            <TableCell sx={{ py: 1.5 }}>
                                                <Typography sx={{ fontSize: '0.78rem', fontWeight: 600, color: 'text.primary' }}>
                                                    {b.start_date} → {b.end_date}
                                                </Typography>
                                            </TableCell>

                                            {/* Status */}
                                            <TableCell sx={{ py: 1.5 }}>
                                                {getStatusBadge(b.status)}
                                            </TableCell>

                                            {/* Amount */}
                                            <TableCell align="right" sx={{ py: 1.5 }}>
                                                <Typography sx={{ fontWeight: 800, fontSize: '0.85rem', color: 'text.primary' }}>
                                                    ₹{Number(b.total_amount || 0).toLocaleString('en-IN')}
                                                </Typography>
                                            </TableCell>

                                            {/* Action */}
                                            <TableCell align="right" sx={{ py: 1.5 }}>
                                                <Button
                                                    component={Link}
                                                    href={`/admin/bookings/${b.id}/edit`}
                                                    size="small"
                                                    variant="outlined"
                                                    sx={{
                                                        textTransform: 'none',
                                                        borderRadius: 1.5,
                                                        fontWeight: 700,
                                                        py: 0.4,
                                                        px: 1.5,
                                                        fontSize: '0.75rem',
                                                        color: 'text.primary',
                                                        borderColor: 'divider',
                                                        '&:hover': { bgcolor: 'action.hover', borderColor: 'text.secondary' },
                                                    }}
                                                >
                                                    Manage
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={8} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                                            <Typography sx={{ fontSize: '0.85rem', fontWeight: 600 }}>
                                                No bike bookings found matching "{statusFilter}".
                                            </Typography>
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                    </>
                )}
            </Paper>
        </AdminLayout>
    );
}
