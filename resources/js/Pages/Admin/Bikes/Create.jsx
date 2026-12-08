import React, { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';
import { compressImageFile } from '@/utils/imageCompressor';
import { BIKE_GST_SLABS } from '@/utils/gstCalculator';
import {
    Box,
    Typography,
    Grid,
    Card,
    CardContent,
    Button,
    TextField,
    MenuItem,
    Paper,
    Stack,
    Divider,
    Alert,
    CircularProgress,
    InputAdornment,
    IconButton,
    Chip,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import BadgeIcon from '@mui/icons-material/Badge';
import SecurityIcon from '@mui/icons-material/Security';
import Co2Icon from '@mui/icons-material/Co2';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';

export default function BikesCreate({
    categories = [],
    bike_models = [],
    stores = [],
    fuel_types = [],
    transmissions = [],
    statuses = [],
}) {
    const { data, setData, post, processing, errors } = useForm({
        bike_model_id: '',
        brand: '',
        model_name: '',
        registration_number: '',
        category_id: categories[0]?.id || '',
        home_store_id: stores[0]?.id || '',
        current_store_id: stores[0]?.id || '',
        fuel_type: fuel_types[0]?.value || 'petrol',
        sac_code: '997311',
        gst_rate: '18.00',
        transmission: transmissions[0]?.value || 'manual',
        odometer_reading: 0,
        insurance_expiry: '',
        puc_expiry: '',
        last_service_km: '',
        next_service_km: '',
        base_daily_rate_override: '',
        deposit_amount_override: '',
        status: 'available',
        next_service_due_date: '',
        primary_image: null,
        // Documents array: RC, Insurance, Emission
        documents: [
            { document_type: 'rc', file: null, expiry_date: '' },
            { document_type: 'insurance', file: null, expiry_date: '' },
            { document_type: 'emission_certificate', file: null, expiry_date: '' },
        ],
    });

    const [imagePreview, setImagePreview] = useState(null);
    const [isDragging, setIsDragging] = useState(false);

    const selectedModel = bike_models.find((model) => String(model.id) === String(data.bike_model_id));
    const handleModelSelection = (id) => {
        const model = bike_models.find((item) => String(item.id) === String(id));
        if (model) {
            setData((previous) => ({
                ...previous, bike_model_id: model.id, category_id: model.category_id,
                brand: model.brand, model_name: model.name,
                fuel_type: model.fuel_type, transmission: model.transmission,
            }));
        } else {
            setData('bike_model_id', '');
        }
    };

    const [imageCompressionNote, setImageCompressionNote] = useState(null);

    const handlePrimaryImageChange = async (file) => {
        if (!file) return;
        const res = await compressImageFile(file);
        setData('primary_image', res.file);
        setImagePreview(URL.createObjectURL(res.file));
        setImageCompressionNote(res.optimized ? res.label : null);
    };

    const handleRemovePrimaryImage = () => {
        setData('primary_image', null);
        setImagePreview(null);
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file && file.type.startsWith('image/')) {
            handlePrimaryImageChange(file);
        }
    };

    const handleDocFileChange = async (index, file) => {
        if (!file) return;
        const res = await compressImageFile(file);
        const newDocs = [...data.documents];
        newDocs[index].file = res.file;
        setData('documents', newDocs);
    };

    const handleDocExpiryChange = (index, date) => {
        const newDocs = [...data.documents];
        newDocs[index].expiry_date = date;
        setData('documents', newDocs);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/admin/bikes', {
            forceFormData: true,
        });
    };

    const docLabels = [
        { title: 'Registration Certificate (RC)', type: 'rc', icon: <BadgeIcon sx={{ color: 'primary.main' }} /> },
        { title: 'Vehicle Insurance Policy', type: 'insurance', icon: <SecurityIcon sx={{ color: 'secondary.main' }} /> },
        { title: 'Emission Certificate (PUC)', type: 'emission_certificate', icon: <Co2Icon sx={{ color: 'success.main' }} /> },
    ];

    return (
        <AdminLayout title="Add New Bike to Fleet">
            <Head title="Add New Bike - GkWhizWheel Admin" />

            {/* Header */}
            <Box sx={{ mb: 2.5, display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between', gap: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                    <Button
                        component={Link}
                        href="/admin/bikes"
                        startIcon={<ArrowBackIcon />}
                        sx={{ textTransform: 'none', color: 'text.secondary' }}
                    >
                        Fleet Inventory
                    </Button>
                    <Typography variant="h5" sx={{ fontWeight: 800, fontSize: { xs: '1.25rem', sm: '1.5rem' } }}>
                        Onboard New Bike
                    </Typography>
                </Box>
            </Box>

            {/* Form */}
            <Box component="form" onSubmit={handleSubmit} noValidate>
                <Grid container spacing={3}>
                    {/* Left Column: Vehicle Specs & Hub Assignment */}
                    <Grid size={{ xs: 12, md: 7 }}>
                        {/* 1. Basic Specifications */}
                        <Paper sx={{ p: 3, borderRadius: 3, mb: 3, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
                            <Typography variant="h6" sx={{ fontWeight: 800, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                                <TwoWheelerIcon color="primary" /> Vehicle Specifications
                            </Typography>

                            <TextField select fullWidth size="small" label="Bike model (catalog)" value={data.bike_model_id}
                                onChange={(e) => handleModelSelection(e.target.value)} error={Boolean(errors.bike_model_id)}
                                helperText={errors.bike_model_id || 'Choose a model to autofill specifications. Registration and branch remain unique.'}
                                sx={{ mb: 2 }}>
                                <MenuItem value="">Unlinked / legacy vehicle</MenuItem>
                                {bike_models.map((m) => <MenuItem key={m.id} value={m.id}>{m.brand} {m.name}</MenuItem>)}
                            </TextField>
                            {selectedModel && <Alert severity="info" sx={{ mb: 2 }}>
                                Specifications are inherited from the catalog model. Each bike still needs its own registration and branch.
                            </Alert>}
                            <Grid container spacing={2}>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        required
                                        fullWidth
                                        size="small"
                                        label="Brand / Make"
                                        placeholder="e.g. Royal Enfield, Ather, Honda"
                                        value={data.brand}
                                        disabled={Boolean(selectedModel)}
                                        onChange={(e) => setData('brand', e.target.value)}
                                        error={Boolean(errors.brand)}
                                        helperText={errors.brand}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        required
                                        fullWidth
                                        size="small"
                                        label="Model Name"
                                        placeholder="e.g. Hunter 350, 450X, Activa 6G"
                                        value={data.model_name}
                                        disabled={Boolean(selectedModel)}
                                        onChange={(e) => setData('model_name', e.target.value)}
                                        error={Boolean(errors.model_name)}
                                        helperText={errors.model_name}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        required
                                        fullWidth
                                        size="small"
                                        label="Registration Number"
                                        placeholder="e.g. KA-05-MH-2002"
                                        value={data.registration_number}
                                        onChange={(e) => setData('registration_number', e.target.value.toUpperCase())}
                                        error={Boolean(errors.registration_number)}
                                        helperText={errors.registration_number}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        select
                                        required
                                        fullWidth
                                        size="small"
                                        label="Vehicle Category"
                                        value={data.category_id}
                                        disabled={Boolean(selectedModel)}
                                        onChange={(e) => setData('category_id', e.target.value)}
                                        error={Boolean(errors.category_id)}
                                        helperText={errors.category_id}
                                    >
                                        {categories.map((c) => (
                                            <MenuItem key={c.id} value={c.id}>
                                                {c.name} (Base ₹{c.base_daily_rate}/d)
                                            </MenuItem>
                                        ))}
                                    </TextField>
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        select
                                        required
                                        fullWidth
                                        size="small"
                                        label="Fuel Type"
                                        value={data.fuel_type}
                                        disabled={Boolean(selectedModel)}
                                        onChange={(e) => setData('fuel_type', e.target.value)}
                                    >
                                        {fuel_types.map((f) => (
                                            <MenuItem key={f.value} value={f.value}>{f.label}</MenuItem>
                                        ))}
                                    </TextField>
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        select
                                        required
                                        fullWidth
                                        size="small"
                                        label="Transmission"
                                        value={data.transmission}
                                        disabled={Boolean(selectedModel)}
                                        onChange={(e) => setData('transmission', e.target.value)}
                                    >
                                        {transmissions.map((t) => (
                                            <MenuItem key={t.value} value={t.value}>{t.label}</MenuItem>
                                        ))}
                                    </TextField>
                                </Grid>
                                <Grid size={{ xs: 12 }}>
                                    <TextField
                                        select
                                        required
                                        fullWidth
                                        size="small"
                                        label="GST Slab (SAC 997311)"
                                        value={data.gst_rate}
                                        onChange={(e) => {
                                            setData('gst_rate', e.target.value);
                                            setData('sac_code', '997311');
                                        }}
                                        error={Boolean(errors.gst_rate)}
                                        helperText={errors.gst_rate || 'Inclusive GST extracted from listed tariff under SAC 997311.'}
                                    >
                                        {BIKE_GST_SLABS.map((slab) => (
                                            <MenuItem key={slab.value} value={slab.value}>
                                                {slab.label}
                                            </MenuItem>
                                        ))}
                                    </TextField>
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        type="number"
                                        fullWidth
                                        size="small"
                                        label="Initial Odometer (km)"
                                        value={data.odometer_reading}
                                        onChange={(e) => setData('odometer_reading', e.target.value)}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        select
                                        fullWidth
                                        size="small"
                                        label="Initial Fleet Status"
                                        value={data.status}
                                        onChange={(e) => setData('status', e.target.value)}
                                    >
                                        {statuses.map((s) => (
                                            <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>
                                        ))}
                                    </TextField>
                                </Grid>
                                <Grid size={{ xs: 12, sm: 3 }}>
                                    <TextField
                                        type="date"
                                        fullWidth
                                        size="small"
                                        label="Insurance Expiry"
                                        InputLabelProps={{ shrink: true }}
                                        value={data.insurance_expiry}
                                        onChange={(e) => setData('insurance_expiry', e.target.value)}
                                        error={Boolean(errors.insurance_expiry)}
                                        helperText={errors.insurance_expiry}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 3 }}>
                                    <TextField
                                        type="date"
                                        fullWidth
                                        size="small"
                                        label="PUC Expiry"
                                        InputLabelProps={{ shrink: true }}
                                        value={data.puc_expiry}
                                        onChange={(e) => setData('puc_expiry', e.target.value)}
                                        error={Boolean(errors.puc_expiry)}
                                        helperText={errors.puc_expiry}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 3 }}>
                                    <TextField
                                        type="number"
                                        fullWidth
                                        size="small"
                                        label="Last Service (km)"
                                        value={data.last_service_km}
                                        onChange={(e) => setData('last_service_km', e.target.value)}
                                        error={Boolean(errors.last_service_km)}
                                        helperText={errors.last_service_km}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 3 }}>
                                    <TextField
                                        type="number"
                                        fullWidth
                                        size="small"
                                        label="Next Service Due (km)"
                                        value={data.next_service_km}
                                        onChange={(e) => setData('next_service_km', e.target.value)}
                                        error={Boolean(errors.next_service_km)}
                                        helperText={errors.next_service_km}
                                    />
                                </Grid>
                            </Grid>
                        </Paper>

                        {/* 2. Hub Assignment & Pricing Overrides */}
                        <Paper sx={{ p: 3, borderRadius: 3, mb: 3, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
                            <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>
                                Hub Assignment & Pricing Overrides
                            </Typography>

                            <Grid container spacing={2}>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        select
                                        required
                                        fullWidth
                                        size="small"
                                        label="Home Hub"
                                        value={data.home_store_id}
                                        onChange={(e) => setData('home_store_id', e.target.value)}
                                    >
                                        {stores.map((s) => (
                                            <MenuItem key={s.id} value={s.id}>{s.name} {s.city ? `(${s.city})` : ''}</MenuItem>
                                        ))}
                                    </TextField>
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        select
                                        required
                                        fullWidth
                                        size="small"
                                        label="Current Physical Hub"
                                        value={data.current_store_id}
                                        onChange={(e) => setData('current_store_id', e.target.value)}
                                    >
                                        {stores.map((s) => (
                                            <MenuItem key={s.id} value={s.id}>{s.name} {s.city ? `(${s.city})` : ''}</MenuItem>
                                        ))}
                                    </TextField>
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        type="number"
                                        fullWidth
                                        size="small"
                                        label="Daily Rate Override (Optional ₹)"
                                        placeholder="Leave empty to use category default"
                                        value={data.base_daily_rate_override}
                                        onChange={(e) => setData('base_daily_rate_override', e.target.value)}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        type="number"
                                        fullWidth
                                        size="small"
                                        label="Deposit Override (Optional ₹)"
                                        placeholder="Leave empty to use category default"
                                        value={data.deposit_amount_override}
                                        onChange={(e) => setData('deposit_amount_override', e.target.value)}
                                    />
                                </Grid>
                            </Grid>
                        </Paper>
                    </Grid>

                    {/* Right Column: Photos and Legal Documents */}
                    <Grid size={{ xs: 12, md: 5 }}>
                        {/* Primary Photo Upload */}
                        <Paper sx={{ p: 3, borderRadius: 3, mb: 3, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                                <Box>
                                    <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
                                        Vehicle Primary Photo
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                        Main vehicle showcase photo in customer catalog & mobile app
                                    </Typography>
                                </Box>
                                {imagePreview && (
                                    <Chip
                                        icon={<CheckCircleIcon sx={{ fontSize: '0.9rem !important' }} />}
                                        label="Selected"
                                        color="success"
                                        size="small"
                                        sx={{ height: 22, fontSize: '0.7rem', fontWeight: 700 }}
                                    />
                                )}
                            </Box>

                            {imagePreview ? (
                                <Box sx={{ borderRadius: 3, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
                                    <Box sx={{ position: 'relative', height: 220, bgcolor: 'background.default' }}>
                                        <Box
                                            component="img"
                                            src={imagePreview}
                                            alt="Vehicle preview"
                                            sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                        />
                                        <Box
                                            sx={{
                                                position: 'absolute',
                                                top: 10,
                                                right: 10,
                                                bgcolor: 'rgba(0,0,0,0.65)',
                                                backdropFilter: 'blur(6px)',
                                                borderRadius: 2,
                                                px: 1.2,
                                                py: 0.4,
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 0.5,
                                            }}
                                        >
                                            <Typography variant="caption" sx={{ color: 'common.white', fontWeight: 700, fontSize: '0.72rem' }}>
                                                {data.primary_image?.size
                                                    ? `${(data.primary_image.size / (1024 * 1024)).toFixed(2)} MB`
                                                    : 'Primary Image'}
                                            </Typography>
                                        </Box>
                                    </Box>

                                    {/* Action Bar */}
                                    <Stack
                                        direction="row"
                                        spacing={1.5}
                                        justifyContent="space-between"
                                        alignItems="center"
                                        sx={{ p: 1.8, bgcolor: 'background.default', borderTop: '1px solid', borderColor: 'divider' }}
                                    >
                                        <Box sx={{ minWidth: 0 }}>
                                            <Typography variant="body2" noWrap sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
                                                {data.primary_image?.name || 'Selected vehicle image'}
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                                                Ready to upload on registration
                                            </Typography>
                                        </Box>

                                        <Stack direction="row" spacing={1}>
                                            <Button
                                                component="label"
                                                size="small"
                                                variant="outlined"
                                                startIcon={<EditIcon />}
                                                sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
                                            >
                                                Replace
                                                <input
                                                    type="file"
                                                    hidden
                                                    accept="image/jpeg,image/png,image/webp"
                                                    onChange={(e) => handlePrimaryImageChange(e.target.files?.[0] || null)}
                                                />
                                            </Button>
                                            <Button
                                                size="small"
                                                color="error"
                                                variant="text"
                                                startIcon={<DeleteIcon />}
                                                onClick={handleRemovePrimaryImage}
                                                sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
                                            >
                                                Remove
                                            </Button>
                                        </Stack>
                                        {imageCompressionNote && (
                                            <Typography variant="caption" sx={{ display: 'block', mt: 0.75, fontWeight: 700, color: 'success.main' }}>
                                                {imageCompressionNote}
                                            </Typography>
                                        )}
                                    </Stack>
                                </Box>
                            ) : (
                                <Box
                                    component="label"
                                    onDragOver={handleDragOver}
                                    onDragLeave={handleDragLeave}
                                    onDrop={handleDrop}
                                    sx={{
                                        border: '2px dashed',
                                        borderColor: isDragging ? 'secondary.main' : 'divider',
                                        borderRadius: 3,
                                        p: { xs: 3, sm: 4 },
                                        textAlign: 'center',
                                        bgcolor: isDragging ? 'rgba(245, 158, 11, 0.08)' : 'background.default',
                                        cursor: 'pointer',
                                        display: 'block',
                                        transition: 'all 0.2s ease-in-out',
                                        '&:hover': {
                                            borderColor: 'secondary.main',
                                            bgcolor: 'rgba(245, 158, 11, 0.04)',
                                        },
                                    }}
                                >
                                    <input
                                        type="file"
                                        hidden
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={(e) => handlePrimaryImageChange(e.target.files?.[0] || null)}
                                    />

                                    <Box
                                        sx={{
                                            width: 58,
                                            height: 58,
                                            borderRadius: '50%',
                                            bgcolor: 'rgba(245, 158, 11, 0.12)',
                                            color: 'warning.main',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            mx: 'auto',
                                            mb: 1.8,
                                            boxShadow: '0 2px 8px rgba(245, 158, 11, 0.2)',
                                        }}
                                    >
                                        <CloudUploadIcon sx={{ fontSize: 30 }} />
                                    </Box>

                                    <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 0.5, color: 'text.primary' }}>
                                        Drag & Drop Vehicle Image Here
                                    </Typography>

                                    <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                                        or <Box component="span" sx={{ color: 'secondary.main', fontWeight: 700, textDecoration: 'underline' }}>browse from your device</Box>
                                    </Typography>

                                    <Stack direction="row" spacing={0.8} justifyContent="center" sx={{ mb: 1.5 }}>
                                        <Chip size="small" label="JPG" sx={{ height: 20, fontSize: '0.68rem', fontWeight: 600 }} />
                                        <Chip size="small" label="PNG" sx={{ height: 20, fontSize: '0.68rem', fontWeight: 600 }} />
                                        <Chip size="small" label="WEBP" sx={{ height: 20, fontSize: '0.68rem', fontWeight: 600 }} />
                                        <Chip size="small" label="Max 5MB" color="warning" variant="outlined" sx={{ height: 20, fontSize: '0.68rem', fontWeight: 600 }} />
                                    </Stack>

                                    <Typography variant="caption" sx={{ color: 'text.disabled', display: 'block', fontSize: '0.72rem' }}>
                                        Recommendation: Horizontal photo (16:9 ratio, min. 1200×675 px)
                                    </Typography>
                                </Box>
                            )}

                            {errors.primary_image && (
                                <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
                                    {errors.primary_image}
                                </Alert>
                            )}
                        </Paper>

                        {/* Legal Documents & Expiry Dates */}
                        <Paper sx={{ p: 3, borderRadius: 3, mb: 3, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
                            <Box sx={{ mb: 2 }}>
                                <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
                                    Regulatory Documents
                                </Typography>
                                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                    Upload legal compliance documents with expiry dates for automated tracking & renewal alerts.
                                </Typography>
                            </Box>

                            <Stack spacing={2}>
                                {docLabels.map((item, idx) => {
                                    const hasFile = Boolean(data.documents[idx]?.file);
                                    const fileName = data.documents[idx]?.file?.name;

                                    return (
                                        <Box
                                            key={item.type}
                                            sx={{
                                                p: 2,
                                                borderRadius: 2.5,
                                                bgcolor: 'background.default',
                                                border: '1px solid',
                                                borderColor: hasFile ? 'success.light' : 'divider',
                                                transition: 'all 0.2s ease',
                                            }}
                                        >
                                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                    {item.icon}
                                                    <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: '0.88rem' }}>
                                                        {item.title}
                                                    </Typography>
                                                </Box>
                                                {hasFile ? (
                                                    <Chip
                                                        icon={<CheckCircleIcon sx={{ fontSize: '0.85rem !important' }} />}
                                                        label="Attached"
                                                        color="success"
                                                        size="small"
                                                        sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700 }}
                                                    />
                                                ) : (
                                                    <Chip
                                                        label="Optional"
                                                        size="small"
                                                        sx={{ height: 20, fontSize: '0.68rem', color: 'text.secondary' }}
                                                    />
                                                )}
                                            </Box>

                                            <Grid container spacing={1.5} alignItems="flex-start">
                                                <Grid size={{ xs: 12, sm: 6.5 }}>
                                                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, mb: 0.6, display: 'block' }}>
                                                        Document File
                                                    </Typography>
                                                    <Button
                                                        variant={hasFile ? 'contained' : 'outlined'}
                                                        color={hasFile ? 'inherit' : 'primary'}
                                                        size="small"
                                                        component="label"
                                                        fullWidth
                                                        startIcon={hasFile ? <CheckCircleIcon color="success" /> : <CloudUploadIcon />}
                                                        sx={{
                                                            textTransform: 'none',
                                                            borderRadius: 2,
                                                            py: 0.9,
                                                            fontWeight: 600,
                                                            fontSize: '0.82rem',
                                                            borderColor: 'divider',
                                                            bgcolor: hasFile ? 'action.hover' : 'transparent',
                                                            justifyContent: 'flex-start',
                                                            px: 1.5,
                                                            height: 40,
                                                        }}
                                                    >
                                                        <Typography noWrap variant="caption" sx={{ fontWeight: 600 }}>
                                                            {hasFile ? fileName : 'Choose PDF / Image'}
                                                        </Typography>
                                                        <input
                                                            type="file"
                                                            hidden
                                                            accept=".pdf,image/jpeg,image/png"
                                                            onChange={(e) => handleDocFileChange(idx, e.target.files?.[0] || null)}
                                                        />
                                                    </Button>
                                                </Grid>

                                                <Grid size={{ xs: 12, sm: 5.5 }}>
                                                    <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, mb: 0.6, display: 'block' }}>
                                                        Expiry Date
                                                    </Typography>
                                                    <TextField
                                                        type="date"
                                                        size="small"
                                                        fullWidth
                                                        value={data.documents[idx].expiry_date || ''}
                                                        onChange={(e) => handleDocExpiryChange(idx, e.target.value)}
                                                        sx={{
                                                            '& .MuiInputBase-root': {
                                                                borderRadius: 2,
                                                                fontSize: '0.82rem',
                                                                height: 40,
                                                            },
                                                        }}
                                                    />
                                                </Grid>
                                            </Grid>
                                        </Box>
                                    );
                                })}
                            </Stack>
                        </Paper>

                        {/* Submit Actions */}
                        <Stack direction={{ xs: 'column-reverse', sm: 'row' }} spacing={1.5} justifyContent="flex-end">
                            <Button
                                component={Link}
                                href="/admin/bikes"
                                variant="outlined"
                                disabled={processing}
                                sx={{ textTransform: 'none', px: 3, borderRadius: 2, width: { xs: '100%', sm: 'auto' } }}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                variant="contained"
                                color="secondary"
                                disabled={processing}
                                startIcon={processing ? <CircularProgress size={18} color="inherit" /> : null}
                                sx={{ textTransform: 'none', fontWeight: 700, px: 3, borderRadius: 2, width: { xs: '100%', sm: 'auto' } }}
                            >
                                {processing ? 'Creating Bike...' : 'Register Bike in Fleet'}
                            </Button>
                        </Stack>
                    </Grid>
                </Grid>
            </Box>
        </AdminLayout>
    );
}
