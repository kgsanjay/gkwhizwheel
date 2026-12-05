import React, { useMemo, useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';
import ServiceEnquiriesIndex from '../ServiceEnquiries/Index';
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

const SERVICE_LABELS = {
    all: 'All Services',
    homestay: 'Homestays & Rooms',
    boating: 'Backwater Boating',
    scuba: 'Scuba Diving',
    guide: 'Local Guides',
    tours: 'Tour Packages',
};

export default function ServicesHubWorkspace({
    active_tab = 'bookings',
    active_service = 'all',
    initial_action = '',
    allowed_services = [],
    enquiries_props = {},
    service_bookings = [],
    service_items = [],
    stores = [],
}) {
    const [tab, setTab] = useState(active_tab === 'packages' ? 'packages' : 'bookings');
    const [selectedService, setSelectedService] = useState(active_service || 'all');
    const [createBookingOpen, setCreateBookingOpen] = useState(initial_action === 'create' && active_tab !== 'packages');
    const [createItemOpen, setCreateItemOpen] = useState(initial_action === 'create' && active_tab === 'packages');

    const defaultService = selectedService !== 'all' ? selectedService : (allowed_services[0] || 'homestay');

    const bookingForm = useForm({
        service_type: defaultService,
        service_item_id: '',
        store_id: stores[0]?.id || '',
        customer_name: '',
        customer_phone: '',
        customer_email: '',
        booking_channel: 'offline_walkin',
        start_datetime: new Date().toISOString().slice(0, 16),
        end_datetime: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
        quantity: 1,
        base_amount: 1500,
        advance_paid: 0,
        payment_method: 'cash',
        status: 'held',
        admin_notes: '',
    });

    const itemForm = useForm({
        service_type: defaultService,
        name: '',
        category: '',
        store_id: stores[0]?.id || '',
        price_base: 1500,
        rate_unit: 'per person',
        capacity: 10,
        status: 'available',
        short_description: '',
    });

    const filteredBookings = useMemo(() => (
        selectedService === 'all'
            ? service_bookings
            : service_bookings.filter((b) => b.service_type === selectedService)
    ), [service_bookings, selectedService]);

    const filteredItems = useMemo(() => (
        selectedService === 'all'
            ? service_items
            : service_items.filter((i) => i.service_type === selectedService)
    ), [service_items, selectedService]);

    const handleBookingSubmit = (e) => {
        e.preventDefault();
        bookingForm.post(`/admin/services/${bookingForm.data.service_type}/bookings`, {
            preserveScroll: true,
            onSuccess: () => {
                setCreateBookingOpen(false);
                bookingForm.reset('customer_name', 'customer_phone', 'customer_email', 'admin_notes');
            },
        });
    };

    const handleItemSubmit = (e) => {
        e.preventDefault();
        itemForm.post(`/admin/services/${itemForm.data.service_type}/items`, {
            preserveScroll: true,
            onSuccess: () => {
                setCreateItemOpen(false);
                itemForm.reset('name', 'short_description');
            },
        });
    };

    return (
        <AdminLayout title="Stays & Experiences">
            <Head title="Stays & Experiences - GK WhizWheel Admin" />

            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 1.5, mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                    <Typography variant="h5" component="h1" fontWeight={800} sx={{ letterSpacing: '-0.02em' }}>
                        Stays &amp; Experiences
                    </Typography>
                    <Chip
                        label={`${service_bookings.length}`}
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
                        Add Package
                    </Button>
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => setCreateBookingOpen(true)}
                        sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
                    >
                        New Booking
                    </Button>
                </Stack>
            </Box>

            {/* Service Filter Pills */}
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                <Chip
                    label="All Services"
                    clickable
                    color={selectedService === 'all' ? 'primary' : 'default'}
                    variant={selectedService === 'all' ? 'filled' : 'outlined'}
                    onClick={() => setSelectedService('all')}
                    sx={{ fontWeight: 700 }}
                />
                {allowed_services.map((slug) => (
                    <Chip
                        key={slug}
                        label={SERVICE_LABELS[slug] || slug}
                        clickable
                        color={selectedService === slug ? 'primary' : 'default'}
                        variant={selectedService === slug ? 'filled' : 'outlined'}
                        onClick={() => setSelectedService(slug)}
                        sx={{ fontWeight: 700 }}
                    />
                ))}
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
                    Bookings ({filteredBookings.length})
                </button>
                <button
                    type="button"
                    onClick={() => setTab('packages')}
                    className={`min-h-[42px] px-2.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                        tab === 'packages'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300'
                    }`}
                >
                    Packages ({filteredItems.length})
                </button>
            </div>

            <Paper elevation={0} sx={{ display: { xs: 'none', md: 'block' }, mb: 3, borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'transparent' }}>
                <Tabs
                    value={tab}
                    onChange={(_, val) => setTab(val)}
                    sx={{ '& .MuiTab-root': { textTransform: 'none', fontWeight: 700, fontSize: '0.9rem' } }}
                >
                    <Tab value="bookings" label={`Bookings & Enquiries (${filteredBookings.length})`} />
                    <Tab value="packages" label={`Packages & Pricing (${filteredItems.length})`} />
                </Tabs>
            </Paper>

            {tab === 'bookings' && (
                <Stack spacing={3}>
                    <Card variant="outlined" sx={{ borderRadius: 3 }}>
                        <CardContent>
                            <Typography variant="h6" fontWeight={800} sx={{ mb: 2 }}>
                                Service Bookings
                            </Typography>
                            <div className="md:hidden space-y-2.5">
                                {filteredBookings.map((b) => (
                                    <div key={b.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900/40">
                                        <div className="flex items-start justify-between gap-2 mb-1.5">
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    <p className="text-sm font-extrabold text-slate-900 dark:text-white">{b.booking_number}</p>
                                                    <Chip label={SERVICE_LABELS[b.service_type] || b.service_type} size="small" variant="outlined" sx={{ height: 20, fontSize: '0.68rem' }} />
                                                </div>
                                                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mt-0.5 truncate">{b.customer_name}</p>
                                                {b.customer_phone && <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{b.customer_phone}</p>}
                                            </div>
                                            <Chip label={String(b.status).replaceAll('_', ' ')} size="small" sx={{ textTransform: 'capitalize', fontWeight: 700, flexShrink: 0 }} />
                                        </div>
                                        <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                                            {b.service_item_name || 'Custom'} · {b.store_name || '—'}
                                        </p>
                                        {b.start_datetime && (
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{b.start_datetime}</p>
                                        )}
                                        <div className="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-700/60">
                                            <span className="text-sm font-extrabold tabular-nums text-slate-900 dark:text-white">
                                                ₹{Number(b.total_amount || 0).toLocaleString('en-IN')}
                                            </span>
                                            <Button component={Link} href={`/admin/services/${b.service_type}/bookings/${b.id}`} size="small" variant="outlined" sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}>
                                                View
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                                {filteredBookings.length === 0 && (
                                    <p className="text-center text-sm text-slate-500 py-4">No bookings found for the selected filter.</p>
                                )}
                            </div>
                            <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}>
                                <Table size="small">
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>Booking Ref</TableCell>
                                            <TableCell>Service</TableCell>
                                            <TableCell>Customer</TableCell>
                                            <TableCell>Package / Hub</TableCell>
                                            <TableCell>Schedule</TableCell>
                                            <TableCell>Status</TableCell>
                                            <TableCell align="right">Total</TableCell>
                                            <TableCell align="right">Action</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {filteredBookings.map((b) => (
                                            <TableRow key={b.id} hover>
                                                <TableCell sx={{ fontWeight: 700 }}>{b.booking_number}</TableCell>
                                                <TableCell>
                                                    <Chip label={SERVICE_LABELS[b.service_type] || b.service_type} size="small" variant="outlined" />
                                                </TableCell>
                                                <TableCell>
                                                    <Typography variant="body2" fontWeight={600}>{b.customer_name}</Typography>
                                                    <Typography variant="caption" color="text.secondary">{b.customer_phone}</Typography>
                                                </TableCell>
                                                <TableCell>
                                                    <Typography variant="body2">{b.service_item_name || 'Custom'}</Typography>
                                                    <Typography variant="caption" color="text.secondary">{b.store_name || '—'}</Typography>
                                                </TableCell>
                                                <TableCell>
                                                    <Typography variant="caption">{b.start_datetime || '—'}</Typography>
                                                </TableCell>
                                                <TableCell>
                                                    <Chip label={String(b.status).replaceAll('_', ' ')} size="small" sx={{ textTransform: 'capitalize', fontWeight: 700 }} />
                                                </TableCell>
                                                <TableCell align="right" sx={{ fontWeight: 700 }}>
                                                    ₹{Number(b.total_amount || 0).toLocaleString('en-IN')}
                                                </TableCell>
                                                <TableCell align="right">
                                                    <Button component={Link} href={`/admin/services/${b.service_type}/bookings/${b.id}`} size="small" sx={{ textTransform: 'none', fontWeight: 700 }}>
                                                        View
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        {filteredBookings.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={8} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                                                    No bookings found for the selected filter.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </CardContent>
                    </Card>

                    <ServiceEnquiriesIndex {...enquiries_props} embedded />
                </Stack>
            )}

            {tab === 'packages' && (
                <Card variant="outlined" sx={{ borderRadius: 3 }}>
                    <CardContent>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                            <Typography variant="h6" fontWeight={800}>
                                Packages &amp; Offerings ({filteredItems.length})
                            </Typography>
                            <Button component={Link} href="/admin/services/categories" size="small" variant="outlined" sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}>
                                Manage Categories
                            </Button>
                        </Box>
                        <div className="md:hidden space-y-2.5">
                            {filteredItems.map((item) => (
                                <div key={item.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700/80">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{item.name}</p>
                                            <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                                                <Chip label={SERVICE_LABELS[item.service_type] || item.service_type} size="small" variant="outlined" sx={{ height: 20, fontSize: '0.68rem' }} />
                                                <span className="text-xs text-slate-500 dark:text-slate-400">{item.store_name || '—'}</span>
                                            </div>
                                        </div>
                                        <Chip label={item.status} size="small" color={item.status === 'available' ? 'success' : 'default'} />
                                    </div>
                                    <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-slate-200/80 dark:border-slate-700/60">
                                        <span className="text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200">
                                            ₹{Number(item.price_base).toLocaleString('en-IN')} {item.rate_unit ? `/ ${item.rate_unit}` : ''}
                                        </span>
                                        <Button component={Link} href={`/admin/services/${item.service_type}/items/${item.id}/edit`} size="small" variant="outlined" sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}>
                                            Edit
                                        </Button>
                                    </div>
                                </div>
                            ))}
                            {filteredItems.length === 0 && (
                                <p className="text-center text-sm text-slate-500 py-4">No packages configured for this vertical yet.</p>
                            )}
                        </div>
                        <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}>
                            <Table size="small">
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Package Name</TableCell>
                                        <TableCell>Vertical</TableCell>
                                        <TableCell>Branch</TableCell>
                                        <TableCell>Base Price</TableCell>
                                        <TableCell>Status</TableCell>
                                        <TableCell align="right">Edit</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {filteredItems.map((item) => (
                                        <TableRow key={item.id} hover>
                                            <TableCell sx={{ fontWeight: 700 }}>{item.name}</TableCell>
                                            <TableCell><Chip label={SERVICE_LABELS[item.service_type] || item.service_type} size="small" variant="outlined" /></TableCell>
                                            <TableCell>{item.store_name || '—'}</TableCell>
                                            <TableCell>₹{Number(item.price_base).toLocaleString('en-IN')} {item.rate_unit ? `/ ${item.rate_unit}` : ''}</TableCell>
                                            <TableCell><Chip label={item.status} size="small" color={item.status === 'available' ? 'success' : 'default'} /></TableCell>
                                            <TableCell align="right">
                                                <Button component={Link} href={`/admin/services/${item.service_type}/items/${item.id}/edit`} size="small" sx={{ textTransform: 'none', fontWeight: 700 }}>
                                                    Edit
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {filteredItems.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                                                No packages configured for this vertical yet.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </CardContent>
                </Card>
            )}

            {/* Slide-over Drawer: + New Booking */}
            <Drawer
                anchor="right"
                open={createBookingOpen}
                onClose={() => setCreateBookingOpen(false)}
                PaperProps={{ sx: { width: { xs: '100%', sm: 460 }, p: 3, overflowX: 'hidden' } }}
            >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h6" fontWeight={800}>New Experience / Stay Booking</Typography>
                    <IconButton onClick={() => setCreateBookingOpen(false)} size="small"><CloseIcon /></IconButton>
                </Box>
                <Divider sx={{ mb: 2.5 }} />
                {Object.keys(bookingForm.errors).length > 0 && (
                    <Alert severity="error" sx={{ mb: 2 }}>{Object.values(bookingForm.errors)[0]}</Alert>
                )}
                <Box component="form" onSubmit={handleBookingSubmit}>
                    <Stack spacing={2}>
                        <TextField select label="Service Vertical" size="small" fullWidth required value={bookingForm.data.service_type} onChange={(e) => bookingForm.setData('service_type', e.target.value)}>
                            {allowed_services.map((slug) => <MenuItem key={slug} value={slug}>{SERVICE_LABELS[slug] || slug}</MenuItem>)}
                        </TextField>
                        <TextField select label="Branch Hub" size="small" fullWidth required value={bookingForm.data.store_id} onChange={(e) => bookingForm.setData('store_id', e.target.value)}>
                            {stores.map((s) => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
                        </TextField>
                        <TextField select label="Package / Offering" size="small" fullWidth value={bookingForm.data.service_item_id} onChange={(e) => bookingForm.setData('service_item_id', e.target.value)}>
                            <MenuItem value="">Custom Package</MenuItem>
                            {service_items.filter((i) => i.service_type === bookingForm.data.service_type).map((item) => (
                                <MenuItem key={item.id} value={item.id}>{item.name} (₹{item.price_base})</MenuItem>
                            ))}
                        </TextField>
                        <TextField label="Customer Name" size="small" fullWidth required value={bookingForm.data.customer_name} onChange={(e) => bookingForm.setData('customer_name', e.target.value)} />
                        <TextField label="Customer Phone (10 digits)" size="small" fullWidth required value={bookingForm.data.customer_phone} onChange={(e) => bookingForm.setData('customer_phone', e.target.value)} />
                        <Grid container spacing={1.5}>
                            <Grid size={{ xs: 6 }}>
                                <TextField label="Start Date/Time" type="datetime-local" size="small" fullWidth InputLabelProps={{ shrink: true }} value={bookingForm.data.start_datetime} onChange={(e) => bookingForm.setData('start_datetime', e.target.value)} required />
                            </Grid>
                            <Grid size={{ xs: 6 }}>
                                <TextField label="End Date/Time" type="datetime-local" size="small" fullWidth InputLabelProps={{ shrink: true }} value={bookingForm.data.end_datetime} onChange={(e) => bookingForm.setData('end_datetime', e.target.value)} required />
                            </Grid>
                        </Grid>
                        <Grid container spacing={1.5}>
                            <Grid size={{ xs: 6 }}>
                                <TextField label="Guests / Units" type="number" size="small" fullWidth inputProps={{ min: 1 }} value={bookingForm.data.quantity} onChange={(e) => bookingForm.setData('quantity', Number(e.target.value) || 1)} required />
                            </Grid>
                            <Grid size={{ xs: 6 }}>
                                <TextField label="Base Amount (₹)" type="number" size="small" fullWidth inputProps={{ min: 0 }} value={bookingForm.data.base_amount} onChange={(e) => bookingForm.setData('base_amount', Number(e.target.value) || 0)} required />
                            </Grid>
                        </Grid>
                        <Button type="submit" variant="contained" size="large" disabled={bookingForm.processing} sx={{ borderRadius: 2, fontWeight: 700, textTransform: 'none' }}>
                            {bookingForm.processing ? 'Saving...' : 'Create Offline Booking'}
                        </Button>
                    </Stack>
                </Box>
            </Drawer>

            {/* Slide-over Drawer: + Add Package */}
            <Drawer
                anchor="right"
                open={createItemOpen}
                onClose={() => setCreateItemOpen(false)}
                PaperProps={{ sx: { width: { xs: '100%', sm: 440 }, p: 3, overflowX: 'hidden' } }}
            >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h6" fontWeight={800}>Add Experience / Stay Package</Typography>
                    <IconButton onClick={() => setCreateItemOpen(false)} size="small"><CloseIcon /></IconButton>
                </Box>
                <Divider sx={{ mb: 2.5 }} />
                {Object.keys(itemForm.errors).length > 0 && (
                    <Alert severity="error" sx={{ mb: 2 }}>{Object.values(itemForm.errors)[0]}</Alert>
                )}
                <Box component="form" onSubmit={handleItemSubmit}>
                    <Stack spacing={2}>
                        <TextField select label="Service Vertical" size="small" fullWidth required value={itemForm.data.service_type} onChange={(e) => itemForm.setData('service_type', e.target.value)}>
                            {allowed_services.map((slug) => <MenuItem key={slug} value={slug}>{SERVICE_LABELS[slug] || slug}</MenuItem>)}
                        </TextField>
                        <TextField label="Package / Room Name" size="small" fullWidth required value={itemForm.data.name} onChange={(e) => itemForm.setData('name', e.target.value)} />
                        <TextField select label="Branch Hub" size="small" fullWidth required value={itemForm.data.store_id} onChange={(e) => itemForm.setData('store_id', e.target.value)}>
                            {stores.map((s) => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
                        </TextField>
                        <Grid container spacing={1.5}>
                            <Grid size={{ xs: 6 }}>
                                <TextField label="Base Price (₹)" type="number" size="small" fullWidth required value={itemForm.data.price_base} onChange={(e) => itemForm.setData('price_base', Number(e.target.value) || 0)} />
                            </Grid>
                            <Grid size={{ xs: 6 }}>
                                <TextField label="Capacity" type="number" size="small" fullWidth required value={itemForm.data.capacity} onChange={(e) => itemForm.setData('capacity', Number(e.target.value) || 1)} />
                            </Grid>
                        </Grid>
                        <TextField label="Short Description" size="small" fullWidth multiline rows={2} value={itemForm.data.short_description} onChange={(e) => itemForm.setData('short_description', e.target.value)} />
                        <Button type="submit" variant="contained" size="large" disabled={itemForm.processing} sx={{ borderRadius: 2, fontWeight: 700, textTransform: 'none' }}>
                            {itemForm.processing ? 'Saving...' : 'Save Package'}
                        </Button>
                    </Stack>
                </Box>
            </Drawer>
        </AdminLayout>
    );
}
