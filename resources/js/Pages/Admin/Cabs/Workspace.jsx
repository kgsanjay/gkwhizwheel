import React, { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';
import CabOperations from './Operations';
import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    Divider,
    Drawer,
    Grid,
    IconButton,
    MenuItem,
    Paper,
    Stack,
    Tab,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Tabs,
    TextField,
    Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import LocalTaxiIcon from '@mui/icons-material/LocalTaxi';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import BadgeIcon from '@mui/icons-material/Badge';

export default function CabsWorkspace({
    active_tab = 'bookings',
    initial_action = '',
    operations_props = {},
    taxi_bookings = [],
    taxi_items = [],
    cab_rates = [],
    stores = [],
}) {
    const [tab, setTab] = useState(active_tab === 'fleet' ? 'fleet' : 'bookings');
    const [createBookingOpen, setCreateBookingOpen] = useState(initial_action === 'create' && active_tab !== 'fleet');
    const [createItemOpen, setCreateItemOpen] = useState(initial_action === 'create' && active_tab === 'fleet');

    const bookingForm = useForm({
        service_item_id: taxi_items[0]?.id || '',
        store_id: stores[0]?.id || '',
        customer_name: '',
        customer_phone: '',
        customer_email: '',
        booking_channel: 'offline_phone',
        start_datetime: new Date().toISOString().slice(0, 16),
        end_datetime: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
        pickup_location: '',
        drop_location: '',
        quantity: 1,
        base_amount: taxi_items[0]?.price_base || 1500,
        advance_paid: 0,
        payment_method: 'cash',
        status: 'held',
        admin_notes: '',
    });

    const itemForm = useForm({
        name: '',
        category: 'Outstation',
        store_id: stores[0]?.id || '',
        price_base: 1500,
        rate_unit: 'per trip',
        capacity: 4,
        status: 'available',
        short_description: '',
    });

    const handleBookingSubmit = (e) => {
        e.preventDefault();
        bookingForm.post('/admin/services/taxi/bookings', {
            preserveScroll: true,
            onSuccess: () => {
                setCreateBookingOpen(false);
                bookingForm.reset('customer_name', 'customer_phone', 'customer_email', 'pickup_location', 'drop_location', 'admin_notes');
            },
        });
    };

    const handleItemSubmit = (e) => {
        e.preventDefault();
        itemForm.post('/admin/services/taxi/items', {
            preserveScroll: true,
            onSuccess: () => {
                setCreateItemOpen(false);
                itemForm.reset('name', 'short_description');
            },
        });
    };

    const vehicles = operations_props?.vehicles || [];
    const drivers = operations_props?.drivers || [];

    return (
        <AdminLayout title="Cabs & Drivers">
            <Head title="Cabs & Drivers - GK WhizWheel Admin" />

            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 1.5, mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                    <Typography variant="h5" component="h1" fontWeight={800} sx={{ letterSpacing: '-0.02em' }}>
                        Cabs &amp; Drivers
                    </Typography>
                    <Chip
                        label={`${taxi_bookings.length}`}
                        size="small"
                        sx={{ fontWeight: 800, height: 22, fontSize: '0.72rem', fontVariantNumeric: 'tabular-nums' }}
                    />
                </Box>
                <Stack direction="row" spacing={1.5}>
                    <Button
                        variant="outlined"
                        startIcon={<AddIcon />}
                        onClick={() => setCreateItemOpen(true)}
                        sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
                    >
                        Add Cab Package
                    </Button>
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => setCreateBookingOpen(true)}
                        sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
                    >
                        New Cab Booking
                    </Button>
                </Stack>
            </Box>

            {/* Mobile Segmented Tab Switcher (< md) */}
            <div className="md:hidden grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 mb-4">
                <button
                    type="button"
                    onClick={() => setTab('bookings')}
                    className={`min-h-[42px] px-2.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                        tab === 'bookings'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300'
                    }`}
                >
                    Bookings ({taxi_bookings.length})
                </button>
                <button
                    type="button"
                    onClick={() => setTab('fleet')}
                    className={`min-h-[42px] px-2.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                        tab === 'fleet'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300'
                    }`}
                >
                    Fleet &amp; Drivers ({vehicles.length + drivers.length + taxi_items.length})
                </button>
            </div>

            <Paper elevation={0} sx={{ display: { xs: 'none', md: 'block' }, mb: 3, borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'transparent' }}>
                <Tabs
                    value={tab}
                    onChange={(_, val) => setTab(val)}
                    sx={{ '& .MuiTab-root': { textTransform: 'none', fontWeight: 700, fontSize: '0.9rem' } }}
                >
                    <Tab value="bookings" label={`Taxi Bookings & Dispatch (${taxi_bookings.length})`} />
                    <Tab value="fleet" label={`Cab Fleet & Drivers (${vehicles.length + drivers.length + taxi_items.length})`} />
                </Tabs>
            </Paper>

            {tab === 'bookings' && (
                <Stack spacing={3}>
                    <Card variant="outlined" sx={{ borderRadius: 3 }}>
                        <CardContent>
                            <Typography variant="h6" fontWeight={800} sx={{ mb: 2 }}>
                                Recent Taxi Bookings
                            </Typography>
                            <div className="md:hidden space-y-2.5">
                                {taxi_bookings.map((b) => (
                                    <div key={b.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900/40">
                                        <div className="flex items-start justify-between gap-2 mb-1.5">
                                            <div className="min-w-0">
                                                <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">{b.booking_number}</p>
                                                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">{b.customer_name}</p>
                                                {b.customer_phone && <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{b.customer_phone}</p>}
                                            </div>
                                            <Chip label={String(b.status).replaceAll('_', ' ')} size="small" sx={{ textTransform: 'capitalize', fontWeight: 700 }} />
                                        </div>
                                        <p className="text-xs text-slate-600 dark:text-slate-300">
                                            {b.service_item_name || 'Custom Cab'} · {b.store_name || '—'}
                                        </p>
                                        {(b.pickup_location || b.drop_location) && (
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                                {b.pickup_location || '?'} → {b.drop_location || '?'}
                                            </p>
                                        )}
                                        <div className="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-700/60">
                                            <span className="text-sm font-extrabold tabular-nums text-slate-900 dark:text-white">
                                                ₹{Number(b.total_amount || 0).toLocaleString('en-IN')}
                                            </span>
                                            <Button component={Link} href={`/admin/services/taxi/bookings/${b.id}`} size="small" variant="outlined" sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}>
                                                View
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                                {taxi_bookings.length === 0 && (
                                    <p className="text-center text-sm text-slate-500 py-4">No taxi bookings recorded yet.</p>
                                )}
                            </div>
                            <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}>
                                <Table size="small">
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>Booking Ref</TableCell>
                                            <TableCell>Customer</TableCell>
                                            <TableCell>Package / Hub</TableCell>
                                            <TableCell>Route &amp; Schedule</TableCell>
                                            <TableCell>Status</TableCell>
                                            <TableCell align="right">Total</TableCell>
                                            <TableCell align="right">Action</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {taxi_bookings.map((b) => (
                                            <TableRow key={b.id} hover>
                                                <TableCell sx={{ fontWeight: 700 }}>{b.booking_number}</TableCell>
                                                <TableCell>
                                                    <Typography variant="body2" fontWeight={600}>{b.customer_name}</Typography>
                                                    <Typography variant="caption" color="text.secondary">{b.customer_phone}</Typography>
                                                </TableCell>
                                                <TableCell>
                                                    <Typography variant="body2">{b.service_item_name || 'Custom Cab'}</Typography>
                                                    <Typography variant="caption" color="text.secondary">{b.store_name || '—'}</Typography>
                                                </TableCell>
                                                <TableCell>
                                                    <Typography variant="caption" display="block">{b.start_datetime || '—'}</Typography>
                                                    {(b.pickup_location || b.drop_location) && (
                                                        <Typography variant="caption" color="text.secondary">
                                                            {b.pickup_location || '?'} → {b.drop_location || '?'}
                                                        </Typography>
                                                    )}
                                                </TableCell>
                                                <TableCell>
                                                    <Chip label={String(b.status).replaceAll('_', ' ')} size="small" sx={{ textTransform: 'capitalize', fontWeight: 700 }} />
                                                </TableCell>
                                                <TableCell align="right" sx={{ fontWeight: 700 }}>
                                                    ₹{Number(b.total_amount || 0).toLocaleString('en-IN')}
                                                </TableCell>
                                                <TableCell align="right">
                                                    <Button component={Link} href={`/admin/services/taxi/bookings/${b.id}`} size="small" sx={{ textTransform: 'none', fontWeight: 700 }}>
                                                        View
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        {taxi_bookings.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                                                    No taxi bookings recorded yet.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </CardContent>
                    </Card>

                    <CabOperations {...operations_props} embedded />
                </Stack>
            )}

            {tab === 'fleet' && (
                <Stack spacing={3}>
                    <Grid container spacing={2}>
                        <Grid size={{ xs: 12, md: 6 }}>
                            <Card variant="outlined" sx={{ borderRadius: 3 }}>
                                <CardContent>
                                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                                        <DirectionsCarIcon color="primary" />
                                        <Typography variant="h6" fontWeight={800}>Registered Cab Vehicles ({vehicles.length})</Typography>
                                    </Stack>
                                    <div className="md:hidden space-y-2">
                                        {vehicles.map((v) => (
                                            <div key={v.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80">
                                                <div className="min-w-0">
                                                    <p className="text-sm font-bold capitalize text-slate-900 dark:text-white truncate">#{v.id} · {v.vehicle_class}</p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{stores.find((s) => s.id === v.store_id)?.name || `Store #${v.store_id}`}</p>
                                                </div>
                                                <Chip label={v.status} size="small" />
                                            </div>
                                        ))}
                                        {vehicles.length === 0 && (
                                            <p className="text-center text-sm text-slate-500 py-3">No cab vehicles registered.</p>
                                        )}
                                    </div>
                                    <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}>
                                        <Table size="small">
                                            <TableHead>
                                                <TableRow>
                                                    <TableCell>ID</TableCell>
                                                    <TableCell>Class</TableCell>
                                                    <TableCell>Branch</TableCell>
                                                    <TableCell>Status</TableCell>
                                                </TableRow>
                                            </TableHead>
                                            <TableBody>
                                                {vehicles.map((v) => (
                                                    <TableRow key={v.id}>
                                                        <TableCell>#{v.id}</TableCell>
                                                        <TableCell sx={{ fontWeight: 700, textTransform: 'capitalize' }}>{v.vehicle_class}</TableCell>
                                                        <TableCell>{stores.find((s) => s.id === v.store_id)?.name || `Store #${v.store_id}`}</TableCell>
                                                        <TableCell><Chip label={v.status} size="small" /></TableCell>
                                                    </TableRow>
                                                ))}
                                                {vehicles.length === 0 && (
                                                    <TableRow><TableCell colSpan={4} align="center">No cab vehicles registered.</TableCell></TableRow>
                                                )}
                                            </TableBody>
                                        </Table>
                                    </TableContainer>
                                </CardContent>
                            </Card>
                        </Grid>

                        <Grid size={{ xs: 12, md: 6 }}>
                            <Card variant="outlined" sx={{ borderRadius: 3 }}>
                                <CardContent>
                                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                                        <BadgeIcon color="secondary" />
                                        <Typography variant="h6" fontWeight={800}>Registered Cab Drivers ({drivers.length})</Typography>
                                    </Stack>
                                    <div className="md:hidden space-y-2">
                                        {drivers.map((d) => (
                                            <div key={d.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80">
                                                <div className="min-w-0">
                                                    <p className="text-sm font-bold text-slate-900 dark:text-white truncate">#{d.id} · {d.name}</p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{stores.find((s) => s.id === d.store_id)?.name || `Store #${d.store_id}`}</p>
                                                </div>
                                                <Chip label={d.status} size="small" />
                                            </div>
                                        ))}
                                        {drivers.length === 0 && (
                                            <p className="text-center text-sm text-slate-500 py-3">No cab drivers registered.</p>
                                        )}
                                    </div>
                                    <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}>
                                        <Table size="small">
                                            <TableHead>
                                                <TableRow>
                                                    <TableCell>ID</TableCell>
                                                    <TableCell>Driver Name</TableCell>
                                                    <TableCell>Branch</TableCell>
                                                    <TableCell>Status</TableCell>
                                                </TableRow>
                                            </TableHead>
                                            <TableBody>
                                                {drivers.map((d) => (
                                                    <TableRow key={d.id}>
                                                        <TableCell>#{d.id}</TableCell>
                                                        <TableCell sx={{ fontWeight: 700 }}>{d.name}</TableCell>
                                                        <TableCell>{stores.find((s) => s.id === d.store_id)?.name || `Store #${d.store_id}`}</TableCell>
                                                        <TableCell><Chip label={d.status} size="small" /></TableCell>
                                                    </TableRow>
                                                ))}
                                                {drivers.length === 0 && (
                                                    <TableRow><TableCell colSpan={4} align="center">No cab drivers registered.</TableCell></TableRow>
                                                )}
                                            </TableBody>
                                        </Table>
                                    </TableContainer>
                                </CardContent>
                            </Card>
                        </Grid>
                    </Grid>

                    <Card variant="outlined" sx={{ borderRadius: 3 }}>
                        <CardContent>
                            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                                <LocalTaxiIcon color="warning" />
                                <Typography variant="h6" fontWeight={800}>Taxi Packages &amp; Fares ({taxi_items.length})</Typography>
                            </Stack>
                            <div className="md:hidden space-y-2.5">
                                {taxi_items.map((item) => (
                                    <div key={item.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700/80">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{item.name}</p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{item.category || 'Taxi'} · {item.store_name || '—'}</p>
                                            </div>
                                            <Chip label={item.status} size="small" color={item.status === 'available' ? 'success' : 'default'} />
                                        </div>
                                        <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-slate-200/80 dark:border-slate-700/60">
                                            <span className="text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200">
                                                ₹{Number(item.price_base).toLocaleString('en-IN')} / {item.rate_unit || 'trip'}
                                            </span>
                                            <Button component={Link} href={`/admin/services/taxi/items/${item.id}/edit`} size="small" variant="outlined" sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}>
                                                Edit
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                                {taxi_items.length === 0 && (
                                    <p className="text-center text-sm text-slate-500 py-3">No taxi packages configured yet.</p>
                                )}
                            </div>
                            <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}>
                                <Table size="small">
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>Package Name</TableCell>
                                            <TableCell>Category</TableCell>
                                            <TableCell>Branch</TableCell>
                                            <TableCell>Base Fare</TableCell>
                                            <TableCell>Status</TableCell>
                                            <TableCell align="right">Edit</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {taxi_items.map((item) => (
                                            <TableRow key={item.id}>
                                                <TableCell sx={{ fontWeight: 700 }}>{item.name}</TableCell>
                                                <TableCell>{item.category || 'Taxi'}</TableCell>
                                                <TableCell>{item.store_name || '—'}</TableCell>
                                                <TableCell>₹{Number(item.price_base).toLocaleString('en-IN')} / {item.rate_unit || 'trip'}</TableCell>
                                                <TableCell><Chip label={item.status} size="small" color={item.status === 'available' ? 'success' : 'default'} /></TableCell>
                                                <TableCell align="right">
                                                    <Button component={Link} href={`/admin/services/taxi/items/${item.id}/edit`} size="small" sx={{ textTransform: 'none', fontWeight: 700 }}>
                                                        Edit
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        {taxi_items.length === 0 && (
                                            <TableRow><TableCell colSpan={6} align="center">No taxi packages configured yet.</TableCell></TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </CardContent>
                    </Card>

                    {cab_rates.length > 0 && (
                        <Card variant="outlined" sx={{ borderRadius: 3 }}>
                            <CardContent>
                                <Typography variant="h6" fontWeight={800} sx={{ mb: 2 }}>Cab Fare Tariffs ({cab_rates.length})</Typography>
                                <div className="md:hidden space-y-2">
                                    {cab_rates.map((r) => (
                                        <div key={r.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80">
                                            <div className="min-w-0">
                                                <p className="text-sm font-bold capitalize text-slate-900 dark:text-white truncate">
                                                    {r.route_class || 'Standard'} · {String(r.trip_type || 'local').replaceAll('_', ' ')}
                                                </p>
                                                <p className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                                                    ₹{Number(r.fixed_route_amount ?? r.minimum_amount ?? r.hourly_amount ?? 0).toLocaleString('en-IN')}
                                                    {r.per_km_amount != null ? ` · ₹${Number(r.per_km_amount).toLocaleString('en-IN')}/km` : ''}
                                                </p>
                                            </div>
                                            <Chip
                                                label={r.is_active ? 'Active' : r.is_approved ? 'Approved' : 'Draft'}
                                                size="small"
                                                color={r.is_active ? 'success' : 'default'}
                                            />
                                        </div>
                                    ))}
                                </div>
                                <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}>
                                    <Table size="small">
                                        <TableHead>
                                            <TableRow>
                                                <TableCell>Route / Trip</TableCell>
                                                <TableCell>Base / Min Fare</TableCell>
                                                <TableCell>Per Km</TableCell>
                                                <TableCell>Status</TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {cab_rates.map((r) => (
                                                <TableRow key={r.id}>
                                                    <TableCell sx={{ fontWeight: 700, textTransform: 'capitalize' }}>
                                                        {r.route_class || 'Standard'} · {String(r.trip_type || 'local').replaceAll('_', ' ')}
                                                    </TableCell>
                                                    <TableCell>
                                                        ₹{Number(r.fixed_route_amount ?? r.minimum_amount ?? r.hourly_amount ?? 0).toLocaleString('en-IN')}
                                                    </TableCell>
                                                    <TableCell>
                                                        {r.per_km_amount != null ? `₹${Number(r.per_km_amount).toLocaleString('en-IN')}/km` : '—'}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Chip
                                                            label={r.is_active ? 'Active' : r.is_approved ? 'Approved' : 'Draft'}
                                                            size="small"
                                                            color={r.is_active ? 'success' : 'default'}
                                                        />
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </TableContainer>
                            </CardContent>
                        </Card>
                    )}
                </Stack>
            )}

            {/* Slide-over Drawer: + New Cab Booking */}
            <Drawer
                anchor="right"
                open={createBookingOpen}
                onClose={() => setCreateBookingOpen(false)}
                PaperProps={{ sx: { width: { xs: '100%', sm: 460 }, p: 3, overflowX: 'hidden' } }}
            >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h6" fontWeight={800}>New Offline Cab Booking</Typography>
                    <IconButton onClick={() => setCreateBookingOpen(false)} size="small"><CloseIcon /></IconButton>
                </Box>
                <Divider sx={{ mb: 2.5 }} />
                {Object.keys(bookingForm.errors).length > 0 && (
                    <Alert severity="error" sx={{ mb: 2 }}>{Object.values(bookingForm.errors)[0]}</Alert>
                )}
                <Box component="form" onSubmit={handleBookingSubmit}>
                    <Stack spacing={2}>
                        <TextField select label="Branch Hub" size="small" fullWidth required value={bookingForm.data.store_id} onChange={(e) => bookingForm.setData('store_id', e.target.value)}>
                            {stores.map((s) => <MenuItem key={s.id} value={s.id}>{s.name} ({s.city})</MenuItem>)}
                        </TextField>
                        <TextField select label="Cab Package" size="small" fullWidth value={bookingForm.data.service_item_id} onChange={(e) => bookingForm.setData('service_item_id', e.target.value)}>
                            <MenuItem value="">Custom Cab Transfer</MenuItem>
                            {taxi_items.map((item) => <MenuItem key={item.id} value={item.id}>{item.name} (₹{item.price_base})</MenuItem>)}
                        </TextField>
                        <TextField label="Customer Name" size="small" fullWidth required value={bookingForm.data.customer_name} onChange={(e) => bookingForm.setData('customer_name', e.target.value)} />
                        <TextField label="Customer Phone (10 digits)" size="small" fullWidth required value={bookingForm.data.customer_phone} onChange={(e) => bookingForm.setData('customer_phone', e.target.value)} />
                        <Grid container spacing={1.5}>
                            <Grid size={{ xs: 6 }}>
                                <TextField label="Pickup Location" size="small" fullWidth value={bookingForm.data.pickup_location} onChange={(e) => bookingForm.setData('pickup_location', e.target.value)} />
                            </Grid>
                            <Grid size={{ xs: 6 }}>
                                <TextField label="Drop Location" size="small" fullWidth value={bookingForm.data.drop_location} onChange={(e) => bookingForm.setData('drop_location', e.target.value)} />
                            </Grid>
                        </Grid>
                        <Grid container spacing={1.5}>
                            <Grid size={{ xs: 6 }}>
                                <TextField label="Pickup Date/Time" type="datetime-local" size="small" fullWidth InputLabelProps={{ shrink: true }} value={bookingForm.data.start_datetime} onChange={(e) => bookingForm.setData('start_datetime', e.target.value)} required />
                            </Grid>
                            <Grid size={{ xs: 6 }}>
                                <TextField label="End Date/Time" type="datetime-local" size="small" fullWidth InputLabelProps={{ shrink: true }} value={bookingForm.data.end_datetime} onChange={(e) => bookingForm.setData('end_datetime', e.target.value)} required />
                            </Grid>
                        </Grid>
                        <TextField label="Quoted Base Amount (₹)" type="number" size="small" fullWidth required value={bookingForm.data.base_amount} onChange={(e) => bookingForm.setData('base_amount', Number(e.target.value) || 0)} />
                        <TextField label="Admin Notes" size="small" fullWidth multiline rows={2} value={bookingForm.data.admin_notes} onChange={(e) => bookingForm.setData('admin_notes', e.target.value)} />
                        <Button type="submit" variant="contained" size="large" disabled={bookingForm.processing} sx={{ borderRadius: 2, fontWeight: 700, textTransform: 'none' }}>
                            {bookingForm.processing ? 'Saving...' : 'Create Cab Booking'}
                        </Button>
                    </Stack>
                </Box>
            </Drawer>

            {/* Slide-over Drawer: + Add Cab Package */}
            <Drawer
                anchor="right"
                open={createItemOpen}
                onClose={() => setCreateItemOpen(false)}
                PaperProps={{ sx: { width: { xs: '100%', sm: 440 }, p: 3, overflowX: 'hidden' } }}
            >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h6" fontWeight={800}>Add Cab Package</Typography>
                    <IconButton onClick={() => setCreateItemOpen(false)} size="small"><CloseIcon /></IconButton>
                </Box>
                <Divider sx={{ mb: 2.5 }} />
                {Object.keys(itemForm.errors).length > 0 && (
                    <Alert severity="error" sx={{ mb: 2 }}>{Object.values(itemForm.errors)[0]}</Alert>
                )}
                <Box component="form" onSubmit={handleItemSubmit}>
                    <Stack spacing={2}>
                        <TextField label="Package Name" size="small" fullWidth required value={itemForm.data.name} onChange={(e) => itemForm.setData('name', e.target.value)} placeholder="Innova Crysta Outstation" />
                        <TextField select label="Branch Hub" size="small" fullWidth required value={itemForm.data.store_id} onChange={(e) => itemForm.setData('store_id', e.target.value)}>
                            {stores.map((s) => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
                        </TextField>
                        <Grid container spacing={1.5}>
                            <Grid size={{ xs: 6 }}>
                                <TextField label="Base Price (₹)" type="number" size="small" fullWidth required value={itemForm.data.price_base} onChange={(e) => itemForm.setData('price_base', Number(e.target.value) || 0)} />
                            </Grid>
                            <Grid size={{ xs: 6 }}>
                                <TextField label="Seats / Capacity" type="number" size="small" fullWidth required value={itemForm.data.capacity} onChange={(e) => itemForm.setData('capacity', Number(e.target.value) || 1)} />
                            </Grid>
                        </Grid>
                        <TextField label="Short Description" size="small" fullWidth multiline rows={2} value={itemForm.data.short_description} onChange={(e) => itemForm.setData('short_description', e.target.value)} />
                        <Button type="submit" variant="contained" size="large" disabled={itemForm.processing} sx={{ borderRadius: 2, fontWeight: 700, textTransform: 'none' }}>
                            {itemForm.processing ? 'Saving...' : 'Save Cab Package'}
                        </Button>
                    </Stack>
                </Box>
            </Drawer>
        </AdminLayout>
    );
}
