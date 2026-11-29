import React, { useState, useMemo } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';
import { useColorMode } from '../../../theme/ColorModeContext';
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
} from '@mui/material';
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
import HandoverWizardModal from '../../../Components/BookingModals/HandoverWizardModal';
import ReturnInspectionWizardModal from '../../../Components/BookingModals/ReturnInspectionWizardModal';

export default function BookingsIndex({
    bookings = { data: [], links: [], current_page: 1, last_page: 1, total: 0 },
    calendar_events = [],
    stats = {},
    stores = [],
    statuses = [],
    channels = [],
    filters = {},
}) {
    const { mode } = useColorMode();
    const isDark = mode === 'dark';

    const [viewMode, setViewMode] = useState(filters.view_mode || 'list');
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

    const getWhatsAppUrl = (phone, name, bookingRef) => {
        if (!phone) return null;
        const cleanPhone = phone.replace(/\D/g, '');
        const targetPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
        const text = encodeURIComponent(`Hello ${name || 'Customer'}, this is GK WhizWheel regarding your rental booking #${bookingRef || ''}.`);
        return `https://wa.me/${targetPhone}?text=${text}`;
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

    const getStatusChipProps = (status) => {
        switch (status) {
            case 'confirmed':
                return { label: 'Confirmed', color: 'primary' };
            case 'handed_over':
                return { label: 'Active Rental', color: 'warning' };
            case 'returned':
            case 'completed':
                return { label: 'Returned', color: 'success' };
            case 'cancelled':
                return { label: 'Cancelled', color: 'error' };
            case 'held':
                return { label: 'Held', color: 'secondary' };
            case 'pending_payment':
                return { label: 'Payment Due', color: 'info' };
            default:
                return { label: status, color: 'default' };
        }
    };

    const monthLabel = useMemo(() => {
        const [y, m] = currentMonth.split('-').map(Number);
        const d = new Date(y, m - 1, 1);
        return d.toLocaleString('default', { month: 'long', year: 'numeric' });
    }, [currentMonth]);

    return (
        <AdminLayout title="Two-Wheeler Bookings & Calendar">
            <Head title="Two-Wheeler Bookings - Admin" />

            {/* Header & Quick Action */}
            <Box
                sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: { xs: 'flex-start', md: 'center' },
                    flexDirection: { xs: 'column', md: 'row' },
                    gap: 2,
                    mb: 3.5,
                }}
            >
                <Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
                        <TwoWheelerIcon sx={{ color: 'primary.main', fontSize: 32 }} />
                        <Typography
                            variant="h4"
                            component="h1"
                            sx={{ fontWeight: 800, color: 'text.primary', letterSpacing: '-0.02em' }}
                        >
                            Two-Wheeler Rental Bookings
                        </Typography>
                        <Chip
                            label={`${stats.total ?? 0} Total`}
                            size="small"
                            sx={{ fontWeight: 800, height: 24, fontSize: '0.72rem' }}
                        />
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                        Manage rental reservations, walk-in check-ins, customer handovers, return inspections, and deposit refunds.
                    </Typography>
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
                        component={Link}
                        href="/admin/services/two_wheelers/bookings/create"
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
                        + New Rental
                    </Button>
                </Stack>
            </Box>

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
                <Grid container spacing={2} alignItems="center">
                    {/* View Mode Toggle: List, Cards, Calendar */}
                    <Grid size={{ xs: 12, md: 3.5 }}>
                        <ToggleButtonGroup
                            value={viewMode}
                            exclusive
                            size="small"
                            fullWidth
                            onChange={(_, val) => val && handleViewModeChange(val)}
                        >
                            <ToggleButton value="list" aria-label="list view">
                                <ViewListIcon fontSize="small" sx={{ mr: 0.8 }} />
                                List
                            </ToggleButton>
                            <ToggleButton value="cards" aria-label="card view">
                                <ViewModuleIcon fontSize="small" sx={{ mr: 0.8 }} />
                                Cards
                            </ToggleButton>
                            <ToggleButton value="calendar" aria-label="calendar view">
                                <CalendarMonthIcon fontSize="small" sx={{ mr: 0.8 }} />
                                Calendar
                            </ToggleButton>
                        </ToggleButtonGroup>
                    </Grid>

                    {/* Search Field */}
                    <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                        <TextField
                            size="small"
                            fullWidth
                            placeholder="Search Ref, Customer, Bike..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleFilterChange()}
                            slotProps={{
                                input: {
                                    startAdornment: <SearchIcon sx={{ color: 'text.secondary', mr: 1, fontSize: 20 }} />,
                                },
                            }}
                        />
                    </Grid>

                    {/* Store Filter */}
                    <Grid size={{ xs: 6, sm: 3, md: 2 }}>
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
                                <MenuItem key={s.id} value={s.id}>
                                    {s.name} ({s.city})
                                </MenuItem>
                            ))}
                        </TextField>
                    </Grid>

                    {/* Channel Filter */}
                    <Grid size={{ xs: 6, sm: 3, md: 1.5 }}>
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
                    </Grid>

                    {/* Status Filter */}
                    <Grid size={{ xs: 6, sm: 3, md: 2 }}>
                        <TextField
                            select
                            size="small"
                            fullWidth
                            label="Status"
                            value={selectedStatus}
                            onChange={(e) => {
                                setSelectedStatus(e.target.value);
                                handleFilterChange({ status: e.target.value });
                            }}
                        >
                            <MenuItem value="">All Statuses</MenuItem>
                            {statuses.map((st) => (
                                <MenuItem key={st.value} value={st.value}>
                                    {st.label}
                                </MenuItem>
                            ))}
                        </TextField>
                    </Grid>
                </Grid>

                {/* Sub-row for Date Filters & Reset */}
                <Box sx={{ mt: 2, pt: 1.5, borderTop: '1px solid', borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
                    <Stack direction="row" spacing={1.5} alignItems="center" sx={{ flexWrap: 'wrap', gap: 1 }}>
                        <TextField
                            type="date"
                            size="small"
                            label="From"
                            InputLabelProps={{ shrink: true }}
                            value={dateFrom}
                            onChange={(e) => {
                                setDateFrom(e.target.value);
                                handleFilterChange({ date_from: e.target.value });
                            }}
                            sx={{ width: 145 }}
                        />
                        <TextField
                            type="date"
                            size="small"
                            label="To"
                            InputLabelProps={{ shrink: true }}
                            value={dateTo}
                            onChange={(e) => {
                                setDateTo(e.target.value);
                                handleFilterChange({ date_to: e.target.value });
                            }}
                            sx={{ width: 145 }}
                        />
                        {(searchTerm || selectedStore || selectedChannel || selectedStatus || dateFrom || dateTo) && (
                            <Button
                                size="small"
                                variant="outlined"
                                color="inherit"
                                onClick={handleResetFilters}
                                startIcon={<FilterListOffIcon />}
                                sx={{ textTransform: 'none', fontWeight: 600 }}
                            >
                                Reset Filters
                            </Button>
                        )}
                    </Stack>

                    {viewMode === 'calendar' && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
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
                </Box>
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
                                const chipProps = getStatusChipProps(b.status);
                                const waUrl = getWhatsAppUrl(b.user?.phone, b.user?.name, b.booking_reference);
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
                                                        <Typography variant="h6" fontWeight={800} color="primary.main">
                                                            #{b.booking_reference}
                                                        </Typography>
                                                        <Chip
                                                            size="small"
                                                            variant="outlined"
                                                            icon={b.channel === 'online' ? <LanguageIcon sx={{ fontSize: 13 }} /> : <StorefrontIcon sx={{ fontSize: 13 }} />}
                                                            label={b.channel === 'online' ? 'Online' : 'Walk-in'}
                                                            sx={{ mt: 0.5, height: 20, fontSize: '0.68rem', fontWeight: 600 }}
                                                        />
                                                    </Box>
                                                    <Chip size="small" {...chipProps} sx={{ fontWeight: 700 }} />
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
            {/* VIEW MODE: CALENDAR */}
            {/* ========================================================================= */}
            {viewMode === 'calendar' && (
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
                <Card sx={{ borderRadius: 3, overflow: 'hidden', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}>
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
                                        const chipProps = getStatusChipProps(b.status);
                                        const waUrl = getWhatsAppUrl(b.user?.phone, b.user?.name, b.booking_reference);
                                        const balance = Math.max(0, (b.total_amount || 0) - (b.paid_amount || 0));

                                        return (
                                            <TableRow key={b.id} hover>
                                                <TableCell>
                                                    <Typography variant="body2" fontWeight={800} color="primary.main">
                                                        #{b.booking_reference}
                                                    </Typography>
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
                                                    {b.return_store?.id !== b.pickup_store?.id && (
                                                        <Typography variant="caption" color="warning.main" display="block" fontWeight={600}>
                                                            Return: {b.return_store?.name}
                                                        </Typography>
                                                    )}
                                                </TableCell>
                                                <TableCell>
                                                    <Chip size="small" {...chipProps} sx={{ fontWeight: 700 }} />
                                                </TableCell>
                                                <TableCell align="right">
                                                    <Typography variant="body2" fontWeight={800}>
                                                        ₹{b.total_amount.toLocaleString('en-IN')}
                                                    </Typography>
                                                    {balance > 0 ? (
                                                        <Typography variant="caption" color="warning.main" display="block" fontWeight={700}>
                                                            Due: ₹{balance.toLocaleString('en-IN')}
                                                        </Typography>
                                                    ) : (
                                                        <Typography variant="caption" color="success.main" display="block" fontWeight={700}>
                                                            Fully Paid
                                                        </Typography>
                                                    )}
                                                </TableCell>
                                                <TableCell align="center">
                                                    <Stack direction="row" spacing={0.8} justifyContent="center" alignItems="center">
                                                        {b.status === 'confirmed' && (
                                                            <Tooltip title="Start Bike Handover Inspection">
                                                                <Button
                                                                    variant="contained"
                                                                    size="small"
                                                                    color="primary"
                                                                    startIcon={<TwoWheelerIcon sx={{ fontSize: 15 }} />}
                                                                    onClick={() => setHandoverBooking(b)}
                                                                    sx={{ textTransform: 'none', py: 0.3, px: 1, fontSize: '0.75rem', fontWeight: 700 }}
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
                                                                    sx={{ textTransform: 'none', py: 0.3, px: 1, fontSize: '0.75rem', fontWeight: 700 }}
                                                                >
                                                                    Return
                                                                </Button>
                                                            </Tooltip>
                                                        )}
                                                        <Tooltip title="Edit Booking Details">
                                                            <IconButton
                                                                component={Link}
                                                                href={`/admin/bookings/${b.id}/edit`}
                                                                size="small"
                                                                color="primary"
                                                            >
                                                                <EditIcon fontSize="small" />
                                                            </IconButton>
                                                        </Tooltip>
                                                        {b.paid_amount > 0 && (
                                                            <Tooltip title="Process Refund">
                                                                <IconButton
                                                                    component={Link}
                                                                    href={`/admin/bookings/${b.id}/refund`}
                                                                    size="small"
                                                                    color="secondary"
                                                                >
                                                                    <CurrencyRupeeIcon fontSize="small" />
                                                                </IconButton>
                                                            </Tooltip>
                                                        )}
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
        </AdminLayout>
    );
}
