import React, { useState, useMemo, useEffect } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';
import DispatchIndex from '../Dispatch/Index';
import { useColorMode } from '../../../theme/ColorModeContext';
import { calculateInclusiveGst } from '@/utils/gstCalculator';
import {
    Box,
    Typography,
    Grid,
    Card,
    CardContent,
    Button,
    ButtonGroup,
    TextField,
    MenuItem,
    Chip,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    IconButton,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Pagination,
    Stack,
    Tooltip,
    Divider,
    ToggleButton,
    ToggleButtonGroup,
    Menu,
    ListItemIcon,
    ListItemText,
    Drawer,
    Alert,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ViewListIcon from '@mui/icons-material/ViewList';
import ViewModuleIcon from '@mui/icons-material/ViewModule';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import TodayIcon from '@mui/icons-material/Today';
import EditIcon from '@mui/icons-material/Edit';
import CurrencyRupeeIcon from '@mui/icons-material/CurrencyRupee';
import SearchIcon from '@mui/icons-material/Search';
import FilterListOffIcon from '@mui/icons-material/FilterListOff';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import PersonIcon from '@mui/icons-material/Person';
import PhoneIcon from '@mui/icons-material/Phone';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import AssignmentReturnIcon from '@mui/icons-material/AssignmentReturn';
import CancelIcon from '@mui/icons-material/Cancel';
import LanguageIcon from '@mui/icons-material/Language';
import StorefrontIcon from '@mui/icons-material/Storefront';
import AddIcon from '@mui/icons-material/Add';
import DownloadIcon from '@mui/icons-material/Download';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import HandoverWizardModal from '../../../Components/BookingModals/HandoverWizardModal';
import SendReviewLinkButton from '@/Components/Common/SendReviewLinkButton';
import ReturnInspectionWizardModal from '../../../Components/BookingModals/ReturnInspectionWizardModal';
import WalkInQuickBookModal from '@/Components/Admin/WalkInQuickBookModal';
import { usePullToRefresh, PullToRefreshPill } from '@/hooks/usePullToRefresh';

export default function BookingsIndex({
    bookings = { data: [], links: [], current_page: 1, last_page: 1, total: 0 },
    calendar_events = [],
    stats = {},
    stores = [],
    statuses = [],
    channels = [],
    filters = {},
    initial_action = '',
    two_wheeler_items = [],
    dispatch_data = null,
}) {
    const { mode } = useColorMode();
    const isDark = mode === 'dark';

    const [viewMode, setViewMode] = useState(filters.view_mode || 'list');
    const [createDrawerOpen, setCreateDrawerOpen] = useState(initial_action === 'create');
    const offlineForm = useForm({
        service_item_id: two_wheeler_items[0]?.id || '',
        store_id: filters.store_id || stores[0]?.id || '',
        customer_name: '',
        customer_phone: '',
        customer_email: '',
        booking_channel: 'offline_walkin',
        start_datetime: new Date().toISOString().slice(0, 16),
        end_datetime: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
        quantity: 1,
        base_amount: two_wheeler_items[0]?.price_base || 500,
        advance_paid: 0,
        payment_method: 'cash',
        status: 'held',
        customer_notes: '',
        admin_notes: '',
    });

    const handleOfflineCreateSubmit = (e) => {
        e.preventDefault();
        offlineForm.post('/admin/services/two_wheelers/bookings', {
            preserveScroll: true,
            onSuccess: () => {
                setCreateDrawerOpen(false);
                offlineForm.reset('customer_name', 'customer_phone', 'customer_email', 'customer_notes', 'admin_notes');
            },
        });
    };
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [selectedStore, setSelectedStore] = useState(filters.store_id || '');
    const [selectedChannel, setSelectedChannel] = useState(filters.channel || '');
    const [selectedStatus, setSelectedStatus] = useState(filters.status || '');
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');

    // Calendar state
    const [currentMonth, setCurrentMonth] = useState(filters.month || new Date().toISOString().slice(0, 7));
    const [selectedEvent, setSelectedEvent] = useState(null);

    // Modal inspection wizards state
    const [handoverBooking, setHandoverBooking] = useState(null);
    const [returnBooking, setReturnBooking] = useState(null);
    const [walkInOpen, setWalkInOpen] = useState(false);
    const { pullDistance, refreshing } = usePullToRefresh();
    const [actionMenuState, setActionMenuState] = useState({ anchorEl: null, booking: null });

    useEffect(() => {
        setSelectedStore(filters.store_id || '');
    }, [filters.store_id]);

    const handleQuickStatusUpdate = (booking, nextStatus) => {
        setActionMenuState({ anchorEl: null, booking: null });
        router.put(`/admin/bookings/${booking.id}`, {
            start_date: booking.start_date,
            end_date: booking.end_date,
            pickup_store_id: booking.pickup_store?.id,
            return_store_id: booking.return_store?.id || booking.pickup_store?.id,
            status: nextStatus,
        }, {
            preserveScroll: true,
        });
    };

    const handleExportCsv = () => {
        const headers = ['Booking Ref', 'Channel', 'Customer', 'Phone', 'Bike', 'Reg No', 'Start Date', 'End Date', 'Pickup Hub', 'Status', 'Total', 'Paid', 'Balance'];
        const rows = (bookings.data || []).map((b) => {
            const bal = Math.max(0, (b.total_amount || 0) - (b.paid_amount || 0));
            return [
                b.booking_reference,
                b.channel,
                b.user?.name || '',
                b.user?.phone || '',
                b.bike?.model || '',
                b.bike?.registration_number || '',
                b.start_date || '',
                b.end_date || '',
                b.pickup_store?.name || '',
                b.status,
                b.total_amount || 0,
                b.paid_amount || 0,
                bal,
            ].map((val) => `"${String(val).replace(/"/g, '""')}"`).join(',');
        });
        const csvContent = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `bookings-export-${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const handleFilterChange = (overrides = {}) => {
        const queryParams = {
            search: searchTerm,
            store_id: selectedStore,
            channel: selectedChannel,
            status: selectedStatus,
            date_from: dateFrom,
            date_to: dateTo,
            view_mode: viewMode,
            month: currentMonth,
            ...overrides,
        };

        Object.keys(queryParams).forEach((k) => {
            if (!queryParams[k]) delete queryParams[k];
        });

        router.get('/admin/bookings', queryParams, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleResetFilters = () => {
        setSearchTerm('');
        setSelectedStore('');
        setSelectedChannel('');
        setSelectedStatus('');
        setDateFrom('');
        setDateTo('');
        router.get('/admin/bookings', { view_mode: viewMode, month: currentMonth });
    };

    const handleViewModeChange = (mode) => {
        setViewMode(mode);
        handleFilterChange({ view_mode: mode });
    };

    // Month navigation
    const handlePrevMonth = () => {
        const [y, m] = currentMonth.split('-').map(Number);
        const d = new Date(y, m - 2, 1);
        const newM = d.toISOString().slice(0, 7);
        setCurrentMonth(newM);
        handleFilterChange({ month: newM });
    };

    const handleNextMonth = () => {
        const [y, m] = currentMonth.split('-').map(Number);
        const d = new Date(y, m, 1);
        const newM = d.toISOString().slice(0, 7);
        setCurrentMonth(newM);
        handleFilterChange({ month: newM });
    };

    const handleTodayMonth = () => {
        const newM = new Date().toISOString().slice(0, 7);
        setCurrentMonth(newM);
        handleFilterChange({ month: newM });
    };

    const getWhatsAppUrl = (phone, name, bookingRef, bookingObj = null) => {
        if (!phone) return null;
        const cleanPhone = phone.replace(/\D/g, '').replace(/^0+/, '');
        const targetPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
        const pickupSpot = bookingObj?.pickup_location_details
            ? `${bookingObj?.pickup_point?.name || bookingObj?.pickup_store?.name || 'Hub'} (${bookingObj.pickup_location_details})`
            : (bookingObj?.pickup_point?.name || bookingObj?.pickup_store?.name || '');
        const mapsUrl = bookingObj?.custom_pickup_maps_url || bookingObj?.pickup_point?.google_maps_url || bookingObj?.pickup_store?.google_maps_url || '';
        const passUrl = bookingObj?.id && typeof window !== 'undefined'
            ? `${window.location.origin}/bookings/${bookingObj.id}/confirmation`
            : '';
        const lines = [
            `Hello ${name || 'Rider'}, your GK WhizWheel Pass #${bookingRef || ''} is ready!`,
            pickupSpot ? `Pickup: ${pickupSpot}` : '',
            mapsUrl ? `Maps: ${mapsUrl}` : '',
            passUrl ? `QR Pass: ${passUrl}` : '',
        ].filter(Boolean);
        return `https://wa.me/${targetPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
    };

    // Build Calendar Grid (42 cells: 6 weeks x 7 days)
    const calendarDays = useMemo(() => {
        const [year, month] = currentMonth.split('-').map(Number);
        const firstDay = new Date(year, month - 1, 1);
        const startDayOfWeek = firstDay.getDay(); // 0 = Sunday
        const daysInMonth = new Date(year, month, 0).getDate();

        const cells = [];
        const prevMonthDays = new Date(year, month - 1, 0).getDate();
        for (let i = startDayOfWeek - 1; i >= 0; i--) {
            const dayNum = prevMonthDays - i;
            const pMonth = month - 1 === 0 ? 12 : month - 1;
            const pYear = month - 1 === 0 ? year - 1 : year;
            const dateStr = `${pYear}-${String(pMonth).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
            cells.push({ date: dateStr, day: dayNum, isCurrentMonth: false });
        }

        for (let d = 1; d <= daysInMonth; d++) {
            const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            cells.push({ date: dateStr, day: d, isCurrentMonth: true });
        }

        const totalNeeded = cells.length > 35 ? 42 : 35;
        let nextDay = 1;
        while (cells.length < totalNeeded) {
            const nMonth = month + 1 === 13 ? 1 : month + 1;
            const nYear = month + 1 === 13 ? year + 1 : year;
            const dateStr = `${nYear}-${String(nMonth).padStart(2, '0')}-${String(nextDay).padStart(2, '0')}`;
            cells.push({ date: dateStr, day: nextDay, isCurrentMonth: false });
            nextDay++;
        }

        return cells;
    }, [currentMonth]);

    const eventsByDate = useMemo(() => {
        const map = {};
        calendar_events.forEach((evt) => {
            const start = evt.start;
            const end = evt.end;
            calendarDays.forEach((cd) => {
                if (cd.date >= start && cd.date <= end) {
                    if (!map[cd.date]) map[cd.date] = [];
                    map[cd.date].push(evt);
                }
            });
        });
        return map;
    }, [calendar_events, calendarDays]);

    const renderStatusBadge = (status) => {
        switch (status) {
            case 'confirmed':
                return (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-900 text-white">
                        Confirmed
                    </span>
                );
            case 'handed_over':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Active Rental
                    </span>
                );
            case 'held':
                return (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        Held
                    </span>
                );
            case 'pending_payment':
                return (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-800 border border-sky-200">
                        Payment Due
                    </span>
                );
            case 'cancelled':
                return (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                        Cancelled
                    </span>
                );
            case 'returned':
            case 'completed':
                return (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                        Returned
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        {status}
                    </span>
                );
        }
    };

    const monthLabel = useMemo(() => {
        const [y, m] = currentMonth.split('-').map(Number);
        const d = new Date(y, m - 1, 1);
        return d.toLocaleString('default', { month: 'long', year: 'numeric' });
    }, [currentMonth]);

    return (
        <AdminLayout title="Two-Wheeler Bookings & Calendar">
            <PullToRefreshPill pullDistance={pullDistance} refreshing={refreshing} />
            <Head title="Two-Wheeler Bookings - Admin" />

            {/* Header & Quick Action */}
            <Box
                sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: { xs: 'flex-start', md: 'center' },
                    flexDirection: { xs: 'column', md: 'row' },
                    gap: 2,
                    mb: 2.5,
                }}
            >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                    <Typography
                        variant="h5"
                        component="h1"
                        sx={{ fontWeight: 800, color: 'text.primary', letterSpacing: '-0.02em' }}
                    >
                        Bike Bookings
                    </Typography>
                    <Chip
                        label={`${stats.total ?? 0}`}
                        size="small"
                        sx={{ fontWeight: 800, height: 22, fontSize: '0.72rem', fontVariantNumeric: 'tabular-nums' }}
                    />
                </Box>
                <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap', gap: 1 }}>
                    <Button
                        component={Link}
                        href="/staff/scan"
                        variant="outlined"
                        startIcon={<CheckCircleIcon />}
                        sx={{
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 700,
                            borderColor: 'divider',
                            color: 'text.primary',
                        }}
                    >
                        Scan / Lookup Booking QR
                    </Button>
                    <Button
                        onClick={() => setWalkInOpen(true)}
                        variant="contained"
                        color="success"
                        startIcon={<AddIcon />}
                        sx={{
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 700,
                            px: 2,
                        }}
                    >
                        + Walk-In Booking
                    </Button>
                    <Button
                        onClick={() => setCreateDrawerOpen(true)}
                        variant="contained"
                        startIcon={<AddIcon />}
                        sx={{
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 700,
                            px: 2.5,
                            boxShadow: '0 4px 14px rgba(25, 118, 210, 0.3)',
                        }}
                    >
                        New Rental
                    </Button>
                </Stack>
            </Box>

            {/* 1-Tap Operational Time-Window Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 mb-4">
                {[
                    { key: '', label: 'All', count: stats.total ?? 0, tone: 'default' },
                    { key: 'today_pickups', label: "Today's Pickups", count: stats.today_handovers ?? 0, tone: 'blue' },
                    { key: 'due_returns', label: 'Due Returns', count: stats.today_returns ?? 0, tone: 'amber' },
                    { key: 'overdue', label: 'Overdue', count: stats.overdue ?? 0, tone: 'red' },
                ].map((pill) => {
                    const active = (filters.time_window || '') === pill.key;
                    let cls = 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800';
                    if (pill.tone === 'red') {
                        cls = active
                            ? 'border-rose-600 bg-rose-600 text-white shadow-sm'
                            : 'border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300';
                    } else if (active) {
                        cls = 'border-blue-600 bg-blue-600 text-white shadow-sm';
                    }

                    return (
                        <button
                            key={pill.key || 'all'}
                            type="button"
                            onClick={() =>
                                router.get(
                                    '/admin/bookings',
                                    { ...filters, time_window: pill.key || undefined },
                                    { preserveState: true, preserveScroll: true }
                                )
                            }
                            className={`min-h-[38px] px-3.5 py-1.5 rounded-full border text-xs font-extrabold whitespace-nowrap inline-flex items-center gap-1.5 transition cursor-pointer shrink-0 ${cls}`}
                        >
                            <span>{pill.label}</span>
                            {pill.key !== '' && (
                                <span
                                    className={`px-1.5 py-0.5 rounded-full text-[11px] font-black tabular-nums ${
                                        active
                                            ? 'bg-white/20 text-white'
                                            : pill.tone === 'red'
                                                ? 'bg-rose-600 text-white'
                                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                                    }`}
                                >
                                    {pill.count}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            {/* Top Metrics Row */}
            <Grid container spacing={2} sx={{ mb: 3.5 }}>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <Card
                        sx={{
                            bgcolor: 'background.paper',
                            border: '1px solid',
                            borderColor: 'divider',
                            borderRadius: 3,
                            boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
                        }}
                    >
                        <CardContent sx={{ py: 2 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <Box>
                                    <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                        TOTAL BOOKINGS
                                    </Typography>
                                    <Typography variant="h4" fontWeight={800} color="text.primary" sx={{ mt: 0.5 }}>
                                        {stats.total ?? 0}
                                    </Typography>
                                </Box>
                                <PendingActionsIcon sx={{ color: 'primary.main', fontSize: 36, opacity: 0.8 }} />
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>

                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <Card
                        sx={{
                            bgcolor: 'background.paper',
                            border: '1px solid',
                            borderColor: 'divider',
                            borderRadius: 3,
                            boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
                        }}
                    >
                        <CardContent sx={{ py: 2 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <Box>
                                    <Typography variant="caption" color="warning.main" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                        ACTIVE ON-ROAD
                                    </Typography>
                                    <Typography variant="h4" fontWeight={800} color="warning.main" sx={{ mt: 0.5 }}>
                                        {stats.active_rentals ?? 0}
                                    </Typography>
                                </Box>
                                <TwoWheelerIcon sx={{ color: 'warning.main', fontSize: 36, opacity: 0.8 }} />
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>

                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <Card
                        sx={{
                            bgcolor: 'background.paper',
                            border: '1px solid',
                            borderColor: 'divider',
                            borderRadius: 3,
                            boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
                        }}
                    >
                        <CardContent sx={{ py: 2 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <Box>
                                    <Typography variant="caption" color="info.main" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                        TODAY'S PICKUPS
                                    </Typography>
                                    <Typography variant="h4" fontWeight={800} color="info.main" sx={{ mt: 0.5 }}>
                                        {stats.today_handovers ?? 0}
                                    </Typography>
                                </Box>
                                <CheckCircleIcon sx={{ color: 'info.main', fontSize: 36, opacity: 0.8 }} />
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>

                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <Card
                        sx={{
                            bgcolor: 'background.paper',
                            border: '1px solid',
                            borderColor: 'divider',
                            borderRadius: 3,
                            boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
                        }}
                    >
                        <CardContent sx={{ py: 2 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <Box>
                                    <Typography variant="caption" color="success.main" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                        TODAY'S RETURNS
                                    </Typography>
                                    <Typography variant="h4" fontWeight={800} color="success.main" sx={{ mt: 0.5 }}>
                                        {stats.today_returns ?? 0}
                                    </Typography>
                                </Box>
                                <AssignmentReturnIcon sx={{ color: 'success.main', fontSize: 36, opacity: 0.8 }} />
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>

            {/* Filter & View Switcher Bar */}
            <Card
                sx={{
                    mb: 3,
                    p: 2.2,
                    borderRadius: 3,
                    border: '1px solid',
                    borderColor: 'divider',
                    bgcolor: 'background.paper',
                    boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
                }}
            >
                {/* Row 1: 1-Click Status Quick-Pills + Export CSV */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 mb-3 border-b border-slate-200/80 dark:border-white/10">
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full -mx-1 px-1 md:mx-0 md:px-0">
                        {[
                            { value: '', label: 'All', count: stats.total ?? 0 },
                            { value: 'confirmed', label: 'Confirmed', count: stats.confirmed ?? 0 },
                            { value: 'handed_over', label: 'Active On-Road', count: stats.active_rentals ?? 0 },
                            { value: 'held', label: 'Held', count: stats.held ?? 0 },
                            { value: 'pending_payment', label: 'Payment Due', count: stats.pending_payment ?? 0 },
                            { value: 'cancelled', label: 'Cancelled', count: stats.cancelled ?? 0 },
                        ].map((tab) => {
                            const isActive = selectedStatus === tab.value;
                            return (
                                <button
                                    key={tab.value || 'all'}
                                    type="button"
                                    onClick={() => {
                                        setSelectedStatus(tab.value);
                                        handleFilterChange({ status: tab.value });
                                    }}
                                    className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                                        isActive
                                            ? isDark
                                                ? 'bg-sky-400 text-slate-950 border-sky-400'
                                                : 'bg-slate-900 text-white border-slate-900'
                                            : isDark
                                                ? 'bg-slate-900 text-slate-300 border-white/10 hover:border-white/25'
                                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                    }`}
                                >
                                    <span>{tab.label}</span>
                                    <span
                                        className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold tabular-nums ${
                                            isActive
                                                ? isDark
                                                    ? 'bg-slate-950/20 text-slate-950'
                                                    : 'bg-white/20 text-white'
                                                : isDark
                                                    ? 'bg-white/10 text-slate-300'
                                                    : 'bg-slate-200/80 text-slate-700'
                                        }`}
                                    >
                                        {tab.count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <Button
                        size="small"
                        variant="outlined"
                        startIcon={<DownloadIcon fontSize="small" />}
                        onClick={handleExportCsv}
                        sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, shrink: 0 }}
                    >
                        Export CSV
                    </Button>
                </div>

                {/* Row 2: Aligned Filter Grid */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
                    <div className="md:col-span-3">
                        <ToggleButtonGroup
                            value={viewMode}
                            exclusive
                            size="small"
                            fullWidth
                            onChange={(_, val) => val && handleViewModeChange(val)}
                        >
                            <ToggleButton value="list" aria-label="list view">
                                <ViewListIcon fontSize="small" sx={{ mr: 0.6 }} />
                                List
                            </ToggleButton>
                            <ToggleButton value="cards" aria-label="card view">
                                <ViewModuleIcon fontSize="small" sx={{ mr: 0.6 }} />
                                Cards
                            </ToggleButton>
                            <ToggleButton value="calendar" aria-label="calendar view">
                                <CalendarMonthIcon fontSize="small" sx={{ mr: 0.6 }} />
                                Calendar
                            </ToggleButton>
                        </ToggleButtonGroup>
                    </div>

                    <div className="md:col-span-3">
                        <TextField
                            size="small"
                            fullWidth
                            placeholder="Ref, Customer, Phone, Reg No..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleFilterChange()}
                            slotProps={{
                                input: {
                                    startAdornment: <SearchIcon sx={{ color: 'text.secondary', mr: 1, fontSize: 18 }} />,
                                },
                            }}
                        />
                    </div>

                    <div className="md:col-span-2">
                        <TextField
                            select
                            size="small"
                            fullWidth
                            label="Store Hub"
                            value={selectedStore}
                            onChange={(e) => {
                                setSelectedStore(e.target.value);
                                handleFilterChange({ store_id: e.target.value });
                            }}
                        >
                            <MenuItem value="">All Hubs</MenuItem>
                            {stores.map((s) => (
                                <MenuItem key={s.id} value={String(s.id)}>
                                    {s.name}
                                </MenuItem>
                            ))}
                        </TextField>
                    </div>

                    <div className="md:col-span-1">
                        <TextField
                            select
                            size="small"
                            fullWidth
                            label="Channel"
                            value={selectedChannel}
                            onChange={(e) => {
                                setSelectedChannel(e.target.value);
                                handleFilterChange({ channel: e.target.value });
                            }}
                        >
                            <MenuItem value="">All</MenuItem>
                            {channels.map((c) => (
                                <MenuItem key={c.value} value={c.value}>
                                    {c.label}
                                </MenuItem>
                            ))}
                        </TextField>
                    </div>

                    <div className="md:col-span-3 grid grid-cols-2 gap-2 items-end">
                        <div>
                            <label htmlFor="admin-bookings-date-from" className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">
                                From Date
                            </label>
                            <TextField
                                id="admin-bookings-date-from"
                                type="date"
                                size="small"
                                fullWidth
                                value={dateFrom}
                                onChange={(e) => {
                                    setDateFrom(e.target.value);
                                    handleFilterChange({ date_from: e.target.value });
                                }}
                            />
                        </div>
                        <div className="flex items-end gap-1.5">
                            <div className="flex-1 min-w-0">
                                <label htmlFor="admin-bookings-date-to" className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-0.5">
                                    To Date
                                </label>
                                <TextField
                                    id="admin-bookings-date-to"
                                    type="date"
                                    size="small"
                                    fullWidth
                                    value={dateTo}
                                    onChange={(e) => {
                                        setDateTo(e.target.value);
                                        handleFilterChange({ date_to: e.target.value });
                                    }}
                                />
                            </div>
                            {(searchTerm || selectedStore || selectedChannel || selectedStatus || dateFrom || dateTo) && (
                                <Tooltip title="Reset Filters">
                                    <IconButton
                                        size="small"
                                        onClick={handleResetFilters}
                                        aria-label="Reset Filters"
                                        sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, mb: 0.25 }}
                                    >
                                        <FilterListOffIcon fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                            )}
                        </div>
                    </div>
                </div>

                {viewMode === 'calendar' && (
                    <Box sx={{ mt: 2, pt: 1.5, borderTop: '1px solid', borderColor: 'divider', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 1 }}>
                        <Button size="small" variant="outlined" startIcon={<TodayIcon />} onClick={handleTodayMonth}>
                            Today
                        </Button>
                        <IconButton size="small" onClick={handlePrevMonth}>
                            <ChevronLeftIcon />
                        </IconButton>
                        <Typography variant="subtitle1" fontWeight={700} sx={{ minWidth: 140, textAlign: 'center' }}>
                            {monthLabel}
                        </Typography>
                        <IconButton size="small" onClick={handleNextMonth}>
                            <ChevronRightIcon />
                        </IconButton>
                    </Box>
                )}
            </Card>

            {/* ========================================================================= */}
            {/* VIEW MODE: CARDS */}
            {/* ========================================================================= */}
            {viewMode === 'cards' && (
                <>
                    {bookings.data.length === 0 ? (
                        <Paper sx={{ p: 6, textAlign: 'center', borderRadius: 3, border: '1px dashed', borderColor: 'divider' }}>
                            <TwoWheelerIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                            <Typography variant="h6" fontWeight={700}>
                                No bookings found
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                No rentals match the current search filters.
                            </Typography>
                        </Paper>
                    ) : (
                        <Grid container spacing={2.5}>
                            {bookings.data.map((b) => {
                                const waUrl = getWhatsAppUrl(b.user?.phone, b.user?.name, b.booking_reference, b);
                                const balance = Math.max(0, (b.total_amount || 0) - (b.paid_amount || 0));

                                return (
                                    <Grid size={{ xs: 12, sm: 6, md: 4 }} key={b.id}>
                                        <Card
                                            sx={{
                                                borderRadius: 3,
                                                border: '1px solid',
                                                borderColor: 'divider',
                                                bgcolor: 'background.paper',
                                                height: '100%',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
                                            }}
                                        >
                                            <CardContent sx={{ p: 2.5, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                                                {/* Header Bar */}
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
                                                    <Box>
                                                        <div className="flex items-center gap-1.5 flex-wrap">
                                                            <Typography variant="h6" fontWeight={800} color="primary.main">
                                                                #{b.booking_reference}
                                                            </Typography>
                                                            {b.is_group && (
                                                                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                                                    Group ×{b.items_count}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <Chip
                                                            size="small"
                                                            variant="outlined"
                                                            icon={b.channel === 'online' ? <LanguageIcon sx={{ fontSize: 13 }} /> : <StorefrontIcon sx={{ fontSize: 13 }} />}
                                                            label={b.channel === 'online' ? 'Online' : 'Walk-in'}
                                                            sx={{ mt: 0.5, height: 20, fontSize: '0.68rem', fontWeight: 600 }}
                                                        />
                                                    </Box>
                                                    {renderStatusBadge(b.status)}
                                                </Box>

                                                {/* Customer Block */}
                                                <Paper
                                                    variant="outlined"
                                                    sx={{
                                                        p: 1.5,
                                                        borderRadius: 2,
                                                        bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC',
                                                        mb: 2,
                                                    }}
                                                >
                                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                        <Box>
                                                            <Typography variant="subtitle2" fontWeight={800}>
                                                                {b.user?.name || 'Walk-in Guest'}
                                                            </Typography>
                                                            <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'text.secondary', display: 'block' }}>
                                                                {b.user?.phone || 'No phone'}
                                                            </Typography>
                                                        </Box>
                                                        {b.user?.phone && (
                                                            <Stack direction="row" spacing={0.6}>
                                                                <IconButton
                                                                    component="a"
                                                                    href={`tel:${b.user.phone}`}
                                                                    size="small"
                                                                    color="primary"
                                                                    sx={{ p: 0.5 }}
                                                                >
                                                                    <PhoneIcon sx={{ fontSize: 16 }} />
                                                                </IconButton>
                                                                {waUrl && (
                                                                    <IconButton
                                                                        component="a"
                                                                        href={waUrl}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        size="small"
                                                                        sx={{ p: 0.5, color: '#25D366' }}
                                                                    >
                                                                        <WhatsAppIcon sx={{ fontSize: 16 }} />
                                                                    </IconButton>
                                                                )}
                                                            </Stack>
                                                        )}
                                                    </Box>
                                                </Paper>

                                                {/* Bike & Plate */}
                                                <Box sx={{ mb: 1.5 }}>
                                                    <Typography variant="body2" fontWeight={700}>
                                                        {b.bike?.model || 'Two-Wheeler'}
                                                    </Typography>
                                                    {b.bike?.registration_number && (
                                                        <Chip
                                                            label={b.bike.registration_number}
                                                            size="small"
                                                            sx={{
                                                                mt: 0.5,
                                                                fontFamily: 'monospace',
                                                                fontWeight: 800,
                                                                fontSize: '0.72rem',
                                                                bgcolor: isDark ? 'rgba(251,191,36,0.15)' : '#FEF3C7',
                                                                color: isDark ? '#FCD34D' : '#92400E',
                                                            }}
                                                        />
                                                    )}
                                                </Box>

                                                {/* Dates & Route */}
                                                <Box sx={{ mb: 2 }}>
                                                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                                                        📅 {b.start_date} to {b.end_date}
                                                    </Typography>
                                                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.3 }}>
                                                        📍 {b.pickup_store?.name}
                                                        {b.return_store?.id !== b.pickup_store?.id && ` ➔ ${b.return_store?.name}`}
                                                    </Typography>
                                                    {(b.pickup_point?.name || b.pickup_location_details) && (
                                                        <Typography variant="caption" color="primary.main" sx={{ display: 'block', mt: 0.2, fontWeight: 700 }}>
                                                            Handover: {b.pickup_point?.name || 'Custom'}{b.pickup_location_details ? ` — ${b.pickup_location_details}` : ''}
                                                            {(b.custom_pickup_maps_url || b.pickup_point?.google_maps_url) && (
                                                                <>
                                                                    {' '}
                                                                    <a href={b.custom_pickup_maps_url || b.pickup_point.google_maps_url} target="_blank" rel="noreferrer" style={{ textDecoration: 'underline' }}>
                                                                        Open GPS Pin ↗
                                                                    </a>
                                                                </>
                                                            )}
                                                        </Typography>
                                                    )}
                                                </Box>

                                                {/* Financial Breakdown */}
                                                <Box sx={{ mt: 'auto', pt: 1.5, borderTop: '1px solid', borderColor: 'divider' }}>
                                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                                                        <Box>
                                                            <Typography variant="caption" color="text.secondary">Total</Typography>
                                                            <Typography variant="subtitle1" fontWeight={800}>
                                                                ₹{b.total_amount?.toLocaleString('en-IN')}
                                                            </Typography>
                                                        </Box>
                                                        <Box sx={{ textAlign: 'right' }}>
                                                            <Typography variant="caption" color="text.secondary">
                                                                {balance > 0 ? 'Due on Handover' : 'Payment Status'}
                                                            </Typography>
                                                            <Typography
                                                                variant="subtitle2"
                                                                fontWeight={800}
                                                                color={balance > 0 ? 'warning.main' : 'success.main'}
                                                            >
                                                                {balance > 0 ? `₹${balance.toLocaleString('en-IN')}` : 'Paid'}
                                                            </Typography>
                                                        </Box>
                                                    </Box>

                                                    {/* Operational Actions */}
                                                    <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                                                        {b.status === 'confirmed' && (
                                                            <Button
                                                                variant="contained"
                                                                size="small"
                                                                color="primary"
                                                                fullWidth
                                                                startIcon={<TwoWheelerIcon sx={{ fontSize: 15 }} />}
                                                                onClick={() => setHandoverBooking(b)}
                                                                sx={{ textTransform: 'none', fontWeight: 700 }}
                                                            >
                                                                Handover
                                                            </Button>
                                                        )}
                                                        {b.status === 'handed_over' && (
                                                            <Button
                                                                variant="contained"
                                                                size="small"
                                                                color="warning"
                                                                fullWidth
                                                                startIcon={<AssignmentReturnIcon sx={{ fontSize: 15 }} />}
                                                                onClick={() => setReturnBooking(b)}
                                                                sx={{ textTransform: 'none', fontWeight: 700 }}
                                                            >
                                                                Return
                                                            </Button>
                                                        )}
                                                        {(b.status === 'returned' || b.status === 'completed') && (
                                                            <SendReviewLinkButton
                                                                fullWidth
                                                                branchName={b.pickup_store?.name || 'Honnavar Hub'}
                                                                reviewUrl={b.pickup_store?.google_review_url || ''}
                                                                customerPhone={b.user?.phone || ''}
                                                            />
                                                        )}
                                                        <Button
                                                            component={Link}
                                                            href={`/admin/bookings/${b.id}/edit`}
                                                            size="small"
                                                            variant="outlined"
                                                            sx={{ textTransform: 'none', minWidth: 40 }}
                                                        >
                                                            <EditIcon fontSize="small" />
                                                        </Button>
                                                        {b.paid_amount > 0 && (
                                                            <Button
                                                                component={Link}
                                                                href={`/admin/bookings/${b.id}/refund`}
                                                                size="small"
                                                                variant="outlined"
                                                                color="secondary"
                                                                sx={{ textTransform: 'none', minWidth: 40 }}
                                                            >
                                                                <CurrencyRupeeIcon fontSize="small" />
                                                            </Button>
                                                        )}
                                                    </Stack>
                                                </Box>
                                            </CardContent>
                                        </Card>
                                    </Grid>
                                );
                            })}
                        </Grid>
                    )}

                    {/* Pagination */}
                    {bookings.last_page > 1 && (
                        <Box sx={{ mt: 3, display: 'flex', justifyContent: 'center' }}>
                            <Pagination
                                count={bookings.last_page}
                                page={bookings.current_page}
                                onChange={(_, page) => {
                                    router.get('/admin/bookings', { ...filters, page, view_mode: 'cards' }, { preserveState: true });
                                }}
                                color="primary"
                            />
                        </Box>
                    )}
                </>
            )}

            {/* ========================================================================= */}
            {/* VIEW MODE: CALENDAR / TIMELINE DISPATCH */}
            {/* ========================================================================= */}
            {viewMode === 'calendar' && dispatch_data && (
                <Box sx={{ mb: 3 }}>
                    <DispatchIndex {...dispatch_data} embedded />
                </Box>
            )}
            {viewMode === 'calendar' && !dispatch_data && (
                <Card sx={{ borderRadius: 3, overflow: 'hidden', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}>
                    {/* Days of Week Header */}
                    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', bgcolor: isDark ? 'rgba(255,255,255,0.04)' : 'background.default', borderBottom: '1px solid', borderColor: 'divider', textAlign: 'center', py: 1 }}>
                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                            <Typography key={d} variant="subtitle2" fontWeight={700} color="text.secondary">
                                {d}
                            </Typography>
                        ))}
                    </Box>

                    {/* Calendar Grid Cells */}
                    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '1px', bgcolor: 'divider' }}>
                        {calendarDays.map((cd) => {
                            const isToday = cd.date === new Date().toISOString().slice(0, 10);
                            const dayEvents = eventsByDate[cd.date] || [];

                            return (
                                <Box
                                    key={cd.date}
                                    sx={{
                                        minHeight: 115,
                                        bgcolor: cd.isCurrentMonth ? 'background.paper' : 'background.default',
                                        p: 1,
                                        display: 'flex',
                                        flexDirection: 'column',
                                        transition: 'background-color 0.15s',
                                        '&:hover': { bgcolor: cd.isCurrentMonth ? (isDark ? 'rgba(255,255,255,0.05)' : '#F1F5F9') : (isDark ? 'rgba(255,255,255,0.02)' : '#F8FAFC') },
                                    }}
                                >
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                                        <Typography
                                            variant="caption"
                                            fontWeight={isToday ? 800 : cd.isCurrentMonth ? 600 : 400}
                                            sx={{
                                                color: isToday ? '#FFFFFF' : cd.isCurrentMonth ? 'text.primary' : 'text.disabled',
                                                bgcolor: isToday ? 'primary.main' : 'transparent',
                                                width: 24,
                                                height: 24,
                                                borderRadius: '50%',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                            }}
                                        >
                                            {cd.day}
                                        </Typography>
                                        {dayEvents.length > 0 && (
                                            <Typography variant="caption" sx={{ fontSize: 10, color: 'text.secondary', fontWeight: 600 }}>
                                                {dayEvents.length} book{dayEvents.length > 1 ? 's' : ''}
                                            </Typography>
                                        )}
                                    </Box>

                                    {/* Event Chips List */}
                                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, overflowY: 'auto', maxHeight: 85 }}>
                                        {dayEvents.slice(0, 3).map((evt) => (
                                            <Box
                                                key={`${cd.date}-${evt.id}`}
                                                onClick={() => setSelectedEvent(evt)}
                                                sx={{
                                                    bgcolor: evt.color,
                                                    color: 'common.white',
                                                    fontSize: 11,
                                                    px: 0.8,
                                                    py: 0.3,
                                                    borderRadius: 1,
                                                    cursor: 'pointer',
                                                    whiteSpace: 'nowrap',
                                                    overflow: 'hidden',
                                                    textOverflow: 'ellipsis',
                                                    '&:hover': { opacity: 0.85 },
                                                }}
                                            >
                                                {evt.booking_reference} - {evt.customer_name}
                                            </Box>
                                        ))}
                                        {dayEvents.length > 3 && (
                                            <Typography
                                                variant="caption"
                                                sx={{ fontSize: 10, color: 'primary.main', fontWeight: 600, textAlign: 'center', cursor: 'pointer' }}
                                                onClick={() => setSelectedEvent(dayEvents[0])}
                                            >
                                                +{dayEvents.length - 3} more
                                            </Typography>
                                        )}
                                    </Box>
                                </Box>
                            );
                        })}
                    </Box>
                </Card>
            )}

            {/* ========================================================================= */}
            {/* VIEW MODE: LIST */}
            {/* ========================================================================= */}
            {viewMode === 'list' && (
                <>
                    {/* Mobile App Cards (< md) */}
                    <Box sx={{ display: { xs: 'block', md: 'none' } }}>
                        {(bookings?.data || []).length === 0 ? (
                            <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
                                <Typography color="text.secondary" variant="body2">
                                    No bookings match the selected criteria.
                                </Typography>
                            </Paper>
                        ) : (
                            <Stack spacing={1.5}>
                                {(bookings?.data || []).map((b) => {
                                    const waUrl = getWhatsAppUrl(b.user?.phone, b.user?.name, b.booking_reference, b);
                                    const totalAmt = Number(b.total_amount || 0);
                                    const paidAmt = Number(b.paid_amount || 0);
                                    const balance = Math.max(0, totalAmt - paidAmt);

                                    return (
                                        <Card
                                            key={b.id}
                                            sx={{
                                                borderRadius: 3,
                                                border: '1px solid',
                                                borderColor: 'divider',
                                                bgcolor: 'background.paper',
                                                boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
                                            }}
                                        >
                                            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                                                {/* Top row: Ref, Group, Channel, Status */}
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, mb: 1.25 }}>
                                                    <Box sx={{ minWidth: 0 }}>
                                                        <div className="flex items-center gap-1.5 flex-wrap">
                                                            <Typography variant="subtitle1" fontWeight={800} color="primary.main" sx={{ lineHeight: 1.2 }}>
                                                                #{b.booking_reference}
                                                            </Typography>
                                                            {b.is_group && (
                                                                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30">
                                                                    Group ×{b.items_count}
                                                                </span>
                                                            )}
                                                            <Chip
                                                                size="small"
                                                                variant="outlined"
                                                                icon={b.channel === 'online' ? <LanguageIcon sx={{ fontSize: 12 }} /> : <StorefrontIcon sx={{ fontSize: 12 }} />}
                                                                label={b.channel === 'online' ? 'Online' : 'Walk-in'}
                                                                sx={{ height: 20, fontSize: '0.68rem', fontWeight: 600 }}
                                                            />
                                                        </div>
                                                    </Box>
                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}>
                                                        {renderStatusBadge(b.status)}
                                                        <IconButton
                                                            size="small"
                                                            aria-label={`More actions for ${b.booking_reference}`}
                                                            onClick={(e) => setActionMenuState({ anchorEl: e.currentTarget, booking: b })}
                                                            sx={{ minWidth: 38, minHeight: 38, mr: -0.75 }}
                                                        >
                                                            <MoreVertIcon fontSize="small" />
                                                        </IconButton>
                                                    </Box>
                                                </Box>

                                                {/* Customer + 1-tap Call/WhatsApp */}
                                                <Box
                                                    sx={{
                                                        p: 1.25,
                                                        mb: 1.25,
                                                        borderRadius: 2,
                                                        bgcolor: isDark ? 'rgba(255,255,255,0.03)' : '#F8FAFC',
                                                        border: '1px solid',
                                                        borderColor: 'divider',
                                                        display: 'flex',
                                                        justifyContent: 'space-between',
                                                        alignItems: 'center',
                                                        gap: 1,
                                                    }}
                                                >
                                                    <Box sx={{ minWidth: 0 }}>
                                                        <Typography variant="body2" fontWeight={800} noWrap>
                                                            {b.user?.name || 'Walk-in Guest'}
                                                        </Typography>
                                                        <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'text.secondary', display: 'block' }}>
                                                            {b.user?.phone || 'No phone'}
                                                        </Typography>
                                                    </Box>
                                                    {b.user?.phone && (
                                                        <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
                                                            <IconButton
                                                                component="a"
                                                                href={`tel:${b.user.phone}`}
                                                                aria-label={`Call ${b.user?.name || 'customer'}`}
                                                                size="small"
                                                                color="primary"
                                                                sx={{ minWidth: 38, minHeight: 38, border: '1px solid', borderColor: 'divider' }}
                                                            >
                                                                <PhoneIcon sx={{ fontSize: 17 }} />
                                                            </IconButton>
                                                            {waUrl && (
                                                                <IconButton
                                                                    component="a"
                                                                    href={waUrl}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    aria-label={`WhatsApp ${b.user?.name || 'customer'}`}
                                                                    size="small"
                                                                    sx={{ minWidth: 38, minHeight: 38, color: '#25D366', border: '1px solid', borderColor: 'divider' }}
                                                                >
                                                                    <WhatsAppIcon sx={{ fontSize: 17 }} />
                                                                </IconButton>
                                                            )}
                                                        </Stack>
                                                    )}
                                                </Box>

                                                {/* Bike, Dates & Hub */}
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, mb: 1.25 }}>
                                                    <Box sx={{ minWidth: 0 }}>
                                                        <Typography variant="body2" fontWeight={700} noWrap>
                                                            {b.bike?.model || 'Two-Wheeler'}
                                                        </Typography>
                                                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                                                            {b.bike?.registration_number ? `${b.bike.registration_number} · ` : ''}
                                                            {b.pickup_store?.name || b.store?.city || b.store?.name || 'Hub'}
                                                        </Typography>
                                                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
                                                            {b.start_date || '—'} → {b.end_date || '—'}
                                                        </Typography>
                                                    </Box>
                                                    <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                                                        <Typography variant="subtitle2" fontWeight={800} className="tabular-nums">
                                                            ₹{totalAmt.toLocaleString('en-IN')}
                                                        </Typography>
                                                        <Typography
                                                            variant="caption"
                                                            fontWeight={700}
                                                            color={balance > 0 ? 'warning.main' : 'success.main'}
                                                            className="tabular-nums"
                                                        >
                                                            {balance > 0 ? `Due ₹${balance.toLocaleString('en-IN')}` : 'Paid'}
                                                        </Typography>
                                                    </Box>
                                                </Box>

                                                {/* Clean 2-Button Footer */}
                                                <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-200 dark:border-white/10">
                                                    {waUrl ? (
                                                        <Button
                                                            component="a"
                                                            href={waUrl}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            variant="outlined"
                                                            size="small"
                                                            startIcon={<WhatsAppIcon sx={{ fontSize: 15, color: '#25D366' }} />}
                                                            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', borderRadius: 2, height: 40, whiteSpace: 'nowrap' }}
                                                        >
                                                            WhatsApp
                                                        </Button>
                                                    ) : b.user?.phone ? (
                                                        <Button
                                                            component="a"
                                                            href={`tel:${b.user.phone}`}
                                                            variant="outlined"
                                                            size="small"
                                                            startIcon={<PhoneIcon sx={{ fontSize: 15 }} />}
                                                            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', borderRadius: 2, height: 40, whiteSpace: 'nowrap' }}
                                                        >
                                                            Call Guest
                                                        </Button>
                                                    ) : (
                                                        <Button
                                                            component={Link}
                                                            href={`/admin/bookings/${b.id}/edit`}
                                                            variant="outlined"
                                                            size="small"
                                                            startIcon={<EditIcon sx={{ fontSize: 15 }} />}
                                                            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', borderRadius: 2, height: 40, whiteSpace: 'nowrap' }}
                                                        >
                                                            Edit
                                                        </Button>
                                                    )}

                                                    {b.status === 'confirmed' ? (
                                                        <Button
                                                            variant="contained"
                                                            size="small"
                                                            color="primary"
                                                            startIcon={<TwoWheelerIcon sx={{ fontSize: 15 }} />}
                                                            onClick={() => setHandoverBooking(b)}
                                                            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', borderRadius: 2, height: 40, whiteSpace: 'nowrap' }}
                                                        >
                                                            Handover
                                                        </Button>
                                                    ) : b.status === 'handed_over' ? (
                                                        <Button
                                                            variant="contained"
                                                            size="small"
                                                            color="warning"
                                                            startIcon={<AssignmentReturnIcon sx={{ fontSize: 15 }} />}
                                                            onClick={() => setReturnBooking(b)}
                                                            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', borderRadius: 2, height: 40, whiteSpace: 'nowrap' }}
                                                        >
                                                            Return
                                                        </Button>
                                                    ) : (b.status === 'held' || b.status === 'pending_payment') ? (
                                                        <Button
                                                            variant="contained"
                                                            size="small"
                                                            color="success"
                                                            startIcon={<CheckCircleIcon sx={{ fontSize: 15 }} />}
                                                            onClick={() => handleQuickStatusUpdate(b, 'confirmed')}
                                                            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', borderRadius: 2, height: 40, whiteSpace: 'nowrap' }}
                                                        >
                                                            Confirm
                                                        </Button>
                                                    ) : (
                                                        <Button
                                                            component={Link}
                                                            href={`/admin/bookings/${b.id}/edit`}
                                                            variant="outlined"
                                                            size="small"
                                                            startIcon={<EditIcon sx={{ fontSize: 15 }} />}
                                                            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', borderRadius: 2, height: 40, whiteSpace: 'nowrap' }}
                                                        >
                                                            Manage
                                                        </Button>
                                                    )}
                                                </div>
                                            </CardContent>
                                        </Card>
                                    );
                                })}
                            </Stack>
                        )}

                        {(bookings?.last_page || 1) > 1 && (
                            <Box sx={{ py: 2, display: 'flex', justifyContent: 'center' }}>
                                <Pagination
                                    count={bookings.last_page}
                                    page={bookings.current_page || 1}
                                    onChange={(_, page) => {
                                        router.get('/admin/bookings', { ...filters, page, view_mode: 'list' }, { preserveState: true });
                                    }}
                                    color="primary"
                                    size="small"
                                />
                            </Box>
                        )}
                    </Box>

                    {/* Desktop Table (>= md) */}
                    <Card sx={{ display: { xs: 'none', md: 'block' }, borderRadius: 3, overflow: 'hidden', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}>
                    <TableContainer component={Paper} elevation={0} sx={{ overflowX: 'auto' }}>
                        <Table sx={{ minWidth: 920 }}>
                            <TableHead sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'background.default' }}>
                                <TableRow>
                                    <TableCell sx={{ fontWeight: 800, fontSize: '0.78rem', textTransform: 'uppercase' }}>Booking Ref & Channel</TableCell>
                                    <TableCell sx={{ fontWeight: 800, fontSize: '0.78rem', textTransform: 'uppercase' }}>Customer Details</TableCell>
                                    <TableCell sx={{ fontWeight: 800, fontSize: '0.78rem', textTransform: 'uppercase' }}>Bike Model</TableCell>
                                    <TableCell sx={{ fontWeight: 800, fontSize: '0.78rem', textTransform: 'uppercase' }}>Rental Dates</TableCell>
                                    <TableCell sx={{ fontWeight: 800, fontSize: '0.78rem', textTransform: 'uppercase' }}>Store Hub</TableCell>
                                    <TableCell sx={{ fontWeight: 800, fontSize: '0.78rem', textTransform: 'uppercase' }}>Status</TableCell>
                                    <TableCell sx={{ fontWeight: 800, fontSize: '0.78rem', textTransform: 'uppercase' }} align="right">Financials</TableCell>
                                    <TableCell sx={{ fontWeight: 800, fontSize: '0.78rem', textTransform: 'uppercase' }} align="center">Actions</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {bookings.data.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                                            <Typography color="text.secondary" variant="body1">
                                                No bookings match the selected criteria.
                                            </Typography>
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    bookings.data.map((b) => {
                                        const waUrl = getWhatsAppUrl(b.user?.phone, b.user?.name, b.booking_reference, b);
                                        const balance = Math.max(0, (b.total_amount || 0) - (b.paid_amount || 0));

                                        return (
                                            <TableRow key={b.id} hover>
                                                <TableCell>
                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                        <Typography variant="body2" fontWeight={800} color="primary.main">
                                                            #{b.booking_reference}
                                                        </Typography>
                                                        {b.is_group && (
                                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                                                Group ×{b.items_count}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <Chip
                                                        size="small"
                                                        variant="outlined"
                                                        icon={b.channel === 'online' ? <LanguageIcon sx={{ fontSize: 14 }} /> : <StorefrontIcon sx={{ fontSize: 14 }} />}
                                                        label={b.channel === 'online' ? 'Online' : 'Walk-in'}
                                                        sx={{ mt: 0.5, height: 20, fontSize: 11, fontWeight: 600 }}
                                                    />
                                                </TableCell>
                                                <TableCell>
                                                    <Typography variant="body2" fontWeight={700}>
                                                        {b.user?.name}
                                                    </Typography>
                                                    <Stack direction="row" spacing={0.8} alignItems="center" sx={{ mt: 0.3 }}>
                                                        <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
                                                            {b.user?.phone}
                                                        </Typography>
                                                        {b.user?.phone && (
                                                            <>
                                                                <IconButton
                                                                    component="a"
                                                                    href={`tel:${b.user.phone}`}
                                                                    size="small"
                                                                    color="primary"
                                                                    sx={{ p: 0.2 }}
                                                                >
                                                                    <PhoneIcon sx={{ fontSize: 13 }} />
                                                                </IconButton>
                                                                {waUrl && (
                                                                    <IconButton
                                                                        component="a"
                                                                        href={waUrl}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        size="small"
                                                                        sx={{ p: 0.2, color: '#25D366' }}
                                                                    >
                                                                        <WhatsAppIcon sx={{ fontSize: 13 }} />
                                                                    </IconButton>
                                                                )}
                                                            </>
                                                        )}
                                                    </Stack>
                                                </TableCell>
                                                <TableCell>
                                                    <Typography variant="body2" fontWeight={700}>
                                                        {b.bike?.model}
                                                    </Typography>
                                                    {b.bike?.registration_number && (
                                                        <Chip
                                                            label={b.bike.registration_number}
                                                            size="small"
                                                            sx={{
                                                                mt: 0.3,
                                                                height: 20,
                                                                fontFamily: 'monospace',
                                                                fontWeight: 800,
                                                                fontSize: '0.68rem',
                                                                bgcolor: isDark ? 'rgba(251,191,36,0.15)' : '#FEF3C7',
                                                                color: isDark ? '#FCD34D' : '#92400E',
                                                            }}
                                                        />
                                                    )}
                                                </TableCell>
                                                <TableCell>
                                                    <Typography variant="body2" fontWeight={600}>
                                                        {b.start_date}
                                                    </Typography>
                                                    <Typography variant="caption" color="text.secondary" display="block">
                                                        to {b.end_date}
                                                    </Typography>
                                                </TableCell>
                                                <TableCell>
                                                    <Typography variant="body2" fontWeight={600}>
                                                        {b.pickup_store?.name}
                                                    </Typography>
                                                    {(b.pickup_point?.name || b.pickup_location_details) && (
                                                        <Typography variant="caption" color="primary.main" display="block" fontWeight={700}>
                                                            {b.pickup_point?.name || 'Custom'}{b.pickup_location_details ? `: ${b.pickup_location_details}` : ''}
                                                        </Typography>
                                                    )}
                                                    {b.return_store?.id !== b.pickup_store?.id && (
                                                        <Typography variant="caption" color="warning.main" display="block" fontWeight={600}>
                                                            Return: {b.return_store?.name}
                                                        </Typography>
                                                    )}
                                                </TableCell>
                                                <TableCell>
                                                    {renderStatusBadge(b.status)}
                                                </TableCell>
                                                <TableCell align="right">
                                                    <div className="tabular-nums text-right">
                                                        <Typography variant="body2" fontWeight={800} className="tabular-nums">
                                                            ₹{Number(b.total_amount || 0).toLocaleString('en-IN')}
                                                        </Typography>
                                                        {balance > 0 ? (
                                                            <Typography variant="caption" display="block" fontWeight={700} className="tabular-nums text-amber-700 dark:text-amber-400">
                                                                Due: ₹{balance.toLocaleString('en-IN')}
                                                            </Typography>
                                                        ) : (
                                                            <Typography variant="caption" display="block" fontWeight={700} className="text-emerald-700 dark:text-emerald-400">
                                                                Fully Paid
                                                            </Typography>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell align="center">
                                                    <Stack direction="row" spacing={0.8} justifyContent="center" alignItems="center">
                                                        {b.status === 'confirmed' && (
                                                            <Tooltip title="Start Bike Handover Inspection (Original DL Check)">
                                                                <Button
                                                                    variant="contained"
                                                                    size="small"
                                                                    color="primary"
                                                                    startIcon={<TwoWheelerIcon sx={{ fontSize: 15 }} />}
                                                                    onClick={() => setHandoverBooking(b)}
                                                                    sx={{ textTransform: 'none', py: 0.4, px: 1.2, fontSize: '0.75rem', fontWeight: 700, borderRadius: 2 }}
                                                                >
                                                                    Handover
                                                                </Button>
                                                            </Tooltip>
                                                        )}
                                                        {b.status === 'handed_over' && (
                                                            <Tooltip title="Start Return & Deposit Settlement">
                                                                <Button
                                                                    variant="contained"
                                                                    size="small"
                                                                    color="warning"
                                                                    startIcon={<AssignmentReturnIcon sx={{ fontSize: 15 }} />}
                                                                    onClick={() => setReturnBooking(b)}
                                                                    sx={{ textTransform: 'none', py: 0.4, px: 1.2, fontSize: '0.75rem', fontWeight: 700, borderRadius: 2 }}
                                                                >
                                                                    Return
                                                                </Button>
                                                            </Tooltip>
                                                        )}
                                                        {(b.status === 'returned' || b.status === 'completed') && (
                                                            <SendReviewLinkButton
                                                                branchName={b.pickup_store?.name || 'Honnavar Hub'}
                                                                reviewUrl={b.pickup_store?.google_review_url || ''}
                                                                customerPhone={b.user?.phone || ''}
                                                            />
                                                        )}
                                                        {(b.status === 'held' || b.status === 'pending_payment') && (
                                                            <Tooltip title="Confirm Booking">
                                                                <Button
                                                                    variant="outlined"
                                                                    size="small"
                                                                    color="success"
                                                                    startIcon={<CheckCircleIcon sx={{ fontSize: 15 }} />}
                                                                    onClick={() => handleQuickStatusUpdate(b, 'confirmed')}
                                                                    sx={{ textTransform: 'none', py: 0.4, px: 1.2, fontSize: '0.75rem', fontWeight: 700, borderRadius: 2 }}
                                                                >
                                                                    Confirm
                                                                </Button>
                                                            </Tooltip>
                                                        )}
                                                        <Tooltip title="More Actions (QR Pass, WhatsApp, Edit, Cancel)">
                                                            <IconButton
                                                                size="small"
                                                                aria-label={`More actions for ${b.booking_reference}`}
                                                                onClick={(e) => setActionMenuState({ anchorEl: e.currentTarget, booking: b })}
                                                            >
                                                                <MoreVertIcon fontSize="small" />
                                                            </IconButton>
                                                        </Tooltip>
                                                    </Stack>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>

                    {/* Pagination */}
                    {bookings.last_page > 1 && (
                        <Box sx={{ p: 2, display: 'flex', justifyContent: 'center' }}>
                            <Pagination
                                count={bookings.last_page}
                                page={bookings.current_page}
                                onChange={(_, page) => {
                                    router.get('/admin/bookings', { ...filters, page, view_mode: 'list' }, { preserveState: true });
                                }}
                                color="primary"
                            />
                        </Box>
                    )}
                </Card>
                </>
            )}

            {/* Quick Event Popover / Dialog for Calendar */}
            {selectedEvent && (
                <Dialog
                    open={Boolean(selectedEvent)}
                    onClose={() => setSelectedEvent(null)}
                    maxWidth="xs"
                    fullWidth
                    PaperProps={{ sx: { overflowX: 'hidden', borderRadius: 3 } }}
                >
                    <DialogTitle sx={{ pb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Box>
                            <Typography variant="h6" fontWeight={800}>
                                #{selectedEvent.booking_reference}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                {selectedEvent.start} to {selectedEvent.end}
                            </Typography>
                        </Box>
                        <Chip size="small" {...getStatusChipProps(selectedEvent.status)} sx={{ fontWeight: 700 }} />
                    </DialogTitle>
                    <Divider />
                    <DialogContent sx={{ pt: 2, overflowX: 'hidden' }}>
                        <Stack spacing={1.5}>
                            <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                                <PersonIcon sx={{ color: 'text.secondary' }} />
                                <Box sx={{ flexGrow: 1 }}>
                                    <Typography variant="body2" fontWeight={700}>
                                        {selectedEvent.customer_name}
                                    </Typography>
                                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.3 }}>
                                        <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
                                            {selectedEvent.customer_phone || 'No phone'}
                                        </Typography>
                                        {selectedEvent.customer_phone && (
                                            <IconButton
                                                component="a"
                                                href={`tel:${selectedEvent.customer_phone}`}
                                                size="small"
                                                color="primary"
                                                sx={{ p: 0.2 }}
                                            >
                                                <PhoneIcon sx={{ fontSize: 13 }} />
                                            </IconButton>
                                        )}
                                    </Stack>
                                </Box>
                            </Box>

                            <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                                <TwoWheelerIcon sx={{ color: 'text.secondary' }} />
                                <Box>
                                    <Typography variant="body2" fontWeight={700}>
                                        {selectedEvent.bike_model}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        Plate: {selectedEvent.registration_number || 'N/A'}
                                    </Typography>
                                </Box>
                            </Box>

                            <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                                <LocationOnIcon sx={{ color: 'text.secondary' }} />
                                <Box>
                                    <Typography variant="body2" fontWeight={600}>
                                        Pickup: {selectedEvent.pickup_store}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        Return: {selectedEvent.return_store}
                                    </Typography>
                                </Box>
                            </Box>

                            <Box sx={{ pt: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <Typography variant="subtitle2" color="text.secondary">
                                    Total Rental Cost:
                                </Typography>
                                <Typography variant="subtitle1" fontWeight={800} color="primary.main">
                                    ₹{selectedEvent.total_amount?.toLocaleString('en-IN')}
                                </Typography>
                            </Box>
                            {Number(selectedEvent.total_amount || 0) > 0 && (() => {
                                const gstSplit = calculateInclusiveGst(
                                    selectedEvent.total_amount,
                                    selectedEvent.gst_rate ?? 18,
                                    selectedEvent.sac_code || '997311'
                                );
                                const half = (gstSplit.gstRate / 2).toFixed(gstSplit.gstRate % 2 === 0 ? 0 : 1);
                                return (
                                    <Box sx={{ p: 1.25, borderRadius: 2, bgcolor: 'action.hover', fontSize: '0.75rem' }}>
                                        <Typography variant="caption" fontWeight={800} display="block" sx={{ mb: 0.4 }}>
                                            SAC {gstSplit.sacCode} • Incl. {gstSplit.gstRate}% GST
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary" display="block">
                                            Taxable: ₹{gstSplit.taxableAmount.toFixed(2)} • CGST ({half}%): ₹{gstSplit.cgstAmount.toFixed(2)} • SGST ({half}%): ₹{gstSplit.sgstAmount.toFixed(2)}
                                        </Typography>
                                    </Box>
                                );
                            })()}
                            {selectedEvent.agreement_signature_url && (
                                <Box sx={{ p: 1.5, borderRadius: 2, border: '1px solid', borderColor: 'divider', bgcolor: '#FFFFFF' }}>
                                    <Typography variant="caption" sx={{ display: 'block', fontWeight: 700, color: '#475569', mb: 0.5 }}>
                                        Customer Handover Signature
                                    </Typography>
                                    <img
                                        src={selectedEvent.agreement_signature_url}
                                        alt="Customer Signature"
                                        style={{ maxHeight: 56, maxWidth: '100%', objectFit: 'contain' }}
                                    />
                                </Box>
                            )}
                        </Stack>
                    </DialogContent>
                    <DialogActions sx={{ p: 2, pt: 1, gap: 1 }}>
                        {selectedEvent.status === 'confirmed' && (
                            <Button
                                variant="contained"
                                size="small"
                                color="primary"
                                startIcon={<TwoWheelerIcon />}
                                onClick={() => {
                                    const found = bookings.data.find((b) => b.id === selectedEvent.id);
                                    const fullBooking = found || {
                                        id: selectedEvent.id,
                                        booking_reference: selectedEvent.booking_reference,
                                        user: { name: selectedEvent.customer_name, phone: selectedEvent.customer_phone },
                                        bike: { model: selectedEvent.bike_model, registration_number: selectedEvent.registration_number, odometer_reading: 0 },
                                        pickup_store: { name: selectedEvent.pickup_store },
                                        return_store: { name: selectedEvent.return_store },
                                        start_date: selectedEvent.start,
                                        end_date: selectedEvent.end,
                                        total_amount: selectedEvent.total_amount,
                                        deposit_amount: 0,
                                    };
                                    setSelectedEvent(null);
                                    setHandoverBooking(fullBooking);
                                }}
                            >
                                Handover Bike
                            </Button>
                        )}
                        {selectedEvent.status === 'handed_over' && (
                            <Button
                                variant="contained"
                                size="small"
                                color="warning"
                                startIcon={<AssignmentReturnIcon />}
                                onClick={() => {
                                    const found = bookings.data.find((b) => b.id === selectedEvent.id);
                                    const fullBooking = found || {
                                        id: selectedEvent.id,
                                        booking_reference: selectedEvent.booking_reference,
                                        user: { name: selectedEvent.customer_name, phone: selectedEvent.customer_phone },
                                        bike: { model: selectedEvent.bike_model, registration_number: selectedEvent.registration_number, odometer_reading: 0 },
                                        pickup_store: { name: selectedEvent.pickup_store },
                                        return_store: { name: selectedEvent.return_store },
                                        start_date: selectedEvent.start,
                                        end_date: selectedEvent.end,
                                        total_amount: selectedEvent.total_amount,
                                        deposit_amount: 0,
                                    };
                                    setSelectedEvent(null);
                                    setReturnBooking(fullBooking);
                                }}
                            >
                                Process Return
                            </Button>
                        )}
                        {(selectedEvent.status === 'returned' || selectedEvent.status === 'completed') && (
                            <SendReviewLinkButton
                                branchName={selectedEvent.pickup_store || 'Honnavar Hub'}
                                reviewUrl={selectedEvent.pickup_store_review_url || ''}
                                customerPhone={selectedEvent.customer_phone || ''}
                            />
                        )}
                        <Button
                            component="a"
                            href={`/bookings/${selectedEvent.booking_reference}/receipt`}
                            target="_blank"
                            rel="noreferrer"
                            variant="outlined"
                            size="small"
                            startIcon={<ReceiptLongIcon />}
                        >
                            Receipt / Bill
                        </Button>
                        <Button
                            component={Link}
                            href={`/admin/bookings/${selectedEvent.id}/edit`}
                            variant="outlined"
                            size="small"
                            startIcon={<EditIcon />}
                        >
                            Edit
                        </Button>
                        <Button
                            component={Link}
                            href={`/admin/bookings/${selectedEvent.id}/refund`}
                            variant="contained"
                            size="small"
                            color="secondary"
                            startIcon={<CurrencyRupeeIcon />}
                        >
                            Refund
                        </Button>
                    </DialogActions>
                </Dialog>
            )}

            {/* Interactive Multi-Store Bike Handover & Return Inspection Modals */}
            <HandoverWizardModal
                open={Boolean(handoverBooking)}
                onClose={() => setHandoverBooking(null)}
                booking={handoverBooking}
            />
            <ReturnInspectionWizardModal
                open={Boolean(returnBooking)}
                onClose={() => setReturnBooking(null)}
                booking={returnBooking}
                stores={stores}
            />
            <WalkInQuickBookModal
                open={walkInOpen}
                onClose={() => setWalkInOpen(false)}
                optionsUrl="/admin/walk-in-options"
                submitUrl="/admin/bookings/walk-in"
                onCreated={() => router.reload({ preserveScroll: true })}
            />

            {/* Row Actions Dropdown Menu */}
            <Menu
                anchorEl={actionMenuState.anchorEl}
                open={Boolean(actionMenuState.anchorEl)}
                onClose={() => setActionMenuState({ anchorEl: null, booking: null })}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            >
                {actionMenuState.booking && [
                    <MenuItem
                        key="qr"
                        component={Link}
                        href={`/staff/scan?ref=${encodeURIComponent(actionMenuState.booking.booking_reference)}`}
                        onClick={() => setActionMenuState({ anchorEl: null, booking: null })}
                    >
                        <ListItemIcon><QrCode2Icon fontSize="small" /></ListItemIcon>
                        <ListItemText>View / QR Pass</ListItemText>
                    </MenuItem>,
                    actionMenuState.booking.user?.phone && (
                        <MenuItem
                            key="wa"
                            component="a"
                            href={getWhatsAppUrl(actionMenuState.booking.user.phone, actionMenuState.booking.user.name, actionMenuState.booking.booking_reference)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => setActionMenuState({ anchorEl: null, booking: null })}
                        >
                            <ListItemIcon><WhatsAppIcon fontSize="small" sx={{ color: '#25D366' }} /></ListItemIcon>
                            <ListItemText>WhatsApp Customer</ListItemText>
                        </MenuItem>
                    ),
                    <MenuItem
                        key="edit"
                        component={Link}
                        href={`/admin/bookings/${actionMenuState.booking.id}/edit`}
                        onClick={() => setActionMenuState({ anchorEl: null, booking: null })}
                    >
                        <ListItemIcon><EditIcon fontSize="small" /></ListItemIcon>
                        <ListItemText>Edit Booking</ListItemText>
                    </MenuItem>,
                    actionMenuState.booking.paid_amount > 0 && (
                        <MenuItem
                            key="refund"
                            component={Link}
                            href={`/admin/bookings/${actionMenuState.booking.id}/refund`}
                            onClick={() => setActionMenuState({ anchorEl: null, booking: null })}
                        >
                            <ListItemIcon><CurrencyRupeeIcon fontSize="small" /></ListItemIcon>
                            <ListItemText>Process Refund</ListItemText>
                        </MenuItem>
                    ),
                    actionMenuState.booking.status !== 'cancelled' && actionMenuState.booking.status !== 'returned' && actionMenuState.booking.status !== 'completed' && (
                        <MenuItem
                            key="cancel"
                            onClick={() => handleQuickStatusUpdate(actionMenuState.booking, 'cancelled')}
                            sx={{ color: 'error.main' }}
                        >
                            <ListItemIcon><CancelIcon fontSize="small" color="error" /></ListItemIcon>
                            <ListItemText>Cancel Booking</ListItemText>
                        </MenuItem>
                    ),
                ].filter(Boolean)}
            </Menu>

            {/* Slide-over Drawer for + New Offline Rental */}
            <Drawer
                anchor="right"
                open={createDrawerOpen}
                onClose={() => setCreateDrawerOpen(false)}
                PaperProps={{ sx: { width: { xs: '100%', sm: 460 }, p: 3, overflowX: 'hidden' } }}
            >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h6" fontWeight={800}>
                        New Offline Two-Wheeler Rental
                    </Typography>
                    <IconButton onClick={() => setCreateDrawerOpen(false)} size="small">
                        <CloseIcon />
                    </IconButton>
                </Box>
                <Divider sx={{ mb: 2.5 }} />
                {Object.keys(offlineForm.errors).length > 0 && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                        {Object.values(offlineForm.errors)[0]}
                    </Alert>
                )}
                <Box component="form" onSubmit={handleOfflineCreateSubmit}>
                    <Stack spacing={2}>
                        <TextField
                            select
                            label="Branch Hub"
                            size="small"
                            fullWidth
                            value={offlineForm.data.store_id}
                            onChange={(e) => offlineForm.setData('store_id', e.target.value)}
                            required
                        >
                            {stores.map((s) => (
                                <MenuItem key={s.id} value={s.id}>{s.name} ({s.city})</MenuItem>
                            ))}
                        </TextField>
                        <TextField
                            select
                            label="Vehicle / Tariff Package"
                            size="small"
                            fullWidth
                            value={offlineForm.data.service_item_id}
                            onChange={(e) => {
                                const id = e.target.value;
                                const found = two_wheeler_items.find((i) => String(i.id) === String(id));
                                offlineForm.setData((prev) => ({
                                    ...prev,
                                    service_item_id: id,
                                    base_amount: found ? found.price_base : prev.base_amount,
                                }));
                            }}
                        >
                            <MenuItem value="">Custom / Walk-in Allocation</MenuItem>
                            {two_wheeler_items.map((item) => (
                                <MenuItem key={item.id} value={item.id}>
                                    {item.name} (₹{item.price_base}/day)
                                </MenuItem>
                            ))}
                        </TextField>
                        <TextField
                            label="Customer Name"
                            size="small"
                            fullWidth
                            value={offlineForm.data.customer_name}
                            onChange={(e) => offlineForm.setData('customer_name', e.target.value)}
                            required
                        />
                        <TextField
                            label="Customer Phone (10 digits)"
                            size="small"
                            fullWidth
                            value={offlineForm.data.customer_phone}
                            onChange={(e) => offlineForm.setData('customer_phone', e.target.value)}
                            required
                        />
                        <TextField
                            label="Customer Email (Optional)"
                            type="email"
                            size="small"
                            fullWidth
                            value={offlineForm.data.customer_email}
                            onChange={(e) => offlineForm.setData('customer_email', e.target.value)}
                        />
                        <TextField
                            select
                            label="Booking Channel"
                            size="small"
                            fullWidth
                            value={offlineForm.data.booking_channel}
                            onChange={(e) => offlineForm.setData('booking_channel', e.target.value)}
                        >
                            <MenuItem value="offline_walkin">Walk-In Counter</MenuItem>
                            <MenuItem value="offline_phone">Phone / WhatsApp</MenuItem>
                        </TextField>
                        <Grid container spacing={1.5}>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <TextField
                                    label="Pickup Date & Time"
                                    type="datetime-local"
                                    size="small"
                                    fullWidth
                                    InputLabelProps={{ shrink: true }}
                                    value={offlineForm.data.start_datetime}
                                    onChange={(e) => offlineForm.setData('start_datetime', e.target.value)}
                                    required
                                />
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <TextField
                                    label="Return Date & Time"
                                    type="datetime-local"
                                    size="small"
                                    fullWidth
                                    InputLabelProps={{ shrink: true }}
                                    value={offlineForm.data.end_datetime}
                                    onChange={(e) => offlineForm.setData('end_datetime', e.target.value)}
                                    required
                                />
                            </Grid>
                        </Grid>
                        <Grid container spacing={1.5}>
                            <Grid size={{ xs: 6 }}>
                                <TextField
                                    label="Quantity"
                                    type="number"
                                    size="small"
                                    fullWidth
                                    inputProps={{ min: 1 }}
                                    value={offlineForm.data.quantity}
                                    onChange={(e) => offlineForm.setData('quantity', Number(e.target.value) || 1)}
                                    required
                                />
                            </Grid>
                            <Grid size={{ xs: 6 }}>
                                <TextField
                                    label="Estimated Base Amount (₹)"
                                    type="number"
                                    size="small"
                                    fullWidth
                                    inputProps={{ min: 0 }}
                                    value={offlineForm.data.base_amount}
                                    onChange={(e) => offlineForm.setData('base_amount', Number(e.target.value) || 0)}
                                    required
                                />
                            </Grid>
                        </Grid>
                        <TextField
                            label="Admin / Staff Notes"
                            size="small"
                            fullWidth
                            multiline
                            rows={2}
                            value={offlineForm.data.admin_notes}
                            onChange={(e) => offlineForm.setData('admin_notes', e.target.value)}
                        />
                        <Button
                            type="submit"
                            variant="contained"
                            size="large"
                            disabled={offlineForm.processing}
                            sx={{ borderRadius: 2, fontWeight: 700, textTransform: 'none' }}
                        >
                            {offlineForm.processing ? 'Creating Rental Hold...' : 'Create Offline Rental'}
                        </Button>
                    </Stack>
                </Box>
            </Drawer>
        </AdminLayout>
    );
}
