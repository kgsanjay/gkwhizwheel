import React, { useState } from 'react';
import { Head, Link, router, usePage, useForm } from '@inertiajs/react';
import AdminLayout from '../../../Layouts/AdminLayout';
import { compressImageFile } from '@/utils/imageCompressor';
import BikeModelsIndex from '../BikeModels/Index';
import PricingIndex from '../Pricing/Index';
import RelocationsIndex from '../Relocations/Index';
import {
    Box,
    Typography,
    Grid,
    Card,
    CardContent,
    CardMedia,
    Button,
    Chip,
    TextField,
    MenuItem,
    ToggleButton,
    ToggleButtonGroup,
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
    InputAdornment,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Alert,
    CircularProgress,
    Tooltip,
    Checkbox,
    Tabs,
    Tab,
    Drawer,
    Menu,
    ListItemIcon,
    ListItemText,
} from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import SwapHorizontalCircleIcon from '@mui/icons-material/SwapHorizontalCircle';
import ViewListIcon from '@mui/icons-material/ViewList';
import ViewModuleIcon from '@mui/icons-material/ViewModule';
import AddIcon from '@mui/icons-material/Add';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import SearchIcon from '@mui/icons-material/Search';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import ElectricBoltIcon from '@mui/icons-material/ElectricBolt';
import LocalGasStationIcon from '@mui/icons-material/LocalGasStation';
import DownloadIcon from '@mui/icons-material/Download';
import CloseIcon from '@mui/icons-material/Close';
import CheckIcon from '@mui/icons-material/Check';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import VerifiedIcon from '@mui/icons-material/Verified';
import BuildCircleIcon from '@mui/icons-material/BuildCircle';

