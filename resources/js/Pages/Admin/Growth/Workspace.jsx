import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';
import CouponsIndex from '../Coupons/Index';
import {
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    InputAdornment,
    Paper,
    Rating,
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
import SearchIcon from '@mui/icons-material/Search';

export default function GrowthWorkspace({
    active_tab = 'customers',
    filters = {},
    customers = [],
    coupons_props = {},
    reviews = [],
}) {
    const [tab, setTab] = useState(['customers', 'coupons', 'reviews'].includes(active_tab) ? active_tab : 'customers');
    const [search, setSearch] = useState(filters.search || '');

    const handleSearch = (e) => {
        e.preventDefault();
        router.get('/admin/growth', { tab: 'customers', search }, { preserveState: true });
    };

    const handleVerifyKyc = (kycId) => {
        if (!kycId) return;
        router.post(`/admin/kyc-documents/${kycId}/verify`, {}, { preserveScroll: true });
    };

    return (
        <AdminLayout title="Customers & Promos">
            <Head title="Customers & Promos - GK WhizWheel Admin" />

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 2 }}>
                <Typography variant="h5" component="h1" fontWeight={800} sx={{ letterSpacing: '-0.02em' }}>
                    Customers &amp; Promos
                </Typography>
                <Chip
                    label={`${customers.length}`}
                    size="small"
                    sx={{ fontWeight: 800, height: 22, fontSize: '0.72rem', fontVariantNumeric: 'tabular-nums' }}
                />
            </Box>

            <Paper elevation={0} sx={{ mb: 3, borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'transparent' }}>
                <Tabs
                    value={tab}
                    onChange={(_, val) => setTab(val)}
                    sx={{ '& .MuiTab-root': { textTransform: 'none', fontWeight: 700, fontSize: '0.9rem' } }}
                >
                    <Tab value="customers" label={`Customers (${customers.length})`} />
                    <Tab value="coupons" label={`Coupons (${coupons_props?.coupons?.length || 0})`} />
                    <Tab value="reviews" label={`Reviews (${reviews.length})`} />
                </Tabs>
            </Paper>

            {tab === 'customers' && (
                <Card variant="outlined" sx={{ borderRadius: 3 }}>
                    <CardContent>
                        <Box component="form" onSubmit={handleSearch} sx={{ display: 'flex', gap: 1.5, mb: 2.5, maxWidth: 480 }}>
                            <TextField
                                size="small"
                                fullWidth
                                placeholder="Search by name, phone, or email..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <SearchIcon fontSize="small" />
                                        </InputAdornment>
                                    ),
                                }}
                            />
                            <Button type="submit" variant="contained" sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}>
                                Search
                            </Button>
                        </Box>

                        <TableContainer>
                            <Table size="small">
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Customer</TableCell>
                                        <TableCell>Phone / Email</TableCell>
                                        <TableCell>Bookings</TableCell>
                                        <TableCell>KYC Status</TableCell>
                                        <TableCell>Joined</TableCell>
                                        <TableCell align="right">Actions</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {customers.map((c) => (
                                        <TableRow key={c.id} hover>
                                            <TableCell sx={{ fontWeight: 700 }}>{c.name}</TableCell>
                                            <TableCell>
                                                <Typography variant="body2">{c.phone || '—'}</Typography>
                                                <Typography variant="caption" color="text.secondary">{c.email}</Typography>
                                            </TableCell>
                                            <TableCell>
                                                <Chip label={`${c.bookings_count} rides`} size="small" variant="outlined" />
                                            </TableCell>
                                            <TableCell>
                                                <Chip
                                                    label={String(c.kyc_status).toUpperCase()}
                                                    size="small"
                                                    color={c.kyc_status === 'verified' ? 'success' : c.kyc_status === 'pending' ? 'warning' : 'default'}
                                                    sx={{ fontWeight: 700 }}
                                                />
                                            </TableCell>
                                            <TableCell>{c.created_at || '—'}</TableCell>
                                            <TableCell align="right">
                                                <Stack direction="row" spacing={1} justifyContent="flex-end">
                                                    {c.latest_kyc_id && c.kyc_status !== 'verified' && (
                                                        <Button size="small" variant="outlined" color="success" onClick={() => handleVerifyKyc(c.latest_kyc_id)} sx={{ textTransform: 'none', fontWeight: 700 }}>
                                                            Verify KYC
                                                        </Button>
                                                    )}
                                                    <Button
                                                        size="small"
                                                        onClick={() => router.get('/admin/bookings', { search: c.phone || c.email })}
                                                        sx={{ textTransform: 'none', fontWeight: 700 }}
                                                    >
                                                        Bookings
                                                    </Button>
                                                </Stack>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {customers.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                                                No matching customers found.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </CardContent>
                </Card>
            )}

            {tab === 'coupons' && (
                <CouponsIndex {...coupons_props} embedded />
            )}

            {tab === 'reviews' && (
                <Card variant="outlined" sx={{ borderRadius: 3 }}>
                    <CardContent>
                        <Typography variant="h6" fontWeight={800} sx={{ mb: 2 }}>
                            Customer Ratings &amp; Reviews
                        </Typography>
                        <TableContainer>
                            <Table size="small">
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Customer</TableCell>
                                        <TableCell>Vehicle</TableCell>
                                        <TableCell>Rating</TableCell>
                                        <TableCell>Comment</TableCell>
                                        <TableCell>Visibility</TableCell>
                                        <TableCell>Date</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {reviews.map((r) => (
                                        <TableRow key={r.id} hover>
                                            <TableCell sx={{ fontWeight: 700 }}>{r.customer_name}</TableCell>
                                            <TableCell>
                                                <Typography variant="body2">{r.bike_name}</Typography>
                                                <Typography variant="caption" color="text.secondary">{r.bike_registration || '—'}</Typography>
                                            </TableCell>
                                            <TableCell>
                                                <Rating value={r.rating} readOnly size="small" />
                                            </TableCell>
                                            <TableCell sx={{ maxWidth: 360 }}>{r.comment || '—'}</TableCell>
                                            <TableCell>
                                                <Chip label={r.is_visible ? 'Public' : 'Hidden'} size="small" color={r.is_visible ? 'success' : 'default'} />
                                            </TableCell>
                                            <TableCell>{r.created_at || '—'}</TableCell>
                                        </TableRow>
                                    ))}
                                    {reviews.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                                                No customer reviews submitted yet.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </CardContent>
                </Card>
            )}
        </AdminLayout>
    );
}
