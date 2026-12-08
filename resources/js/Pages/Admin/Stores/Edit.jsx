import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';
import MapPicker from '../../../Components/MapPicker';
import {
    Box,
    Typography,
    Grid,
    Button,
    TextField,
    MenuItem,
    Paper,
    Stack,
    Divider,
    Alert,
    CircularProgress,
    Chip,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveIcon from '@mui/icons-material/Save';
import PlaceIcon from '@mui/icons-material/Place';
import StorefrontIcon from '@mui/icons-material/Storefront';

export default function StoresEdit({
    store = {},
    statuses = [],
}) {
    const { data, setData, post, processing, errors } = useForm({
        _method: 'put',
        name: store.name || '',
        address_line: store.address_line || '',
        city: store.city || '',
        state: store.state || '',
        pincode: store.pincode || '',
        latitude: store.latitude || 12.9716,
        longitude: store.longitude || 77.5946,
        phone: store.phone || '',
        google_maps_url: store.google_maps_url || '',
        google_review_url: store.google_review_url || '',
        multi_day_discount_percent: store.multi_day_discount_percent ?? 0,
        multi_day_7plus_discount_percent: store.multi_day_7plus_discount_percent ?? 0,
        weekend_surge_percent: store.weekend_surge_percent ?? 0,
        status: store.status || 'active',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        post(`/admin/stores/${store.id}`);
    };

    const handleMapCoordinatesChange = ({ latitude, longitude }) => {
        setData((prev) => ({
            ...prev,
            latitude,
            longitude,
            google_maps_url: prev.google_maps_url ? prev.google_maps_url : `https://www.google.com/maps?q=${latitude},${longitude}`,
        }));
    };

    return (
        <AdminLayout title={`Edit Store: ${store.name}`}>
            <Head title={`Edit Store ${store.name} - Admin`} />

            {/* Top Bar */}
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                <Button
                    component={Link}
                    href="/admin/stores"
                    startIcon={<ArrowBackIcon />}
                    sx={{ mr: 2, textTransform: 'none' }}
                >
                    Back to Store Hubs
                </Button>
            </Box>

            <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box>
                    <Typography variant="h4" component="h1" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>
                        Edit Store Hub: {store.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        Update hub address, contact number, or adjust pin location on the OpenStreetMap canvas.
                    </Typography>
                </Box>
                <Chip
                    label={store.status === 'active' ? 'Active Hub' : 'Inactive Hub'}
                    color={store.status === 'active' ? 'success' : 'default'}
                    sx={{ fontWeight: 700 }}
                />
            </Box>

            {Object.keys(errors).length > 0 && (
                <Alert severity="error" sx={{ mb: 3 }}>
                    Please correct the errors in the form below.
                </Alert>
            )}

            <Box component="form" onSubmit={handleSubmit} noValidate>
                <Grid container spacing={3}>
                    {/* Left Column: Hub Information */}
                    <Grid size={{ xs: 12, md: 6 }}>
                        <Paper sx={{ p: 3, borderRadius: 3, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', mb: 3 }}>
                            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
                                <StorefrontIcon color="primary" />
                                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                                    Hub Location Details
                                </Typography>
                            </Stack>
                            <Divider sx={{ mb: 3 }} />

                            <Grid container spacing={2}>
                                <Grid size={{ xs: 12 }}>
                                    <TextField
                                        required
                                        fullWidth
                                        label="Store Hub Name"
                                        value={data.name}
                                        onChange={(e) => setData('name', e.target.value)}
                                        error={Boolean(errors.name)}
                                        helperText={errors.name}
                                    />
                                </Grid>

                                <Grid size={{ xs: 12 }}>
                                    <TextField
                                        required
                                        fullWidth
                                        multiline
                                        rows={2}
                                        label="Full Address Line"
                                        value={data.address_line}
                                        onChange={(e) => setData('address_line', e.target.value)}
                                        error={Boolean(errors.address_line)}
                                        helperText={errors.address_line}
                                    />
                                </Grid>

                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        required
                                        fullWidth
                                        label="City"
                                        value={data.city}
                                        onChange={(e) => setData('city', e.target.value)}
                                        error={Boolean(errors.city)}
                                        helperText={errors.city}
                                    />
                                </Grid>

                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        required
                                        fullWidth
                                        label="State"
                                        value={data.state}
                                        onChange={(e) => setData('state', e.target.value)}
                                        error={Boolean(errors.state)}
                                        helperText={errors.state}
                                    />
                                </Grid>

                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        required
                                        fullWidth
                                        label="Pincode"
                                        value={data.pincode}
                                        onChange={(e) => setData('pincode', e.target.value)}
                                        error={Boolean(errors.pincode)}
                                        helperText={errors.pincode}
                                    />
                                </Grid>

                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        fullWidth
                                        label="Hub Phone Number"
                                        value={data.phone}
                                        onChange={(e) => setData('phone', e.target.value)}
                                        error={Boolean(errors.phone)}
                                        helperText={errors.phone}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12 }}><TextField fullWidth label="Official Google Maps URL" value={data.google_maps_url}
                                    onChange={(e) => setData('google_maps_url', e.target.value)}
                                    helperText={errors.google_maps_url || 'Paste the official branch Google Maps share link.'}
                                    error={Boolean(errors.google_maps_url)} /></Grid>
                                <Grid size={{ xs: 12 }}><TextField fullWidth label="Google Business Profile Review URL" value={data.google_review_url}
                                    onChange={(e) => setData('google_review_url', e.target.value)}
                                    helperText={errors.google_review_url || 'Direct Google Review link (e.g. https://g.page/r/.../review) sent after bike return.'}
                                    error={Boolean(errors.google_review_url)} /></Grid>
                                <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth type="number" label="Multi-Day Discount % (>= 3 days)" value={data.multi_day_discount_percent}
                                    onChange={(e) => setData('multi_day_discount_percent', e.target.value)}
                                    inputProps={{ min: 0, max: 50, step: 0.5 }}
                                    helperText={errors.multi_day_discount_percent || 'Optional % off for 3–6 day rentals (0% = disabled).'}
                                    error={Boolean(errors.multi_day_discount_percent)} /></Grid>
                                <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth type="number" label="Extended Multi-Day % (>= 7 days)" value={data.multi_day_7plus_discount_percent}
                                    onChange={(e) => setData('multi_day_7plus_discount_percent', e.target.value)}
                                    inputProps={{ min: 0, max: 50, step: 0.5 }}
                                    helperText={errors.multi_day_7plus_discount_percent || 'Optional % off for 7+ day rentals (e.g. 18%).'}
                                    error={Boolean(errors.multi_day_7plus_discount_percent)} /></Grid>
                                <Grid size={{ xs: 12, sm: 6 }}><TextField fullWidth type="number" label="Peak Weekend Surge % (Fri–Sun)" value={data.weekend_surge_percent}
                                    onChange={(e) => setData('weekend_surge_percent', e.target.value)}
                                    inputProps={{ min: 0, max: 50, step: 0.5 }}
                                    helperText={errors.weekend_surge_percent || 'Optional % surge on Fri–Sun (0% = disabled).'}
                                    error={Boolean(errors.weekend_surge_percent)} /></Grid>


                                <Grid size={{ xs: 12 }}>
                                    <TextField
                                        select
                                        fullWidth
                                        label="Operational Status"
                                        value={data.status}
                                        onChange={(e) => setData('status', e.target.value)}
                                        error={Boolean(errors.status)}
                                        helperText={errors.status}
                                    >
                                        {statuses.map((s) => (
                                            <MenuItem key={s.value} value={s.value}>
                                                {s.label}
                                            </MenuItem>
                                        ))}
                                    </TextField>
                                </Grid>
                            </Grid>
                        </Paper>
                    </Grid>

                    {/* Right Column: Google Maps Interactive GPS Picker */}
                    <Grid size={{ xs: 12, md: 6 }}>
                        <Paper sx={{ p: 3, borderRadius: 3, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', mb: 3 }}>
                            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
                                <PlaceIcon sx={{ color: '#EA4335' }} />
                                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                                    Google Maps GPS Pinpoint
                                </Typography>
                            </Stack>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                                Move the marker pin or click anywhere on Google Maps to update the hub coordinates.
                            </Typography>
                            <Divider sx={{ mb: 2 }} />

                            {/* Map Picker Component */}
                            <MapPicker
                                latitude={data.latitude}
                                longitude={data.longitude}
                                onChange={handleMapCoordinatesChange}
                                height="380px"
                            />

                            {/* Numeric Coordinates Sync */}
                            <Grid container spacing={2} sx={{ mt: 1 }}>
                                <Grid size={{ xs: 6 }}>
                                    <TextField
                                        required
                                        fullWidth
                                        type="number"
                                        label="Latitude"
                                        value={data.latitude}
                                        onChange={(e) => setData('latitude', Number(e.target.value))}
                                        inputProps={{ step: '0.000001', min: '-90', max: '90' }}
                                        error={Boolean(errors.latitude)}
                                        helperText={errors.latitude}
                                    />
                                </Grid>
                                <Grid size={{ xs: 6 }}>
                                    <TextField
                                        required
                                        fullWidth
                                        type="number"
                                        label="Longitude"
                                        value={data.longitude}
                                        onChange={(e) => setData('longitude', Number(e.target.value))}
                                        inputProps={{ step: '0.000001', min: '-180', max: '180' }}
                                        error={Boolean(errors.longitude)}
                                        helperText={errors.longitude}
                                    />
                                </Grid>
                            </Grid>
                        </Paper>
                    </Grid>

                    {/* Submit Bar */}
                    <Grid size={{ xs: 12 }}>
                        <Paper sx={{ p: 2, borderRadius: 3, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper', display: 'flex', flexDirection: { xs: 'column-reverse', sm: 'row' }, justifyContent: 'flex-end', gap: 1.5 }}>
                            <Button component={Link} href="/admin/stores" sx={{ textTransform: 'none', width: { xs: '100%', sm: 'auto' } }}>
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                variant="contained"
                                disabled={processing}
                                startIcon={processing ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
                                sx={{ textTransform: 'none', borderRadius: 2, px: 3.5, fontWeight: 700, width: { xs: '100%', sm: 'auto' } }}
                            >
                                Update Store Hub
                            </Button>
                        </Paper>
                    </Grid>
                </Grid>
            </Box>
        </AdminLayout>
    );
}
