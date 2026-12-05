import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    Alert, Box, Button, Card, CardContent, Chip, Dialog, DialogActions,
    DialogContent, DialogTitle, FormControlLabel, Checkbox, MenuItem,
    Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
    TextField, Typography, Pagination, CircularProgress,
} from '@mui/material';
import SwapHorizontalCircleIcon from '@mui/icons-material/SwapHorizontalCircle';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import AdminLayout from '../../../Layouts/AdminLayout';

export default function RelocationsIndex({
    tasks = { data: [], current_page: 1, last_page: 1, total: 0 },
    stores = [], filters = {}, can_confirm = false, embedded = false,
}) {
    const [selected, setSelected] = useState(null);
    const [confirmed, setConfirmed] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [dismissTask, setDismissTask] = useState(null);
    const [dismissReason, setDismissReason] = useState('');

    const close = () => {
        if (submitting) return;
        setSelected(null);
        setConfirmed(false);
        setError('');
    };

    const submitReceipt = () => {
        if (!selected || !confirmed || !can_confirm || submitting) return;
        setSubmitting(true);
        setError('');
        router.post(`/admin/relocations/${selected.id}/confirm-receipt`, {
            destination_store_id: selected.required_store_id,
            physical_receipt_confirmed: true,
        }, {
            preserveScroll: true,
            onSuccess: () => {
                setSelected(null);
                setConfirmed(false);
                setError('');
            },
            onError: (errors) => setError(Object.values(errors || {}).join(' ') || 'Unable to confirm this transfer.'),
            onFinish: () => setSubmitting(false),
        });
    };

    const dismissAlert = () => {
        if (!dismissTask || submitting || dismissReason.trim().length < 10) return;
        setSubmitting(true);
        setError('');
        router.post(`/admin/relocations/${dismissTask.id}/dismiss`, {
            reason: dismissReason.trim(),
        }, {
            preserveScroll: true,
            onSuccess: () => {
                setDismissTask(null);
                setDismissReason('');
                setError('');
            },
            onError: (errors) => setError(Object.values(errors || {}).join(' ') || 'Unable to dismiss this task.'),
            onFinish: () => setSubmitting(false),
        });
    };

    const storeName = (id) => stores.find((store) => Number(store.id) === Number(id))?.name || `Branch #${id}`;
    const filterStore = (id) => router.get('/admin/relocations', id ? { store_id: id } : {}, { preserveState: true });
    const selectPage = (_, page) => router.get('/admin/relocations', {
        ...(filters.store_id ? { store_id: filters.store_id } : {}), page,
    }, { preserveState: true, preserveScroll: true });

    const content = (
        <>
            {!embedded && <Head title="Bike Relocations - GK WhizWheel" />}
            <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} sx={{ mb: 3 }}>
                <Box>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                        <SwapHorizontalCircleIcon color="primary" />
                        <Typography variant="h5" fontWeight={800}>Fleet relocation tasks</Typography>
                    </Stack>
                    <Typography variant="body2" color="text.secondary">Resolve vehicle location conflicts before the next confirmed pickup. Confirmation requires physical receipt.</Typography>
                </Box>
                <Button component={Link} href="/admin/dashboard" startIcon={<ArrowBackIcon />} variant="outlined">Dashboard</Button>
            </Stack>

            <Card variant="outlined" sx={{ borderRadius: 3 }}>
                <CardContent sx={{ pb: 1 }}>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ sm: 'center' }}>
                        <Stack spacing={0.5}>
                            <Typography fontWeight={800}>Pending relocations <Chip size="small" label={tasks.total || 0} sx={{ ml: 1 }} /></Typography>
                            <Typography color="text.secondary" variant="caption">Assignments are filtered to your permitted branches.</Typography>
                        </Stack>
                        <TextField label="Required pickup branch" select size="small" value={filters.store_id || ''} sx={{ minWidth: 220 }} onChange={(e) => filterStore(e.target.value)}>
                            <MenuItem value="">All accessible branches</MenuItem>
                            {stores.map((store) => <MenuItem key={store.id} value={String(store.id)}>{store.name}</MenuItem>)}
                        </TextField>
                    </Stack>
                </CardContent>
                {/* Mobile Relocation Cards (< md) */}
                <div className="md:hidden px-4 pb-4 space-y-2.5">
                    {(tasks.data || []).map((task) => (
                        <div key={`m-${task.id}`} className="rounded-xl border border-slate-200 dark:border-white/10 p-3 bg-slate-50/70 dark:bg-slate-900/50">
                            <div className="flex items-start justify-between gap-2 mb-1.5">
                                <div className="min-w-0">
                                    <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">{task.bike_registration || `Bike #${task.bike_id}`}</p>
                                    <p className="text-xs text-slate-500">Task #{task.id} · {task.affected_booking_reference || `#${task.affected_booking_id}`}</p>
                                </div>
                                <Chip
                                    size="small"
                                    color={task.status === 'in_transit' ? 'primary' : 'default'}
                                    variant={task.status === 'in_transit' ? 'filled' : 'outlined'}
                                    label={task.status === 'in_transit' ? 'In Transit' : 'Pending'}
                                    sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700 }}
                                />
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300 mb-2">
                                {storeName(task.from_store_id)} → <strong>{storeName(task.required_store_id)}</strong> · {task.pickup_date || '—'}
                            </p>
                            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/80 dark:border-white/10">
                                {task.status === 'open' && (
                                    <Button variant="outlined" size="small" color="info" onClick={() => router.post(`/admin/relocations/${task.id}/status`, { status: 'in_transit' }, { preserveScroll: true })} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}>
                                        Start Transit
                                    </Button>
                                )}
                                {task.status === 'in_transit' && (
                                    <Button variant="contained" size="small" color="success" onClick={() => router.post(`/admin/relocations/${task.id}/status`, { status: 'completed' }, { preserveScroll: true })} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}>
                                        Complete Receipt
                                    </Button>
                                )}
                                {can_confirm && (
                                    <>
                                        <Button variant="outlined" size="small" onClick={() => { setSelected(task); setConfirmed(false); setError(''); }} sx={{ textTransform: 'none', borderRadius: 2 }}>Confirm receipt</Button>
                                        <Button size="small" color="inherit" onClick={() => { setDismissTask(task); setDismissReason(''); setError(''); }} sx={{ textTransform: 'none', borderRadius: 2 }}>Dismiss</Button>
                                    </>
                                )}
                            </div>
                        </div>
                    ))}
                    {(!tasks.data || tasks.data.length === 0) && (
                        <Box py={4} textAlign="center">
                            <CheckCircleIcon color="success" sx={{ fontSize: 30, mb: 0.5 }} />
                            <Typography fontWeight={700} variant="body2">No pending relocations</Typography>
                        </Box>
                    )}
                </div>

                <TableContainer sx={{ display: { xs: 'none', md: 'block' }, overflowX: 'auto' }}>
                    <Table size="small" aria-label="Pending bike relocation tasks">
                        <TableHead>
                            <TableRow>
                                <TableCell>Bike</TableCell>
                                <TableCell>Current branch</TableCell>
                                <TableCell>Required branch</TableCell>
                                <TableCell>Upcoming booking</TableCell>
                                <TableCell>Pickup date</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell align="right">Action</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {(tasks.data || []).map((task) => (
                                <TableRow key={task.id} hover>
                                    <TableCell>
                                        <Typography fontWeight={700} variant="body2">{task.bike_registration || `Bike #${task.bike_id}`}</Typography>
                                        <Typography variant="caption" color="text.secondary">Task #{task.id}</Typography>
                                    </TableCell>
                                    <TableCell>{storeName(task.from_store_id)}</TableCell>
                                    <TableCell><Chip size="small" color="warning" variant="outlined" label={storeName(task.required_store_id)} /></TableCell>
                                    <TableCell>{task.affected_booking_reference || `#${task.affected_booking_id}`}</TableCell>
                                    <TableCell>{task.pickup_date || '—'}</TableCell>
                                    <TableCell>
                                        <Chip
                                            size="small"
                                            color={task.status === 'in_transit' ? 'primary' : 'default'}
                                            variant={task.status === 'in_transit' ? 'filled' : 'outlined'}
                                            label={task.status === 'in_transit' ? 'In Transit' : 'Pending'}
                                            sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700 }}
                                        />
                                    </TableCell>
                                    <TableCell align="right">
                                        <Stack direction="row" spacing={1} justifyContent="flex-end" alignItems="center">
                                            {task.status === 'open' && (
                                                <Button
                                                    variant="outlined"
                                                    size="small"
                                                    color="info"
                                                    onClick={() => router.post(`/admin/relocations/${task.id}/status`, { status: 'in_transit' }, { preserveScroll: true })}
                                                    sx={{ textTransform: 'none', fontWeight: 600, py: 0.2 }}
                                                >
                                                    Start Transit
                                                </Button>
                                            )}
                                            {task.status === 'in_transit' && (
                                                <Button
                                                    variant="contained"
                                                    size="small"
                                                    color="success"
                                                    onClick={() => router.post(`/admin/relocations/${task.id}/status`, { status: 'completed' }, { preserveScroll: true })}
                                                    sx={{ textTransform: 'none', fontWeight: 600, py: 0.2 }}
                                                >
                                                    Complete Receipt
                                                </Button>
                                            )}
                                            {can_confirm && (
                                                <>
                                                    <Button variant="outlined" size="small" onClick={() => { setSelected(task); setConfirmed(false); setError(''); }}>Confirm receipt</Button>
                                                    <Button size="small" color="inherit" onClick={() => { setDismissTask(task); setDismissReason(''); setError(''); }}>Dismiss obsolete</Button>
                                                </>
                                            )}
                                        </Stack>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {(!tasks.data || tasks.data.length === 0) && (
                                <TableRow><TableCell colSpan={7}>
                                    <Box py={5} textAlign="center">
                                        <CheckCircleIcon color="success" sx={{ fontSize: 32, mb: 1 }} />
                                        <Typography fontWeight={700}>No pending relocations</Typography>
                                        <Typography variant="body2" color="text.secondary">There are no outstanding pickup-location conflicts for the selected branch.</Typography>
                                    </Box>
                                </TableCell></TableRow>
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
                {(tasks.last_page || 1) > 1 && (
                    <Stack alignItems="center" sx={{ py: 2 }}>
                        <Pagination count={tasks.last_page} page={tasks.current_page} onChange={selectPage} />
                    </Stack>
                )}
            </Card>

            <Dialog
                open={Boolean(selected)}
                onClose={close}
                maxWidth="sm"
                fullWidth
                PaperProps={{
                    sx: { borderRadius: 3, overflowX: 'hidden' },
                }}
            >
                <DialogTitle sx={{ fontWeight: 800 }}>Confirm physical bike receipt</DialogTitle>
                <DialogContent dividers sx={{ overflowX: 'hidden' }}>
                    <Stack spacing={2}>
                        <Alert severity="warning">Confirm only after the bike is physically present at the receiving branch. This action updates its operational location.</Alert>
                        <Typography variant="body2">Bike: <strong>{selected?.bike_registration || `#${selected?.bike_id}`}</strong></Typography>
                        <Typography variant="body2">Receiving branch: <strong>{selected ? storeName(selected.required_store_id) : ''}</strong></Typography>
                        <Typography variant="body2">Affected pickup: <strong>{selected?.affected_booking_reference}</strong> ({selected?.pickup_date})</Typography>
                        <FormControlLabel control={<Checkbox checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />} label="I have verified that this bike is physically at the required branch." />
                        {error && <Alert severity="error">{error}</Alert>}
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={close} disabled={submitting}>Cancel</Button>
                    <Button color="primary" variant="contained" onClick={submitReceipt} disabled={!confirmed || submitting} startIcon={submitting ? <CircularProgress size={16} /> : <CheckCircleIcon />}>
                        Confirm receipt
                    </Button>
                </DialogActions>
            </Dialog>

            <Dialog
                open={Boolean(dismissTask)}
                onClose={() => { if (!submitting) { setDismissTask(null); setError(''); } }}
                maxWidth="sm"
                fullWidth
                PaperProps={{
                    sx: { borderRadius: 3, overflowX: 'hidden' },
                }}
            >
                <DialogTitle sx={{ fontWeight: 800 }}>Dismiss an obsolete relocation alert</DialogTitle>
                <DialogContent dividers sx={{ overflowX: 'hidden' }}>
                    <Stack spacing={2}>
                        <Alert severity="info">Only an alert whose affected booking is no longer active can be dismissed. This does not move the bike.</Alert>
                        <Typography variant="body2">Task #{dismissTask?.id}: {dismissTask?.affected_booking_reference}</Typography>
                        <TextField label="Reason for dismissal" value={dismissReason} onChange={(event) => setDismissReason(event.target.value)}
                            fullWidth multiline minRows={2} inputProps={{ maxLength: 500 }}
                            helperText="Required: at least 10 characters. The reason will be recorded in the audit log." />
                        {error && <Alert severity="error">{error}</Alert>}
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={() => { setDismissTask(null); setError(''); }} disabled={submitting}>Cancel</Button>
                    <Button variant="contained" color="warning" disabled={submitting || dismissReason.trim().length < 10}
                        onClick={dismissAlert}>Dismiss obsolete task</Button>
                </DialogActions>
            </Dialog>
        </>
    );

    return embedded ? content : <AdminLayout title="Bike Relocations">{content}</AdminLayout>;
}