export default function BikesIndex({
    bikes = [],
    categories = [],
    stores = [],
    filters = {},
    stats = {},
    active_tab = 'inventory',
    initial_action = '',
    models_props = null,
    pricing_props = null,
    relocations_props = null,
}) {
    const { auth } = usePage().props;
    const isManager = (auth?.admin?.role || auth?.user?.role) === 'staff';

    const normalizedInitialTab = active_tab === 'tariffs' ? 'models' : active_tab;
    const [workspaceTab, setWorkspaceTab] = useState(normalizedInitialTab || 'inventory');
    const [modelsSubTab, setModelsSubTab] = useState(active_tab === 'tariffs' ? 'tariffs' : 'models');
    const [addDrawerOpen, setAddDrawerOpen] = useState(initial_action === 'create' && !isManager);

    const addBikeForm = useForm({
        brand: '',
        model_name: '',
        registration_number: '',
        category_id: categories[0]?.id || '',
        home_store_id: stores[0]?.id || '',
        current_store_id: stores[0]?.id || '',
        fuel_type: 'petrol',
        transmission: 'gearless',
        status: 'available',
        odometer_reading: 0,
        base_daily_rate_override: '',
        weekend_daily_rate_override: '',
        deposit_amount_override: '',
    });

    const handleAddBikeSubmit = (e) => {
        e.preventDefault();
        addBikeForm.post('/admin/bikes', {
            preserveScroll: true,
            onSuccess: () => {
                setAddDrawerOpen(false);
                addBikeForm.reset('brand', 'model_name', 'registration_number', 'base_daily_rate_override', 'weekend_daily_rate_override', 'deposit_amount_override');
            },
        });
    };

    const [viewMode, setViewMode] = useState('list');
    const [brokenImages, setBrokenImages] = useState({});
    const [rowActionMenu, setRowActionMenu] = useState({ anchorEl: null, bike: null });
    const [search, setSearch] = useState(filters.search || '');
    const [categoryId, setCategoryId] = useState(filters.category_id || '');
    const [storeId, setStoreId] = useState(filters.store_id || '');
    const [status, setStatus] = useState(filters.status || '');
    const [driftOnly, setDriftOnly] = useState(Boolean(filters.drift));

    // Import modal state
    const [importModalOpen, setImportModalOpen] = useState(false);
    const [importFile, setImportFile] = useState(null);
    const [isImporting, setIsImporting] = useState(false);
    const [importError, setImportError] = useState('');

    // Delete confirmation state
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [bikeToDelete, setBikeToDelete] = useState(null);

    // Multi-select & Bulk Pricing state
    const [selectedBikeIds, setSelectedBikeIds] = useState([]);
    const [bulkPricingOpen, setBulkPricingOpen] = useState(false);
    const [bulkType, setBulkType] = useState('flat'); // 'flat', 'amount_hike', 'percent_hike'
    const [bulkApplyTo, setBulkApplyTo] = useState('both'); // 'both', 'weekday_only', 'weekend_only'
    const [bulkWeekdayAmount, setBulkWeekdayAmount] = useState('');
    const [bulkWeekendAmount, setBulkWeekendAmount] = useState('');
    const [isBulkSubmitting, setIsBulkSubmitting] = useState(false);

    // Quick Document Upload state
    const [uploadDocModalOpen, setUploadDocModalOpen] = useState(false);
    const [selectedBikeForDoc, setSelectedBikeForDoc] = useState(null);
    const [docType, setDocType] = useState('rc');
    const [docFile, setDocFile] = useState(null);
    const [docExpiryDate, setDocExpiryDate] = useState('');
    const [isUploadingDoc, setIsUploadingDoc] = useState(false);

    // Inline quick edit state
    const [inlineEditing, setInlineEditing] = useState(null); // { bikeId, field: 'weekday' | 'weekend', value }

    const handleSelectAll = (e) => {
        if (e.target.checked) {
            setSelectedBikeIds(bikes.map((b) => b.id));
        } else {
            setSelectedBikeIds([]);
        }
    };

    const handleToggleSelectBike = (bikeId) => {
        setSelectedBikeIds((prev) =>
            prev.includes(bikeId) ? prev.filter((id) => id !== bikeId) : [...prev, bikeId]
        );
    };

    const handleOpenBulkPricing = () => {
        if (selectedBikeIds.length === 0) {
            setSelectedBikeIds(bikes.map((b) => b.id));
        }
        setBulkPricingOpen(true);
    };

    const handleBulkPricingSubmit = (e) => {
        e.preventDefault();
        setIsBulkSubmitting(true);
        router.post('/admin/bikes/bulk-pricing', {
            bike_ids: selectedBikeIds,
            type: bulkType,
            apply_to: bulkApplyTo,
            weekday_amount: bulkWeekdayAmount ? Number(bulkWeekdayAmount) : 0,
            weekend_amount: bulkWeekendAmount ? Number(bulkWeekendAmount) : 0,
        }, {
            preserveScroll: true,
            onSuccess: () => {
                setBulkPricingOpen(false);
                setIsBulkSubmitting(false);
                setSelectedBikeIds([]);
            },
            onError: () => {
                setIsBulkSubmitting(false);
            },
        });
    };

    const handleUploadDocSubmit = (e) => {
        e.preventDefault();
        if (!selectedBikeForDoc || !docFile) return;
        setIsUploadingDoc(true);
        const formData = new FormData();
        formData.append('document_type', docType);
        formData.append('file', docFile);
        if (docExpiryDate) formData.append('expiry_date', docExpiryDate);
        formData.append('verified', '1');

        router.post(`/admin/bikes/${selectedBikeForDoc.id}/upload-document`, formData, {
            preserveScroll: true,
            onSuccess: () => {
                setIsUploadingDoc(false);
                setUploadDocModalOpen(false);
                setSelectedBikeForDoc(null);
                setDocFile(null);
                setDocExpiryDate('');
            },
            onError: () => setIsUploadingDoc(false),
        });
    };

    const handleSaveQuickPrice = async (bikeId, field, value) => {
        try {
            const payload = {};
            if (field === 'weekday') {
                payload.weekday_rate = Number(value);
            } else {
                payload.weekend_rate = Number(value);
            }
            const res = await fetch(`/admin/bikes/${bikeId}/quick-price`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content || '',
                    'Accept': 'application/json',
                },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (data.success) {
                const bike = bikes.find((b) => b.id === bikeId);
                if (bike) {
                    if (field === 'weekday') bike.base_daily_rate = data.bike.base_daily_rate;
                    if (field === 'weekend') bike.weekend_rate = data.bike.weekend_rate;
                }
            }
        } catch (err) {
            console.error(err);
        } finally {
            setInlineEditing(null);
        }
    };

    const applyFilters = (newFilters = {}) => {
        const query = {
            search,
            category_id: categoryId,
            store_id: storeId,
            status,
            drift: driftOnly ? '1' : undefined,
            ...newFilters,
        };

        // Strip empty values
        Object.keys(query).forEach((k) => {
            if (!query[k]) delete query[k];
        });

        router.get('/admin/bikes', query, { preserveState: true, replace: true });
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        applyFilters();
    };

    const handleDriftToggle = () => {
        const nextDrift = !driftOnly;
        setDriftOnly(nextDrift);
        applyFilters({ drift: nextDrift ? '1' : undefined });
    };

    const handleImportSubmit = (e) => {
        e.preventDefault();
        if (!importFile) {
            setImportError('Please select a valid CSV file.');
            return;
        }

        setIsImporting(true);
        setImportError('');

        const formData = new FormData();
        formData.append('file', importFile);

        router.post('/admin/bikes/import-csv', formData, {
            onSuccess: () => {
                setImportModalOpen(false);
                setImportFile(null);
                setIsImporting(false);
            },
            onError: (err) => {
                setImportError(err.file || 'Failed to import CSV.');
                setIsImporting(false);
            },
        });
    };

    const confirmDelete = () => {
        if (!bikeToDelete) return;
        router.delete(`/admin/bikes/${bikeToDelete.id}`, {
            onSuccess: () => {
                setDeleteModalOpen(false);
                setBikeToDelete(null);
            },
        });
    };

    const getStatusChip = (bikeStatus) => {
        switch (bikeStatus) {
            case 'available':
                return (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
                        Available
                    </span>
                );
            case 'on_rent':
            case 'rented':
                return (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-800 border border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800">
                        Booked / On Rent
                    </span>
                );
            case 'maintenance':
            case 'in_service':
                return (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800">
                        Maintenance
                    </span>
                );
            case 'reserved':
                return (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-800 border border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800">
                        Reserved
                    </span>
                );
            case 'retired':
                return (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                        Retired
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                        {bikeStatus}
                    </span>
                );
        }
    };

    const renderComplianceSummary = (summary) => {
        if (!summary) return null;
        const map = {
            expired: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
            expiring: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
            valid: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
        };
        const cls = map[summary.status] || map.valid;
        const title = Array.isArray(summary.issues) && summary.issues.length > 0 ? summary.issues.join(' · ') : summary.badge;
        return (
            <div className="flex flex-wrap items-center gap-1 mt-1">
                <span title={title} className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold border ${cls}`}>
                    {summary.badge || 'Valid'}
                </span>
            </div>
        );
    };

    const renderDocumentStatus = (docs) => {
        const items = [
            { label: 'RC', doc: docs?.rc },
            { label: 'INS', doc: docs?.insurance },
            { label: 'PUC', doc: docs?.emission },
        ];

        const todayStr = new Date().toISOString().slice(0, 10);
        const fifteenDaysLater = new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10);

        return (
            <div className="flex items-center gap-1">
                {items.map((item) => {
                    const exp = item.doc?.expiry_date || null;
                    let pillClasses = 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800';
                    let statusText = 'Missing / No Expiry Date';

                    if (item.doc && exp) {
                        if (exp < todayStr) {
                            pillClasses = 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800';
                            statusText = `Expired (${exp})`;
                        } else if (exp <= fifteenDaysLater) {
                            pillClasses = 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800';
                            statusText = `Expiring Soon (${exp})`;
                        } else {
                            pillClasses = 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800';
                            statusText = `Valid until ${exp}`;
                        }
                    }

                    return (
                        <span
                            key={item.label}
                            title={`${item.label}: ${statusText}`}
                            className={`inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-bold border ${pillClasses}`}
                        >
                            {item.label}
                        </span>
                    );
                })}
            </div>
        );
    };

    return (
        <AdminLayout title="Bike Fleet">
            <Head title="Bike Fleet - GkWhizWheel Admin" />

            {/* Workspace Tabs */}
            <Paper
                elevation={0}
                sx={{
                    mb: 3,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                    bgcolor: 'transparent',
                }}
            >
                <Tabs
                    value={workspaceTab}
                    onChange={(_, val) => setWorkspaceTab(val)}
                    variant="scrollable"
                    scrollButtons="auto"
                    sx={{ '& .MuiTab-root': { textTransform: 'none', fontWeight: 700, fontSize: '0.9rem' } }}
                >
                    <Tab value="inventory" label={`Individual Bikes (${stats.total ?? bikes.length})`} />
                    {(models_props || pricing_props) && (
                        <Tab value="models" label="Models & Tariffs" />
                    )}
                    {relocations_props && (
                        <Tab
                            value="relocations"
                            label={`Branch Relocations${relocations_props?.tasks?.total ? ` (${relocations_props.tasks.total})` : ''}`}
                        />
                    )}
                </Tabs>
            </Paper>

            {workspaceTab === 'models' && (models_props || pricing_props) && (
                <Box>
                    <Stack direction="row" spacing={1} sx={{ mb: 2.5 }}>
                        {models_props && (
                            <Button
                                variant={modelsSubTab === 'models' ? 'contained' : 'outlined'}
                                size="small"
                                onClick={() => setModelsSubTab('models')}
                                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
                            >
                                Bike Model Catalog
                            </Button>
                        )}
                        {pricing_props && (
                            <Button
                                variant={modelsSubTab === 'tariffs' ? 'contained' : 'outlined'}
                                size="small"
                                onClick={() => setModelsSubTab('tariffs')}
                                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
                            >
                                Dynamic Tariffs & Surge
                            </Button>
                        )}
                    </Stack>
                    {modelsSubTab === 'models' && models_props && <BikeModelsIndex {...models_props} embedded />}
                    {modelsSubTab === 'tariffs' && pricing_props && <PricingIndex {...pricing_props} embedded />}
                </Box>
            )}

            {workspaceTab === 'relocations' && relocations_props && (
                <RelocationsIndex {...relocations_props} embedded />
            )}

            {workspaceTab === 'inventory' && (
                <>
            {/* Page Header */}
            <Box sx={{ mb: 2.5, display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 1.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                    <Typography variant="h5" component="h1" sx={{ fontWeight: 800, color: 'text.primary', letterSpacing: '-0.02em' }}>
                        Bike Fleet
                    </Typography>
                    <Chip
                        label={`${stats.total ?? bikes.length}`}
                        size="small"
                        sx={{ fontWeight: 800, height: 22, fontSize: '0.72rem', fontVariantNumeric: 'tabular-nums' }}
                    />
                </Box>

                {!isManager && (
                    <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
                        <Button
                            variant={selectedBikeIds.length > 0 ? 'contained' : 'outlined'}
                            color="warning"
                            startIcon={<TrendingUpIcon />}
                            onClick={handleOpenBulkPricing}
                            sx={{
                                textTransform: 'none',
                                fontWeight: 700,
                                borderRadius: 2,
                                ...(selectedBikeIds.length > 0 ? {
                                    bgcolor: '#F59E0B',
                                    color: '#0F172A',
                                    '&:hover': { bgcolor: '#D97706' },
                                } : {}),
                            }}
                        >
                            {selectedBikeIds.length > 0
                                ? `Bulk Price Update (${selectedBikeIds.length})`
                                : 'Bulk Pricing Manager'}
                        </Button>
                        <Button
                            variant="outlined"
                            color="primary"
                            startIcon={<UploadFileIcon />}
                            onClick={() => setImportModalOpen(true)}
                            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2 }}
                        >
                            Bulk CSV Import
                        </Button>
                        <Button
                            onClick={() => setAddDrawerOpen(true)}
                            variant="contained"
                            color="secondary"
                            startIcon={<AddIcon />}
                            sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
                        >
                            Add New Bike
                        </Button>
                    </Box>
                )}
            </Box>

            {/* Fleet Statistics Bar */}
            <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid size={{ xs: 6, sm: 4, md: 2.4 }}>
                    <Paper sx={{ p: 2, borderRadius: 2.5, textAlign: 'center', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, textTransform: 'uppercase' }}>
                            Total Fleet
                        </Typography>
                        <Typography variant="h5" sx={{ fontWeight: 800, color: 'text.primary', mt: 0.5 }}>
                            {stats.total ?? 0}
                        </Typography>
                    </Paper>
                </Grid>
                <Grid size={{ xs: 6, sm: 4, md: 2.4 }}>
                    <Paper sx={{ p: 2, borderRadius: 2.5, textAlign: 'center', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
                        <Typography variant="caption" sx={{ color: 'success.main', fontWeight: 700, textTransform: 'uppercase' }}>
                            Available
                        </Typography>
                        <Typography variant="h5" sx={{ fontWeight: 800, color: 'success.main', mt: 0.5 }}>
                            {stats.available ?? 0}
                        </Typography>
                    </Paper>
                </Grid>
                <Grid size={{ xs: 6, sm: 4, md: 2.4 }}>
                    <Paper sx={{ p: 2, borderRadius: 2.5, textAlign: 'center', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
                        <Typography variant="caption" sx={{ color: 'primary.main', fontWeight: 700, textTransform: 'uppercase' }}>
                            On Road (Rented)
                        </Typography>
                        <Typography variant="h5" sx={{ fontWeight: 800, color: 'primary.main', mt: 0.5 }}>
                            {stats.rented ?? 0}
                        </Typography>
                    </Paper>
                </Grid>
                <Grid size={{ xs: 6, sm: 4, md: 2.4 }}>
                    <Paper sx={{ p: 2, borderRadius: 2.5, textAlign: 'center', border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
                        <Typography variant="caption" sx={{ color: 'warning.main', fontWeight: 700, textTransform: 'uppercase' }}>
                            Maintenance
                        </Typography>
                        <Typography variant="h5" sx={{ fontWeight: 800, color: 'warning.main', mt: 0.5 }}>
                            {stats.in_service ?? 0}
                        </Typography>
                    </Paper>
                </Grid>
                <Grid size={{ xs: 12, sm: 4, md: 2.4 }}>
                    <Paper
                        onClick={handleDriftToggle}
                        sx={{
                            p: 2,
                            borderRadius: 2.5,
                            textAlign: 'center',
                            border: '1px solid',
                            borderColor: driftOnly ? 'warning.main' : 'divider',
                            bgcolor: driftOnly ? 'warning.50' : 'background.paper',
                            cursor: 'pointer',
                            transition: 'all 0.2s',
                        }}
                    >
                        <Typography variant="caption" sx={{ color: 'warning.dark', fontWeight: 700, textTransform: 'uppercase' }}>
                            Off-Home Hub {driftOnly && '●'}
                        </Typography>
                        <Typography variant="h5" sx={{ fontWeight: 800, color: 'warning.dark', mt: 0.5 }}>
                            {stats.drifted ?? 0}
                        </Typography>
                    </Paper>
                </Grid>
            </Grid>

            {/* Filter and View Toggle Controls */}
            <Paper sx={{ p: 2, mb: 3, borderRadius: 3, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
                <Grid container spacing={2} alignItems="center">
                    {/* Search Field */}
                    <Grid size={{ xs: 12, md: 3.5 }}>
                        <Box component="form" onSubmit={handleSearchSubmit}>
                            <TextField
                                size="small"
                                fullWidth
                                placeholder="Search model, brand, registration..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                slotProps={{
                                    input: {
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                                            </InputAdornment>
                                        ),
                                    },
                                }}
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                                        </InputAdornment>
                                    ),
                                }}
                            />
                        </Box>
                    </Grid>

                    {/* Category Filter */}
                    <Grid size={{ xs: 6, sm: 3, md: 2 }}>
                        <TextField
                            select
                            size="small"
                            fullWidth
                            label="Category"
                            value={categoryId}
                            onChange={(e) => {
                                setCategoryId(e.target.value);
                                applyFilters({ category_id: e.target.value });
                            }}
                        >
                            <MenuItem value="">All Categories</MenuItem>
                            {categories.map((c) => (
                                <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
                            ))}
                        </TextField>
                    </Grid>

                    {/* Store Filter */}
                    <Grid size={{ xs: 6, sm: 3, md: 2 }}>
                        <TextField
                            select
                            size="small"
                            fullWidth
                            label="Hub Location"
                            value={storeId}
                            onChange={(e) => {
                                setStoreId(e.target.value);
                                applyFilters({ store_id: e.target.value });
                            }}
                        >
                            <MenuItem value="">All Hubs</MenuItem>
                            {stores.map((s) => (
                                <MenuItem key={s.id} value={s.id}>{s.name} {s.city ? `(${s.city})` : ''}</MenuItem>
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
                            value={status}
                            onChange={(e) => {
                                setStatus(e.target.value);
                                applyFilters({ status: e.target.value });
                            }}
                        >
                            <MenuItem value="">All Statuses</MenuItem>
                            <MenuItem value="available">Available</MenuItem>
                            <MenuItem value="on_rent">Booked / On Rent</MenuItem>
                            <MenuItem value="maintenance">In Service</MenuItem>
                            <MenuItem value="retired">Retired</MenuItem>
                        </TextField>
                    </Grid>

                    {/* Drift Filter Toggle & View Switcher */}
                    <Grid size={{ xs: 6, sm: 3, md: 2.5 }} sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                        <Button
                            variant={driftOnly ? 'contained' : 'outlined'}
                            color="warning"
                            size="small"
                            onClick={handleDriftToggle}
                            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2 }}
                        >
                            {driftOnly ? 'Showing Off-Home' : 'Filter Off-Home'}
                        </Button>

                        <ToggleButtonGroup
                            value={viewMode}
                            exclusive
                            onChange={(e, val) => val && setViewMode(val)}
                            size="small"
                        >
                            <ToggleButton value="list" aria-label="list view">
                                <ViewListIcon fontSize="small" />
                            </ToggleButton>
                            <ToggleButton value="grid" aria-label="grid view">
                                <ViewModuleIcon fontSize="small" />
                            </ToggleButton>
                        </ToggleButtonGroup>
                    </Grid>
                </Grid>
            </Paper>

            {/* Main Content: List View or Grid View */}
            {viewMode === 'list' ? (
                <>
                    {/* Mobile App Cards (< md) */}
                    <Box sx={{ display: { xs: 'block', md: 'none' } }}>
                        {bikes.length > 0 ? (
                            <Stack spacing={1.5}>
                                {bikes.map((bike) => {
                                    const resolvedImg = bike.image_url || bike.primary_image_url || bike.bike_model?.image_url;
                                    const hubLabel = bike.current_store?.city || bike.current_store?.name || 'Unassigned';

                                    return (
                                        <Card
                                            key={bike.id}
                                            sx={{
                                                borderRadius: 3,
                                                border: '1px solid',
                                                borderColor: 'divider',
                                                bgcolor: 'background.paper',
                                                boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
                                            }}
                                        >
                                            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                                                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, mb: 1.5 }}>
                                                    {resolvedImg && !brokenImages[bike.id] ? (
                                                        <img
                                                            src={resolvedImg}
                                                            alt=""
                                                            onError={() => setBrokenImages((prev) => ({ ...prev, [bike.id]: true }))}
                                                            className="w-16 h-16 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                                                        />
                                                    ) : (
                                                        <div className="w-16 h-16 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700">
                                                            <TwoWheelerIcon sx={{ fontSize: 26 }} className="text-slate-400 dark:text-slate-500" />
                                                        </div>
                                                    )}
                                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 0.75 }}>
                                                            <Box sx={{ minWidth: 0 }}>
                                                                <Typography variant="subtitle2" fontWeight={800} noWrap>
                                                                    {bike.brand} {bike.model_name}
                                                                </Typography>
                                                                <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75, mt: 0.4 }}>
                                                                    <Chip
                                                                        label={bike.registration_number}
                                                                        size="small"
                                                                        sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700, fontFamily: 'monospace' }}
                                                                    />
                                                                    <Chip
                                                                        label={hubLabel}
                                                                        size="small"
                                                                        variant="outlined"
                                                                        sx={{ height: 20, fontSize: '0.68rem', fontWeight: 600 }}
                                                                    />
                                                                </Box>
                                                            </Box>
                                                            <IconButton
                                                                size="small"
                                                                aria-label="More bike actions"
                                                                onClick={(e) => setRowActionMenu({ anchorEl: e.currentTarget, bike })}
                                                                sx={{ minWidth: 40, minHeight: 40, flexShrink: 0, mt: -0.5, mr: -0.75 }}
                                                            >
                                                                <MoreVertIcon fontSize="small" />
                                                            </IconButton>
                                                        </Box>
                                                        <Box sx={{ mt: 0.75, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                                                            {getStatusChip(bike.status)}
                                                            <Box sx={{ minWidth: 0 }}>
                                                                {renderDocumentStatus(bike.documents)}
                                                                {renderComplianceSummary(bike.compliance_summary)}
                                                            </Box>
                                                        </Box>
                                                    </Box>
                                                </Box>

                                                <Box
                                                    sx={{
                                                        display: 'grid',
                                                        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                                                        gap: 1,
                                                        p: 1.25,
                                                        mb: 1.5,
                                                        borderRadius: 2,
                                                        bgcolor: 'background.default',
                                                        border: '1px solid',
                                                        borderColor: 'divider',
                                                    }}
                                                >
                                                    <Box>
                                                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: '0.65rem' }}>
                                                            Weekday
                                                        </Typography>
                                                        <Typography variant="body2" fontWeight={800} className="tabular-nums">
                                                            ₹{bike.base_daily_rate}/d
                                                        </Typography>
                                                    </Box>
                                                    <Box>
                                                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: '0.65rem' }}>
                                                            Weekend
                                                        </Typography>
                                                        <Typography variant="body2" fontWeight={800} className="tabular-nums text-amber-700 dark:text-amber-400">
                                                            ₹{bike.weekend_rate || bike.base_daily_rate}/d
                                                        </Typography>
                                                    </Box>
                                                    <Box>
                                                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: '0.65rem' }}>
                                                            Deposit
                                                        </Typography>
                                                        <Typography variant="body2" fontWeight={700} className="tabular-nums">
                                                            ₹{bike.deposit_amount}
                                                        </Typography>
                                                    </Box>
                                                </Box>

                                                <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-200 dark:border-white/10">
                                                    {bike.status === 'on_rent' && !isManager ? (
                                                        <Button
                                                            variant="outlined"
                                                            size="small"
                                                            color="success"
                                                            startIcon={<CheckIcon sx={{ fontSize: 15 }} />}
                                                            onClick={() => router.put(`/admin/bikes/${bike.id}`, { status: 'available' }, { preserveScroll: true })}
                                                            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', borderRadius: 2, height: 40, whiteSpace: 'nowrap' }}
                                                        >
                                                            Set Available
                                                        </Button>
                                                    ) : (
                                                        <Button
                                                            variant="outlined"
                                                            size="small"
                                                            color={bike.status === 'in_service' || bike.status === 'maintenance' ? 'success' : 'warning'}
                                                            startIcon={<BuildCircleIcon sx={{ fontSize: 15 }} />}
                                                            onClick={() => router.post(`/admin/bikes/${bike.id}/toggle-maintenance`, {}, { preserveScroll: true })}
                                                            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', borderRadius: 2, height: 40, whiteSpace: 'nowrap' }}
                                                        >
                                                            {bike.status === 'in_service' || bike.status === 'maintenance' ? 'Set Available' : 'Maintenance'}
                                                        </Button>
                                                    )}
                                                    {!isManager ? (
                                                        <Button
                                                            component={Link}
                                                            href={`/admin/bikes/${bike.id}/edit`}
                                                            size="small"
                                                            variant="contained"
                                                            startIcon={<EditIcon sx={{ fontSize: 15 }} />}
                                                            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', borderRadius: 2, height: 40, whiteSpace: 'nowrap' }}
                                                        >
                                                            Edit Bike
                                                        </Button>
                                                    ) : (
                                                        <Button
                                                            size="small"
                                                            variant="contained"
                                                            startIcon={<CloudUploadIcon sx={{ fontSize: 15 }} />}
                                                            onClick={() => {
                                                                setSelectedBikeForDoc(bike);
                                                                setDocType('rc');
                                                                setDocFile(null);
                                                                setDocExpiryDate('');
                                                                setUploadDocModalOpen(true);
                                                            }}
                                                            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', borderRadius: 2, height: 40, whiteSpace: 'nowrap' }}
                                                        >
                                                            Upload Doc
                                                        </Button>
                                                    )}
                                                </div>
                                            </CardContent>
                                        </Card>
                                    );
                                })}
                            </Stack>
                        ) : (
                            <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
                                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                                    No bikes found matching your criteria.
                                </Typography>
                            </Paper>
                        )}
                    </Box>

                    {/* Desktop Table View (>= md) */}
                    <Paper sx={{ display: { xs: 'none', md: 'block' }, borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden', bgcolor: 'background.paper', boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}>
                    <TableContainer sx={{ overflowX: 'auto' }}>
                        <Table sx={{ minWidth: 980 }} size="medium">
                            <TableHead sx={{ bgcolor: 'background.default' }}>
                                <TableRow>
                                    <TableCell padding="checkbox">
                                        {!isManager && (
                                            <Checkbox
                                                indeterminate={selectedBikeIds.length > 0 && selectedBikeIds.length < bikes.length}
                                                checked={bikes.length > 0 && selectedBikeIds.length === bikes.length}
                                                onChange={handleSelectAll}
                                                size="small"
                                            />
                                        )}
                                    </TableCell>
                                    <TableCell sx={{ fontWeight: 700, fontSize: '0.78rem' }}>VEHICLE</TableCell>
                                    <TableCell sx={{ fontWeight: 700, fontSize: '0.78rem' }}>REGISTRATION</TableCell>
                                    <TableCell sx={{ fontWeight: 700, fontSize: '0.78rem' }}>CURRENT HUB</TableCell>
                                    <TableCell sx={{ fontWeight: 700, fontSize: '0.78rem' }}>WEEKDAY RATE</TableCell>
                                    <TableCell sx={{ fontWeight: 700, fontSize: '0.78rem' }}>WEEKEND RATE</TableCell>
                                    <TableCell sx={{ fontWeight: 700, fontSize: '0.78rem' }}>SPECS & DEPOSIT</TableCell>
                                    <TableCell sx={{ fontWeight: 700, fontSize: '0.78rem' }}>DOCUMENTS</TableCell>
                                    <TableCell sx={{ fontWeight: 700, fontSize: '0.78rem' }}>STATUS</TableCell>
                                    <TableCell align="right" sx={{ fontWeight: 700, fontSize: '0.78rem' }}>ACTIONS</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {bikes.length > 0 ? (
                                    bikes.map((bike) => (
                                        <TableRow key={bike.id} hover selected={selectedBikeIds.includes(bike.id)}>
                                            <TableCell padding="checkbox">
                                                {!isManager && (
                                                    <Checkbox
                                                        checked={selectedBikeIds.includes(bike.id)}
                                                        onChange={() => handleToggleSelectBike(bike.id)}
                                                        size="small"
                                                    />
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                                    {(() => {
                                                        const resolvedImg = bike.image_url || bike.primary_image_url || bike.bike_model?.image_url;
                                                        if (resolvedImg && !brokenImages[bike.id]) {
                                                            return (
                                                                <img
                                                                    src={resolvedImg}
                                                                    alt=""
                                                                    onError={() => setBrokenImages((prev) => ({ ...prev, [bike.id]: true }))}
                                                                    className="w-10 h-10 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                                                                />
                                                            );
                                                        }
                                                        return (
                                                            <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700">
                                                                <TwoWheelerIcon sx={{ fontSize: 20 }} className="text-slate-400 dark:text-slate-500" />
                                                            </div>
                                                        );
                                                    })()}
                                                    <Box>
                                                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                                                            {bike.brand} {bike.model_name}
                                                        </Typography>
                                                        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                                            {bike.category?.name}
                                                        </Typography>
                                                    </Box>
                                                </Box>
                                            </TableCell>
                                            <TableCell>
                                                <Chip
                                                    label={bike.registration_number}
                                                    size="small"
                                                    sx={{ fontWeight: 700, bgcolor: 'primary.50', color: 'primary.dark' }}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                                    {bike.current_store?.name || 'Unassigned'}
                                                </Typography>
                                                {bike.is_drifted && (
                                                     <Chip
                                                        icon={<WarningAmberIcon sx={{ fontSize: '0.9rem !important' }} />}
                                                        label={`Home: ${bike.home_store?.name || 'Home Hub'}`}
                                                        color="warning"
                                                        size="small"
                                                        sx={{ height: 20, fontSize: '0.65rem', fontWeight: 700, mt: 0.5 }}
                                                    />
                                                )}
                                            </TableCell>
                                            {/* WEEKDAY RATE CELL (QUICK INLINE EDIT FOR ADMINS) */}
                                            <TableCell>
                                                {!isManager && inlineEditing?.bikeId === bike.id && inlineEditing?.field === 'weekday' ? (
                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                        <TextField
                                                            size="small"
                                                            type="number"
                                                            autoFocus
                                                            value={inlineEditing.value}
                                                            onChange={(e) => setInlineEditing({ ...inlineEditing, value: e.target.value })}
                                                            onKeyDown={(e) => {
                                                                if (e.key === 'Enter') {
                                                                    handleSaveQuickPrice(bike.id, 'weekday', inlineEditing.value);
                                                                } else if (e.key === 'Escape') {
                                                                    setInlineEditing(null);
                                                                }
                                                            }}
                                                            sx={{ width: 85 }}
                                                            inputProps={{ style: { padding: '4px 8px', fontSize: '0.85rem' } }}
                                                        />
                                                        <IconButton
                                                            size="small"
                                                            color="primary"
                                                            onClick={() => handleSaveQuickPrice(bike.id, 'weekday', inlineEditing.value)}
                                                        >
                                                            <CheckIcon fontSize="small" />
                                                        </IconButton>
                                                        <IconButton
                                                            size="small"
                                                            onClick={() => setInlineEditing(null)}
                                                        >
                                                            <CloseIcon fontSize="small" />
                                                        </IconButton>
                                                    </Box>
                                                ) : (
                                                    <div
                                                        className={`flex items-center gap-1.5 whitespace-nowrap ${!isManager ? 'cursor-pointer group' : ''}`}
                                                        onClick={() => !isManager && setInlineEditing({ bikeId: bike.id, field: 'weekday', value: bike.base_daily_rate })}
                                                    >
                                                        <span className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                                                            ₹{bike.base_daily_rate} / day
                                                        </span>
                                                        {!isManager && (
                                                            <EditIcon className="edit-rate-icon opacity-25 group-hover:opacity-100 transition-opacity" sx={{ fontSize: '0.85rem', color: 'text.secondary' }} />
                                                        )}
                                                    </div>
                                                )}
                                            </TableCell>
                                            {/* WEEKEND RATE CELL (QUICK INLINE EDIT FOR ADMINS) */}
                                            <TableCell>
                                                {!isManager && inlineEditing?.bikeId === bike.id && inlineEditing?.field === 'weekend' ? (
                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                        <TextField
                                                            size="small"
                                                            type="number"
                                                            autoFocus
                                                            value={inlineEditing.value}
                                                            onChange={(e) => setInlineEditing({ ...inlineEditing, value: e.target.value })}
                                                            onKeyDown={(e) => {
                                                                if (e.key === 'Enter') {
                                                                    handleSaveQuickPrice(bike.id, 'weekend', inlineEditing.value);
                                                                } else if (e.key === 'Escape') {
                                                                    setInlineEditing(null);
                                                                }
                                                            }}
                                                            sx={{ width: 85 }}
                                                            inputProps={{ style: { padding: '4px 8px', fontSize: '0.85rem' } }}
                                                        />
                                                        <IconButton
                                                            size="small"
                                                            color="primary"
                                                            onClick={() => handleSaveQuickPrice(bike.id, 'weekend', inlineEditing.value)}
                                                        >
                                                            <CheckIcon fontSize="small" />
                                                        </IconButton>
                                                        <IconButton
                                                            size="small"
                                                            onClick={() => setInlineEditing(null)}
                                                        >
                                                            <CloseIcon fontSize="small" />
                                                        </IconButton>
                                                    </Box>
                                                ) : (
                                                    <div
                                                        className={`flex items-center gap-1.5 whitespace-nowrap ${!isManager ? 'cursor-pointer group' : ''}`}
                                                        onClick={() => !isManager && setInlineEditing({ bikeId: bike.id, field: 'weekend', value: bike.weekend_rate || bike.base_daily_rate })}
                                                    >
                                                        <span className="text-sm font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                                                            ₹{bike.weekend_rate || bike.base_daily_rate} / day
                                                        </span>
                                                        {!isManager && (
                                                            <EditIcon className="edit-rate-icon opacity-25 group-hover:opacity-100 transition-opacity" sx={{ fontSize: '0.85rem', color: 'text.secondary' }} />
                                                        )}
                                                    </div>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                                    Deposit: ₹{bike.deposit_amount}
                                                </Typography>
                                                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                                                    {bike.odometer_reading} km
                                                </Typography>
                                            </TableCell>
                                            <TableCell>
                                                {renderDocumentStatus(bike.documents)}
                                                {renderComplianceSummary(bike.compliance_summary)}
                                            </TableCell>
                                            <TableCell>
                                                {getStatusChip(bike.status)}
                                            </TableCell>
                                            <TableCell align="right">
                                                <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center">
                                                    {!isManager ? (
                                                        <Button
                                                            component={Link}
                                                            href={`/admin/bikes/${bike.id}/edit`}
                                                            size="small"
                                                            variant="outlined"
                                                            startIcon={<EditIcon sx={{ fontSize: 14 }} />}
                                                            sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 1.5, py: 0.3, px: 1.2, fontSize: '0.75rem' }}
                                                        >
                                                            Edit
                                                        </Button>
                                                    ) : (
                                                        <Button
                                                            size="small"
                                                            variant="outlined"
                                                            startIcon={<CloudUploadIcon sx={{ fontSize: 14 }} />}
                                                            onClick={() => {
                                                                setSelectedBikeForDoc(bike);
                                                                setDocType('rc');
                                                                setDocFile(null);
                                                                setDocExpiryDate('');
                                                                setUploadDocModalOpen(true);
                                                            }}
                                                            sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 1.5, py: 0.3, px: 1.2, fontSize: '0.75rem' }}
                                                        >
                                                            Docs
                                                        </Button>
                                                    )}
                                                    <IconButton
                                                        size="small"
                                                        aria-label="More bike actions"
                                                        onClick={(e) => setRowActionMenu({ anchorEl: e.currentTarget, bike })}
                                                    >
                                                        <MoreVertIcon fontSize="small" />
                                                    </IconButton>
                                                </Stack>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={10} align="center" sx={{ py: 6 }}>
                                            <Typography variant="body1" sx={{ color: 'text.secondary' }}>
                                                No bikes found matching your criteria.
                                            </Typography>
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </Paper>
                </>
            ) : (
                /* Card Grid View */
                <Grid container spacing={3}>
                    {bikes.length > 0 ? (
                        bikes.map((bike) => (
                            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={bike.id}>
                                <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', overflow: 'hidden', height: '100%', display: 'flex', flexDirection: 'column', bgcolor: 'background.paper' }}>
                                    {bike.primary_image_url ? (
                                        <CardMedia
                                            component="img"
                                            height="180"
                                            image={bike.primary_image_url}
                                            alt={bike.model_name}
                                            sx={{ objectFit: 'cover' }}
                                        />
                                    ) : (
                                        <Box sx={{ height: 180, bgcolor: 'background.default', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <TwoWheelerIcon sx={{ fontSize: 60, color: 'text.disabled' }} />
                                        </Box>
                                    )}

                                    <CardContent sx={{ flexGrow: 1, p: 2.5 }}>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, mb: 1 }}>
                                            <Box sx={{ minWidth: 0 }}>
                                                <Typography variant="h6" sx={{ fontWeight: 800 }}>
                                                    {bike.brand} {bike.model_name}
                                                </Typography>
                                                <Chip
                                                    label={bike.registration_number}
                                                    size="small"
                                                    sx={{ fontWeight: 700, mt: 0.5, bgcolor: 'primary.50', color: 'primary.dark', fontFamily: 'monospace' }}
                                                />
                                            </Box>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}>
                                                {getStatusChip(bike.status)}
                                                <IconButton
                                                    size="small"
                                                    aria-label="More bike actions"
                                                    onClick={(e) => setRowActionMenu({ anchorEl: e.currentTarget, bike })}
                                                    sx={{ display: { xs: 'inline-flex', md: 'none' }, minWidth: 36, minHeight: 36 }}
                                                >
                                                    <MoreVertIcon fontSize="small" />
                                                </IconButton>
                                            </Box>
                                        </Box>

                                        <Divider sx={{ my: 1.5 }} />

                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                                            <Typography variant="body2" sx={{ color: 'text.secondary' }}>Location:</Typography>
                                            <Typography variant="body2" sx={{ fontWeight: 700 }}>
                                                {bike.current_store?.name}
                                            </Typography>
                                        </Box>

                                        {bike.is_drifted && (
                                            <Alert severity="warning" icon={<WarningAmberIcon fontSize="inherit" />} sx={{ py: 0.2, px: 1, mb: 1, borderRadius: 1.5, fontSize: '0.75rem' }}>
                                                Drifted from home hub ({bike.home_store?.name})
                                            </Alert>
                                        )}

                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                                            <Typography variant="body2" sx={{ color: 'text.secondary' }}>Daily Rate:</Typography>
                                            <Typography variant="body2" sx={{ fontWeight: 800, color: 'primary.main' }}>
                                                ₹{bike.base_daily_rate}
                                            </Typography>
                                        </Box>

                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                                            <Typography variant="body2" sx={{ color: 'text.secondary' }}>Compliance Docs:</Typography>
                                            <Box sx={{ textAlign: 'right' }}>
                                                {renderDocumentStatus(bike.documents)}
                                                {renderComplianceSummary(bike.compliance_summary)}
                                            </Box>
                                        </Box>

                                        {/* Mobile 2-Button Footer (< md) */}
                                        <div className="md:hidden grid grid-cols-2 gap-2.5 pt-3 mt-2 border-t border-slate-200 dark:border-white/10">
                                            {bike.status === 'on_rent' && !isManager ? (
                                                <Button
                                                    variant="outlined"
                                                    size="small"
                                                    color="success"
                                                    startIcon={<CheckIcon sx={{ fontSize: 15 }} />}
                                                    onClick={() => router.put(`/admin/bikes/${bike.id}`, { status: 'available' }, { preserveScroll: true })}
                                                    sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', height: 40, whiteSpace: 'nowrap' }}
                                                >
                                                    Set Available
                                                </Button>
                                            ) : (
                                                <Button
                                                    variant="outlined"
                                                    size="small"
                                                    color={bike.status === 'in_service' || bike.status === 'maintenance' ? 'success' : 'warning'}
                                                    startIcon={<BuildCircleIcon sx={{ fontSize: 15 }} />}
                                                    onClick={() => router.post(`/admin/bikes/${bike.id}/toggle-maintenance`, {}, { preserveScroll: true })}
                                                    sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', height: 40, whiteSpace: 'nowrap' }}
                                                >
                                                    {bike.status === 'in_service' || bike.status === 'maintenance' ? 'Set Available' : 'Maintenance'}
                                                </Button>
                                            )}
                                            {!isManager ? (
                                                <Button
                                                    component={Link}
                                                    href={`/admin/bikes/${bike.id}/edit`}
                                                    variant="contained"
                                                    size="small"
                                                    startIcon={<EditIcon sx={{ fontSize: 15 }} />}
                                                    sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', height: 40, whiteSpace: 'nowrap' }}
                                                >
                                                    Edit Bike
                                                </Button>
                                            ) : (
                                                <Button
                                                    variant="contained"
                                                    size="small"
                                                    startIcon={<CloudUploadIcon sx={{ fontSize: 15 }} />}
                                                    onClick={() => {
                                                        setSelectedBikeForDoc(bike);
                                                        setDocType('rc');
                                                        setDocFile(null);
                                                        setDocExpiryDate('');
                                                        setUploadDocModalOpen(true);
                                                    }}
                                                    sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', height: 40, whiteSpace: 'nowrap' }}
                                                >
                                                    Upload Doc
                                                </Button>
                                            )}
                                        </div>

                                        {/* Desktop Action Row (>= md) */}
                                        <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', flexWrap: 'wrap', gap: 1, mt: 2 }}>
                                            {bike.status === 'on_rent' && !isManager && (
                                                <Button
                                                    variant="outlined"
                                                    size="small"
                                                    color="success"
                                                    startIcon={<CheckIcon />}
                                                    onClick={() => router.put(`/admin/bikes/${bike.id}`, { status: 'available' }, { preserveScroll: true })}
                                                    sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, flex: 1 }}
                                                >
                                                    Mark Available
                                                </Button>
                                            )}
                                            {bike.status !== 'on_rent' && bike.status !== 'rented' && (
                                                <Button
                                                    variant="outlined"
                                                    size="small"
                                                    color={bike.status === 'in_service' || bike.status === 'maintenance' ? 'success' : 'warning'}
                                                    fullWidth={isManager}
                                                    startIcon={<BuildCircleIcon />}
                                                    onClick={() => router.post(`/admin/bikes/${bike.id}/toggle-maintenance`, {}, { preserveScroll: true })}
                                                    sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, flex: 1 }}
                                                >
                                                    {bike.status === 'in_service' || bike.status === 'maintenance' ? 'Set Available' : 'Maintenance'}
                                                </Button>
                                            )}
                                            <Button
                                                variant="outlined"
                                                size="small"
                                                color="info"
                                                fullWidth={isManager && (bike.status === 'on_rent' || bike.status === 'rented')}
                                                startIcon={<CloudUploadIcon />}
                                                onClick={() => {
                                                    setSelectedBikeForDoc(bike);
                                                    setDocType('rc');
                                                    setDocFile(null);
                                                    setDocExpiryDate('');
                                                    setUploadDocModalOpen(true);
                                                }}
                                                sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, flex: 1 }}
                                            >
                                                Upload Doc
                                            </Button>
                                            {!isManager && (
                                                <>
                                                    <Button
                                                        component={Link}
                                                        href={`/admin/bikes/${bike.id}/edit`}
                                                        variant="outlined"
                                                        size="small"
                                                        startIcon={<EditIcon />}
                                                        sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600 }}
                                                    >
                                                        Edit
                                                    </Button>
                                                    <IconButton
                                                        size="small"
                                                        color="error"
                                                        onClick={() => {
                                                            setBikeToDelete(bike);
                                                            setDeleteModalOpen(true);
                                                        }}
                                                    >
                                                        <DeleteIcon fontSize="small" />
                                                    </IconButton>
                                                </>
                                            )}
                                        </Box>
                                    </CardContent>
                                </Card>
                            </Grid>
                        ))
                    ) : (
                        <Grid size={{ xs: 12 }}>
                            <Paper sx={{ p: 6, textAlign: 'center', borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
                                <Typography variant="body1" sx={{ color: 'text.secondary' }}>
                                    No bikes found matching your criteria.
                                </Typography>
                            </Paper>
                        </Grid>
                    )}
                </Grid>
            )}

            {/* Bulk CSV Import Dialog Modal */}
            <Dialog
                open={importModalOpen}
                onClose={() => !isImporting && setImportModalOpen(false)}
                maxWidth="sm"
                fullWidth
                PaperProps={{ sx: { overflowX: 'hidden', borderRadius: 3 } }}
            >
                <DialogTitle sx={{ m: 0, p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="h6" sx={{ fontWeight: 800 }}>
                        Bulk Fleet Onboarding via CSV
                    </Typography>
                    <IconButton
                        aria-label="close"
                        onClick={() => setImportModalOpen(false)}
                        disabled={isImporting}
                        size="small"
                    >
                        <CloseIcon />
                    </IconButton>
                </DialogTitle>

                <DialogContent dividers sx={{ p: 3, overflowX: 'hidden' }}>
                    {importError && (
                        <Alert severity="error" sx={{ mb: 2 }}>
                            {importError}
                        </Alert>
                    )}

                    <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                        Upload a CSV file containing bike specifications, registration numbers, hub assignments, and pricing.
                    </Typography>

                    {/* Dropzone */}
                    <Box
                        sx={{
                            border: '2px dashed',
                            borderColor: importFile ? 'primary.main' : 'divider',
                            borderRadius: 3,
                            p: 4,
                            textAlign: 'center',
                            bgcolor: importFile ? 'primary.50' : 'background.default',
                            cursor: 'pointer',
                            mb: 2.5,
                        }}
                        component="label"
                    >
                        <input
                            type="file"
                            hidden
                            accept=".csv,text/csv"
                            onChange={(e) => {
                                setImportFile(e.target.files[0] || null);
                                setImportError('');
                            }}
                            disabled={isImporting}
                        />
                        <CloudUploadIcon sx={{ fontSize: 48, color: importFile ? 'primary.main' : 'text.disabled', mb: 1 }} />
                        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                            {importFile ? importFile.name : 'Click to select or drop CSV file here'}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mt: 0.5 }}>
                            {importFile ? `${(importFile.size / 1024).toFixed(1)} KB` : 'CSV format required with standard column headers'}
                        </Typography>
                    </Box>

                    {/* Download Sample CSV Action */}
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', bgcolor: 'background.paper', p: 1.5, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                        <Box>
                            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                                Standard CSV Template
                            </Typography>
                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                Pre-formatted with required headers and demo rows
                            </Typography>
                        </Box>
                        <Button
                            href="/admin/bikes/export-sample-csv"
                            size="small"
                            variant="outlined"
                            startIcon={<DownloadIcon />}
                            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2 }}
                        >
                            Download Sample
                        </Button>
                    </Box>
                </DialogContent>

                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={() => setImportModalOpen(false)} disabled={isImporting} sx={{ textTransform: 'none' }}>
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        color="secondary"
                        onClick={handleImportSubmit}
                        disabled={!importFile || isImporting}
                        startIcon={isImporting ? <CircularProgress size={18} color="inherit" /> : <UploadFileIcon />}
                        sx={{ textTransform: 'none', fontWeight: 700, px: 3, borderRadius: 2 }}
                    >
                        {isImporting ? 'Processing Import...' : 'Import Bikes'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Bulk Pricing Manager Modal */}
            <Dialog
                open={bulkPricingOpen}
                onClose={() => !isBulkSubmitting && setBulkPricingOpen(false)}
                maxWidth="sm"
                fullWidth
                PaperProps={{ sx: { overflowX: 'hidden', borderRadius: 3 } }}
            >
                <form onSubmit={handleBulkPricingSubmit}>
                    <DialogTitle sx={{ m: 0, p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Box>
                            <Typography variant="h6" sx={{ fontWeight: 800 }}>
                                Bulk Fleet Price Update
                            </Typography>
                            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                Updating {selectedBikeIds.length} selected vehicle{selectedBikeIds.length === 1 ? '' : 's'}
                            </Typography>
                        </Box>
                        <IconButton
                            aria-label="close"
                            onClick={() => setBulkPricingOpen(false)}
                            disabled={isBulkSubmitting}
                            size="small"
                        >
                            <CloseIcon />
                        </IconButton>
                    </DialogTitle>

                    <DialogContent dividers sx={{ p: 3, overflowX: 'hidden' }}>
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                            <Box>
                                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                                    Pricing Strategy
                                </Typography>
                                <ToggleButtonGroup
                                    value={bulkType}
                                    exclusive
                                    onChange={(e, val) => val && setBulkType(val)}
                                    fullWidth
                                    size="small"
                                >
                                    <ToggleButton value="flat" sx={{ textTransform: 'none', fontWeight: 600 }}>
                                        Flat Override (₹)
                                    </ToggleButton>
                                    <ToggleButton value="amount_hike" sx={{ textTransform: 'none', fontWeight: 600 }}>
                                        +₹ Flat Hike
                                    </ToggleButton>
                                    <ToggleButton value="percent_hike" sx={{ textTransform: 'none', fontWeight: 600 }}>
                                        +% Percent Hike
                                    </ToggleButton>
                                </ToggleButtonGroup>
                            </Box>

                            <Box>
                                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                                    Apply Update To
                                </Typography>
                                <ToggleButtonGroup
                                    value={bulkApplyTo}
                                    exclusive
                                    onChange={(e, val) => val && setBulkApplyTo(val)}
                                    fullWidth
                                    size="small"
                                >
                                    <ToggleButton value="both" sx={{ textTransform: 'none', fontWeight: 600 }}>
                                        Both Weekday & Weekend
                                    </ToggleButton>
                                    <ToggleButton value="weekday_only" sx={{ textTransform: 'none', fontWeight: 600 }}>
                                        Weekday Only
                                    </ToggleButton>
                                    <ToggleButton value="weekend_only" sx={{ textTransform: 'none', fontWeight: 600 }}>
                                        Weekend Only
                                    </ToggleButton>
                                </ToggleButtonGroup>
                            </Box>

                            <Grid container spacing={2} disableEqualOverflow>
                                {(bulkApplyTo === 'both' || bulkApplyTo === 'weekday_only') && (
                                    <Grid size={{ xs: 12, sm: bulkApplyTo === 'both' ? 6 : 12 }}>
                                        <TextField
                                            label={bulkType === 'flat' ? 'New Weekday Rate (₹)' : bulkType === 'amount_hike' ? 'Weekday Hike (+₹)' : 'Weekday Hike (+%)'}
                                            type="number"
                                            fullWidth
                                            required
                                            value={bulkWeekdayAmount}
                                            onChange={(e) => setBulkWeekdayAmount(e.target.value)}
                                            slotProps={{
                                                input: {
                                                    startAdornment: bulkType !== 'percent_hike' ? <InputAdornment position="start">₹</InputAdornment> : null,
                                                    endAdornment: bulkType === 'percent_hike' ? <InputAdornment position="end">%</InputAdornment> : null,
                                                }
                                            }}
                                            InputProps={{
                                                startAdornment: bulkType !== 'percent_hike' ? <InputAdornment position="start">₹</InputAdornment> : null,
                                                endAdornment: bulkType === 'percent_hike' ? <InputAdornment position="end">%</InputAdornment> : null,
                                            }}
                                        />
                                    </Grid>
                                )}
                                {(bulkApplyTo === 'both' || bulkApplyTo === 'weekend_only') && (
                                    <Grid size={{ xs: 12, sm: bulkApplyTo === 'both' ? 6 : 12 }}>
                                        <TextField
                                            label={bulkType === 'flat' ? 'New Weekend Rate (₹)' : bulkType === 'amount_hike' ? 'Weekend Hike (+₹)' : 'Weekend Hike (+%)'}
                                            type="number"
                                            fullWidth
                                            required
                                            value={bulkWeekendAmount}
                                            onChange={(e) => setBulkWeekendAmount(e.target.value)}
                                            slotProps={{
                                                input: {
                                                    startAdornment: bulkType !== 'percent_hike' ? <InputAdornment position="start">₹</InputAdornment> : null,
                                                    endAdornment: bulkType === 'percent_hike' ? <InputAdornment position="end">%</InputAdornment> : null,
                                                }
                                            }}
                                            InputProps={{
                                                startAdornment: bulkType !== 'percent_hike' ? <InputAdornment position="start">₹</InputAdornment> : null,
                                                endAdornment: bulkType === 'percent_hike' ? <InputAdornment position="end">%</InputAdornment> : null,
                                            }}
                                        />
                                    </Grid>
                                )}
                            </Grid>

                            <Alert severity="info" sx={{ borderRadius: 2 }}>
                                {bulkType === 'flat' && 'Sets the exact daily rate across all selected vehicles.'}
                                {bulkType === 'amount_hike' && 'Adds a fixed rupee amount on top of each vehicle’s current daily rate.'}
                                {bulkType === 'percent_hike' && 'Applies a percentage surge multiplier on each vehicle’s current daily rate.'}
                            </Alert>
                        </Box>
                    </DialogContent>

                    <DialogActions sx={{ p: 2.5 }}>
                        <Button onClick={() => setBulkPricingOpen(false)} disabled={isBulkSubmitting} sx={{ textTransform: 'none' }}>
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            variant="contained"
                            color="primary"
                            disabled={isBulkSubmitting || (!bulkWeekdayAmount && !bulkWeekendAmount)}
                            startIcon={isBulkSubmitting ? <CircularProgress size={18} color="inherit" /> : <TrendingUpIcon />}
                            sx={{ textTransform: 'none', fontWeight: 700, px: 3, borderRadius: 2 }}
                        >
                            {isBulkSubmitting ? 'Updating Rates...' : `Apply to ${selectedBikeIds.length} Bikes`}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog
                open={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                maxWidth="xs"
                fullWidth
                PaperProps={{ sx: { overflowX: 'hidden', borderRadius: 3 } }}
            >
                <DialogTitle sx={{ fontWeight: 800 }}>Confirm Decommission</DialogTitle>
                <DialogContent sx={{ overflowX: 'hidden' }}>
                    <Typography variant="body2">
                        Are you sure you want to remove <strong>{bikeToDelete?.brand} {bikeToDelete?.model_name}</strong> ({bikeToDelete?.registration_number}) from the fleet inventory?
                    </Typography>
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={() => setDeleteModalOpen(false)} sx={{ textTransform: 'none' }}>
                        Cancel
                    </Button>
                    <Button onClick={confirmDelete} color="error" variant="contained" sx={{ textTransform: 'none', fontWeight: 700 }}>
                        Confirm Delete
                    </Button>
                </DialogActions>
            </Dialog>
            {/* Quick Document Upload Modal */}
            <Dialog
                open={uploadDocModalOpen}
                onClose={() => !isUploadingDoc && setUploadDocModalOpen(false)}
                maxWidth="xs"
                fullWidth
                PaperProps={{ sx: { overflowX: 'hidden', borderRadius: 3 } }}
            >
                <form onSubmit={handleUploadDocSubmit}>
                    <DialogTitle sx={{ m: 0, p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="h6" sx={{ fontWeight: 800 }}>
                            Upload Compliance Doc
                        </Typography>
                        <IconButton size="small" onClick={() => setUploadDocModalOpen(false)}>
                            <CloseIcon fontSize="small" />
                        </IconButton>
                    </DialogTitle>
                    <DialogContent dividers sx={{ p: 2.5, overflowX: 'hidden' }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 2 }}>
                            Vehicle: <strong>{selectedBikeForDoc?.registration_number}</strong> ({selectedBikeForDoc?.brand} {selectedBikeForDoc?.model_name})
                        </Typography>
                        <Stack spacing={2}>
                            <TextField
                                select
                                label="Document Type"
                                value={docType}
                                onChange={(e) => setDocType(e.target.value)}
                                size="small"
                                fullWidth
                                required
                            >
                                <MenuItem value="rc">Registration Certificate (RC)</MenuItem>
                                <MenuItem value="insurance">Insurance Policy</MenuItem>
                                <MenuItem value="emission">Emission Certificate (PUC)</MenuItem>
                            </TextField>
                            <TextField
                                type="date"
                                label="Expiry Date"
                                value={docExpiryDate}
                                onChange={(e) => setDocExpiryDate(e.target.value)}
                                InputLabelProps={{ shrink: true }}
                                size="small"
                                fullWidth
                                required
                            />
                            <Button
                                variant="outlined"
                                component="label"
                                startIcon={<CloudUploadIcon />}
                                fullWidth
                                sx={{ py: 1.2, borderRadius: 2, textTransform: 'none' }}
                            >
                                {docFile ? docFile.name : 'Select File (PDF, PNG, JPG)'}
                                <input
                                    type="file"
                                    hidden
                                    accept=".pdf,.png,.jpg,.jpeg"
                                    onChange={async (e) => {
                                        const raw = e.target.files?.[0] || null;
                                        if (!raw) {
                                            setDocFile(null);
                                            return;
                                        }
                                        const res = await compressImageFile(raw);
                                        setDocFile(res.file);
                                    }}
                                    required
                                />
                            </Button>
                        </Stack>
                    </DialogContent>
                    <DialogActions sx={{ p: 2 }}>
                        <Button onClick={() => setUploadDocModalOpen(false)} disabled={isUploadingDoc} sx={{ textTransform: 'none' }}>
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            variant="contained"
                            disabled={!docFile || isUploadingDoc}
                            sx={{ textTransform: 'none', fontWeight: 700 }}
                        >
                            {isUploadingDoc ? <CircularProgress size={20} color="inherit" /> : 'Upload & Verify'}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>

            {/* Row Actions Dropdown Menu */}
            <Menu
                anchorEl={rowActionMenu.anchorEl}
                open={Boolean(rowActionMenu.anchorEl)}
                onClose={() => setRowActionMenu({ anchorEl: null, bike: null })}
                PaperProps={{ sx: { borderRadius: 2, minWidth: 210, boxShadow: '0 8px 24px rgba(0,0,0,0.16)' } }}
            >
                {rowActionMenu.bike && [
                    <MenuItem
                        key="upload-doc"
                        onClick={() => {
                            const targetBike = rowActionMenu.bike;
                            setRowActionMenu({ anchorEl: null, bike: null });
                            setSelectedBikeForDoc(targetBike);
                            setDocType('rc');
                            setDocFile(null);
                            setDocExpiryDate('');
                            setUploadDocModalOpen(true);
                        }}
                    >
                        <ListItemIcon><CloudUploadIcon fontSize="small" color="info" /></ListItemIcon>
                        <ListItemText>Upload Compliance Doc</ListItemText>
                    </MenuItem>,
                    rowActionMenu.bike.status === 'on_rent' && !isManager && (
                        <MenuItem
                            key="mark-available"
                            onClick={() => {
                                const id = rowActionMenu.bike.id;
                                setRowActionMenu({ anchorEl: null, bike: null });
                                router.put(`/admin/bikes/${id}`, { status: 'available' }, { preserveScroll: true });
                            }}
                        >
                            <ListItemIcon><CheckIcon fontSize="small" color="success" /></ListItemIcon>
                            <ListItemText>Mark Available</ListItemText>
                        </MenuItem>
                    ),
                    rowActionMenu.bike.status !== 'on_rent' && rowActionMenu.bike.status !== 'rented' && (
                        <MenuItem
                            key="toggle-maintenance"
                            onClick={() => {
                                const id = rowActionMenu.bike.id;
                                setRowActionMenu({ anchorEl: null, bike: null });
                                router.post(`/admin/bikes/${id}/toggle-maintenance`, {}, { preserveScroll: true });
                            }}
                        >
                            <ListItemIcon><BuildCircleIcon fontSize="small" color="warning" /></ListItemIcon>
                            <ListItemText>
                                {rowActionMenu.bike.status === 'in_service' || rowActionMenu.bike.status === 'maintenance'
                                    ? 'Set as Available'
                                    : 'Toggle Maintenance'}
                            </ListItemText>
                        </MenuItem>
                    ),
                    <MenuItem
                        key="relocate"
                        onClick={() => {
                            setRowActionMenu({ anchorEl: null, bike: null });
                            setWorkspaceTab('relocations');
                        }}
                    >
                        <ListItemIcon><SwapHorizontalCircleIcon fontSize="small" color="primary" /></ListItemIcon>
                        <ListItemText>Transfer / Relocate Hub</ListItemText>
                    </MenuItem>,
                    !isManager && (
                        <MenuItem
                            key="delete"
                            onClick={() => {
                                const targetBike = rowActionMenu.bike;
                                setRowActionMenu({ anchorEl: null, bike: null });
                                setBikeToDelete(targetBike);
                                setDeleteModalOpen(true);
                            }}
                            sx={{ color: 'error.main' }}
                        >
                            <ListItemIcon><DeleteIcon fontSize="small" color="error" /></ListItemIcon>
                            <ListItemText>Delete Bike</ListItemText>
                        </MenuItem>
                    ),
                ].filter(Boolean)}
            </Menu>
                </>
            )}

            {/* Slide-over Drawer for + Add New Bike */}
            <Drawer
                anchor="right"
                open={addDrawerOpen}
                onClose={() => setAddDrawerOpen(false)}
                PaperProps={{ sx: { width: { xs: '100%', sm: 460 }, p: 3, overflowX: 'hidden' } }}
            >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Typography variant="h6" fontWeight={800}>Add New Bike to Fleet</Typography>
                    <IconButton onClick={() => setAddDrawerOpen(false)} size="small"><CloseIcon /></IconButton>
                </Box>
                <Divider sx={{ mb: 2.5 }} />
                {Object.keys(addBikeForm.errors).length > 0 && (
                    <Alert severity="error" sx={{ mb: 2 }}>{Object.values(addBikeForm.errors)[0]}</Alert>
                )}
                <Box component="form" onSubmit={handleAddBikeSubmit}>
                    <Stack spacing={2}>
                        <Grid container spacing={1.5}>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <TextField label="Brand" size="small" fullWidth required value={addBikeForm.data.brand} onChange={(e) => addBikeForm.setData('brand', e.target.value)} placeholder="Honda" />
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <TextField label="Model Name" size="small" fullWidth required value={addBikeForm.data.model_name} onChange={(e) => addBikeForm.setData('model_name', e.target.value)} placeholder="Activa 6G" />
                            </Grid>
                        </Grid>
                        <TextField label="Registration Number" size="small" fullWidth required value={addBikeForm.data.registration_number} onChange={(e) => addBikeForm.setData('registration_number', e.target.value.toUpperCase())} placeholder="KA47AB1234" />
                        <Grid container spacing={1.5}>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <TextField select label="Category" size="small" fullWidth required value={addBikeForm.data.category_id} onChange={(e) => addBikeForm.setData('category_id', e.target.value)}>
                                    {categories.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
                                </TextField>
                            </Grid>
                            <Grid size={{ xs: 12, sm: 6 }}>
                                <TextField select label="Home & Current Hub" size="small" fullWidth required value={addBikeForm.data.home_store_id} onChange={(e) => addBikeForm.setData((p) => ({ ...p, home_store_id: e.target.value, current_store_id: e.target.value }))}>
                                    {stores.map((s) => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
                                </TextField>
                            </Grid>
                        </Grid>
                        <Grid container spacing={1.5}>
                            <Grid size={{ xs: 6 }}>
                                <TextField select label="Fuel Type" size="small" fullWidth value={addBikeForm.data.fuel_type} onChange={(e) => addBikeForm.setData('fuel_type', e.target.value)}>
                                    <MenuItem value="petrol">Petrol</MenuItem>
                                    <MenuItem value="electric">Electric</MenuItem>
                                </TextField>
                            </Grid>
                            <Grid size={{ xs: 6 }}>
                                <TextField select label="Transmission" size="small" fullWidth value={addBikeForm.data.transmission} onChange={(e) => addBikeForm.setData('transmission', e.target.value)}>
                                    <MenuItem value="gearless">Gearless / Scooter</MenuItem>
                                    <MenuItem value="manual">Manual / Geared</MenuItem>
                                </TextField>
                            </Grid>
                        </Grid>
                        <Grid container spacing={1.5}>
                            <Grid size={{ xs: 4 }}>
                                <TextField label="Weekday Rate (₹)" type="number" size="small" fullWidth value={addBikeForm.data.base_daily_rate_override} onChange={(e) => addBikeForm.setData('base_daily_rate_override', e.target.value)} />
                            </Grid>
                            <Grid size={{ xs: 4 }}>
                                <TextField label="Weekend Rate (₹)" type="number" size="small" fullWidth value={addBikeForm.data.weekend_daily_rate_override} onChange={(e) => addBikeForm.setData('weekend_daily_rate_override', e.target.value)} />
                            </Grid>
                            <Grid size={{ xs: 4 }}>
                                <TextField label="Deposit (₹)" type="number" size="small" fullWidth value={addBikeForm.data.deposit_amount_override} onChange={(e) => addBikeForm.setData('deposit_amount_override', e.target.value)} />
                            </Grid>
                        </Grid>
                        <Button type="submit" variant="contained" size="large" disabled={addBikeForm.processing} sx={{ borderRadius: 2, fontWeight: 700, textTransform: 'none' }}>
                            {addBikeForm.processing ? 'Saving Bike...' : 'Add Bike to Fleet'}
                        </Button>
                    </Stack>
                </Box>
            </Drawer>
        </AdminLayout>
    );
}
