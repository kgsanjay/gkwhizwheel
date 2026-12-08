import React, { useEffect, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import axios from 'axios';
import AdminLayout from '@/Layouts/AdminLayout';
import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    CircularProgress,
    Collapse,
    Divider,
    FormControl,
    Grid,
    InputLabel,
    MenuItem,
    Select,
    Switch,
    Tab,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Tabs,
    TextField,
    ToggleButton,
    ToggleButtonGroup,
    Typography,
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import SpeedIcon from '@mui/icons-material/Speed';
import DownloadIcon from '@mui/icons-material/Download';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweep';
import BackupIcon from '@mui/icons-material/Backup';
import BuildIcon from '@mui/icons-material/Build';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import HistoryIcon from '@mui/icons-material/History';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';

const statusColor = (status) => {
    if (status === 'ok' || status === 'healthy') return 'success';
    if (status === 'warning') return 'warning';
    return 'error';
};

const statusDotClass = (status) => {
    if (status === 'ok' || status === 'healthy') return 'bg-emerald-500';
    if (status === 'warning') return 'bg-amber-500';
    return 'bg-rose-500';
};

function ProbeCard({ title, items, onHeal, healingKey }) {
    return (
        <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
                <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>
                    {title}
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                    {(items || []).map((item) => (
                        <Box
                            key={item.key}
                            sx={{
                                p: 1.5,
                                borderRadius: 2.5,
                                border: '1px solid',
                                borderColor: 'divider',
                                bgcolor: 'background.default',
                            }}
                        >
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
                                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${statusDotClass(item.status)}`} />
                                    <Typography variant="body2" fontWeight={700} noWrap>
                                        {item.label}
                                    </Typography>
                                </Box>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexShrink: 0 }}>
                                    <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
                                        {item.latency_ms} ms
                                    </span>
                                    <Chip
                                        size="small"
                                        label={String(item.status || 'ok').toUpperCase()}
                                        color={statusColor(item.status)}
                                        sx={{ fontWeight: 800, height: 20, fontSize: '0.65rem' }}
                                    />
                                </Box>
                            </Box>

                            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.75, lineHeight: 1.45 }}>
                                {item.detail}
                            </Typography>

                            {item.hint && (
                                <div className="mt-1.5 flex items-start gap-1.5 rounded-lg bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-700/40 px-2.5 py-1.5 text-[11px] text-amber-900 dark:text-amber-200">
                                    <WarningAmberIcon sx={{ fontSize: 14, mt: '1px', flexShrink: 0, color: '#D97706' }} />
                                    <span>{item.hint}</span>
                                </div>
                            )}

                            {item.heal_action && (
                                <Box sx={{ mt: 1 }}>
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        color="warning"
                                        startIcon={healingKey === item.heal_action ? <CircularProgress size={12} /> : <AutoFixHighIcon sx={{ fontSize: 14 }} />}
                                        disabled={healingKey === item.heal_action}
                                        onClick={() => onHeal(item.heal_action)}
                                        sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.72rem', borderRadius: 2 }}
                                    >
                                        {item.heal_action === 'heartbeat' ? 'Ping Heartbeat Now' : 'Seed Live Services'}
                                    </Button>
                                </Box>
                            )}
                        </Box>
                    ))}
                </Box>
            </CardContent>
        </Card>
    );
}

export default function SystemHealthIndex({
    health: initialHealth,
    vitals_summary: initialVitals,
    log_files = [],
    selected_log_file = 'laravel.log',
    log_entries = [],
    audit_logs = [],
    branches = [],
    backups = [],
}) {
    const [tab, setTab] = useState(0);
    const [health, setHealth] = useState(initialHealth);
    const [probing, setProbing] = useState(false);
    const [pollIntervalSec, setPollIntervalSec] = useState(0);
    const [healingKey, setHealingKey] = useState(null);

    const [benchmarks, setBenchmarks] = useState([]);
    const [vitalsSummary, setVitalsSummary] = useState(initialVitals);
    const [benchmarking, setBenchmarking] = useState(false);

    const [logFile, setLogFile] = useState(selected_log_file);
    const [logLevel, setLogLevel] = useState('ALL');
    const [logSearch, setLogSearch] = useState('');
    const [expandedLogIdx, setExpandedLogIdx] = useState(null);

    const [branchDrafts, setBranchDrafts] = useState(() =>
        Object.fromEntries(
            (branches || []).map((b) => [
                b.id,
                {
                    accepting_online_bookings: b.accepting_online_bookings ?? true,
                    booking_pause_notice: b.booking_pause_notice || '',
                },
            ])
        )
    );

    const handleRunProbes = async () => {
        setProbing(true);
        try {
            const res = await axios.post('/admin/system/probes');
            setHealth(res.data);
        } finally {
            setProbing(false);
        }
    };

    useEffect(() => {
        if (!pollIntervalSec) return undefined;
        const timer = setInterval(() => {
            handleRunProbes();
        }, pollIntervalSec * 1000);
        return () => clearInterval(timer);
    }, [pollIntervalSec]);

    const handleHeal = (healAction) => {
        const url = healAction === 'heartbeat' ? '/admin/system/heal/heartbeat' : '/admin/system/heal/catalog';
        setHealingKey(healAction);
        router.post(url, {}, {
            preserveScroll: true,
            onFinish: () => {
                setHealingKey(null);
                handleRunProbes();
            },
        });
    };

    const handleBenchmark = async () => {
        setBenchmarking(true);
        try {
            const res = await axios.post('/admin/system/benchmark');
            setBenchmarks(res.data.benchmarks || []);
            if (res.data.vitals_summary) {
                setVitalsSummary(res.data.vitals_summary);
            }
        } finally {
            setBenchmarking(false);
        }
    };

    const handleFilterLogs = (e) => {
        e.preventDefault();
        router.get(
            '/admin/system',
            {
                log_file: logFile,
                level: logLevel === 'ALL' ? '' : logLevel,
                search: logSearch,
            },
            { preserveState: true, preserveScroll: true }
        );
    };

    const handleClearLog = () => {
        if (!window.confirm(`Clear ${logFile}? This action is recorded in the Admin Audit Trail.`)) return;
        router.post('/admin/system/logs/clear', { file: logFile }, { preserveScroll: true });
    };

    const handleMaintenance = (action) => {
        router.post('/admin/system/maintenance', { action }, { preserveScroll: true });
    };

    const handleSaveBranchPause = (branchId) => {
        const draft = branchDrafts[branchId];
        if (!draft) return;
        router.post(`/admin/system/branches/${branchId}/toggle-booking`, draft, { preserveScroll: true });
    };

    const handleBackupNow = () => {
        router.post('/admin/system/backups', {}, { preserveScroll: true });
    };

    return (
        <AdminLayout title="Superadmin System & Logs">
            <Head title="System Health & Logs - Superadmin" />

            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 2, mb: 2.5 }}>
                <Box>
                    <Typography variant="h5" fontWeight={800}>
                        System Health, Speed & Audit Suite
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                        Strictly gated to Superadmin · Real-time diagnostics, Core Web Vitals, Laravel logs, and branch controls
                    </Typography>
                </Box>
                <Chip
                    label={`Status: ${(health?.overall_status || 'healthy').toUpperCase()}`}
                    color={statusColor(health?.overall_status || 'healthy')}
                    sx={{ fontWeight: 800 }}
                />
            </Box>

            <Tabs
                value={tab}
                onChange={(_, v) => setTab(v)}
                variant="scrollable"
                scrollButtons="auto"
                sx={{ mb: 2.5, borderBottom: '1px solid', borderColor: 'divider' }}
            >
                <Tab icon={<MonitorHeartIcon fontSize="small" />} iconPosition="start" label="Module Health & Probes" />
                <Tab icon={<SpeedIcon fontSize="small" />} iconPosition="start" label="Page Speed & Web Vitals" />
                <Tab icon={<HistoryIcon fontSize="small" />} iconPosition="start" label="Logs & Audit Trail" />
                <Tab icon={<BuildIcon fontSize="small" />} iconPosition="start" label="Maintenance, Pause & Backups" />
            </Tabs>

            {/* God-Mode Telemetry Header Bar */}
            <Grid container spacing={2} disableEqualOverflow sx={{ mb: 2.5 }}>
                <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
                    <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%' }}>
                        <CardContent sx={{ p: 2 }}>
                            <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase' }}>
                                Overall System Health
                            </Typography>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 0.75 }}>
                                <Chip
                                    size="small"
                                    label={String(health?.overall_status || 'healthy').toUpperCase()}
                                    color={statusColor(health?.overall_status || 'healthy')}
                                    sx={{ fontWeight: 800 }}
                                />
                                <Typography variant="subtitle2" fontWeight={800} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                                    {health?.passing_checks ?? 0} / {health?.total_checks ?? 0} Passing
                                </Typography>
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
                    <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%' }}>
                        <CardContent sx={{ p: 2 }}>
                            <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase' }}>
                                Avg Probe Latency
                            </Typography>
                            <Typography variant="h5" fontWeight={900} sx={{ mt: 0.5, fontVariantNumeric: 'tabular-nums' }}>
                                {health?.avg_probe_latency_ms ?? 0} ms
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                DB · Cache · QR · Maps
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
                    <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%' }}>
                        <CardContent sx={{ p: 2 }}>
                            <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase' }}>
                                Server &amp; Storage Headroom
                            </Typography>
                            <Typography variant="body2" fontWeight={800} sx={{ mt: 0.75, fontVariantNumeric: 'tabular-nums' }}>
                                {health?.disk_free_gb != null ? `${health.disk_free_gb} GB Free` : 'Storage OK'}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" display="block">
                                {health?.php_summary || 'PHP Runtime'}
                            </Typography>
                        </CardContent>
                    </Card>
                </Grid>
                <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
                    <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%' }}>
                        <CardContent sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase' }}>
                                    Auto-Refresh
                                </Typography>
                                <ToggleButtonGroup
                                    size="small"
                                    exclusive
                                    value={pollIntervalSec}
                                    onChange={(_, val) => val !== null && setPollIntervalSec(val)}
                                >
                                    <ToggleButton value={0} sx={{ py: 0.2, px: 1, fontSize: '0.7rem' }}>Off</ToggleButton>
                                    <ToggleButton value={15} sx={{ py: 0.2, px: 1, fontSize: '0.7rem' }}>15s</ToggleButton>
                                    <ToggleButton value={30} sx={{ py: 0.2, px: 1, fontSize: '0.7rem' }}>30s</ToggleButton>
                                </ToggleButtonGroup>
                            </Box>
                            <Button
                                fullWidth
                                size="small"
                                variant="contained"
                                startIcon={probing ? <CircularProgress size={14} color="inherit" /> : <RefreshIcon fontSize="small" />}
                                disabled={probing}
                                onClick={handleRunProbes}
                                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
                            >
                                {probing ? 'Running Probes…' : 'Run Full Check Now'}
                            </Button>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>

            {/* TAB 1: Module Health */}
            {tab === 0 && (
                <Box>
                    {/* Latency Breakdown Bar */}
                    {(() => {
                        const all = [...(health?.modules || []), ...(health?.infrastructure || []), ...(health?.integrations || [])];
                        const latencyTargets = [
                            { key: 'database', label: 'Database', color: 'bg-emerald-500' },
                            { key: 'cache', label: 'Cache', color: 'bg-sky-500' },
                            { key: 'qr_generator', label: 'QR Engine', color: 'bg-amber-500' },
                            { key: 'osm_geocoding', label: 'Maps API', color: 'bg-indigo-500' },
                        ].map((t) => ({
                            ...t,
                            ms: Number(all.find((i) => i.key === t.key)?.latency_ms || 0),
                        }));
                        const maxMs = Math.max(1, ...latencyTargets.map((t) => t.ms));

                        return (
                            <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', mb: 2 }}>
                                <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.25 }}>
                                        <Typography variant="caption" fontWeight={800} color="text.secondary" sx={{ textTransform: 'uppercase' }}>
                                            Latency Breakdown (ms)
                                        </Typography>
                                        <Typography variant="caption" color="text.secondary">
                                            Last checked: {health?.checked_at || '—'}
                                        </Typography>
                                    </Box>
                                    <Grid container spacing={2} disableEqualOverflow>
                                        {latencyTargets.map((t) => (
                                            <Grid key={t.key} size={{ xs: 6, md: 3 }}>
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                                                    <Typography variant="caption" fontWeight={700}>{t.label}</Typography>
                                                    <Typography variant="caption" fontWeight={800} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                                                        {t.ms} ms
                                                    </Typography>
                                                </Box>
                                                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full ${t.color} transition-all duration-300`}
                                                        style={{ width: `${Math.max(6, Math.round((t.ms / maxMs) * 100))}%` }}
                                                    />
                                                </div>
                                            </Grid>
                                        ))}
                                    </Grid>
                                </CardContent>
                            </Card>
                        );
                    })()}

                    <Grid container spacing={2} disableEqualOverflow>
                        <Grid size={{ xs: 12, lg: 4 }}>
                            <ProbeCard title="Core Business Modules" items={health?.modules} onHeal={handleHeal} healingKey={healingKey} />
                        </Grid>
                        <Grid size={{ xs: 12, lg: 4 }}>
                            <ProbeCard title="Infrastructure & Cron" items={health?.infrastructure} onHeal={handleHeal} healingKey={healingKey} />
                        </Grid>
                        <Grid size={{ xs: 12, lg: 4 }}>
                            <ProbeCard title="External Integrations" items={health?.integrations} onHeal={handleHeal} healingKey={healingKey} />
                        </Grid>
                    </Grid>
                </Box>
            )}

            {/* TAB 2: Page Speed & Web Vitals */}
            {tab === 1 && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                    <Grid container spacing={2} disableEqualOverflow>
                        {[
                            { key: 'overall', title: 'All Visitors (P75 · 14d)' },
                            { key: 'mobile', title: 'Mobile (P75 · 14d)' },
                            { key: 'desktop', title: 'Desktop (P75 · 14d)' },
                        ].map(({ key, title }) => {
                            const s = vitalsSummary?.[key] || {};
                            return (
                                <Grid key={key} size={{ xs: 12, md: 4 }}>
                                    <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
                                        <CardContent sx={{ p: 2.5 }}>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                                                <Typography variant="subtitle2" fontWeight={800}>
                                                    {title}
                                                </Typography>
                                                <Chip size="small" label={`${s.samples || 0} samples`} />
                                            </Box>
                                            <Grid container spacing={1}>
                                                <Grid size={{ xs: 6 }}>
                                                    <Typography variant="caption" color="text.secondary">LCP</Typography>
                                                    <Typography variant="h6" fontWeight={800}>{s.p75_lcp_ms != null ? `${s.p75_lcp_ms} ms` : '—'}</Typography>
                                                </Grid>
                                                <Grid size={{ xs: 6 }}>
                                                    <Typography variant="caption" color="text.secondary">INP</Typography>
                                                    <Typography variant="h6" fontWeight={800}>{s.p75_inp_ms != null ? `${s.p75_inp_ms} ms` : '—'}</Typography>
                                                </Grid>
                                                <Grid size={{ xs: 6 }}>
                                                    <Typography variant="caption" color="text.secondary">CLS</Typography>
                                                    <Typography variant="h6" fontWeight={800}>{s.p75_cls != null ? s.p75_cls : '—'}</Typography>
                                                </Grid>
                                                <Grid size={{ xs: 6 }}>
                                                    <Typography variant="caption" color="text.secondary">TTFB</Typography>
                                                    <Typography variant="h6" fontWeight={800}>{s.p75_ttfb_ms != null ? `${s.p75_ttfb_ms} ms` : '—'}</Typography>
                                                </Grid>
                                            </Grid>
                                        </CardContent>
                                    </Card>
                                </Grid>
                            );
                        })}
                    </Grid>

                    <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
                        <CardContent sx={{ p: 2.5 }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                                <Typography variant="subtitle1" fontWeight={800}>
                                    On-Demand Server TTFB & SQL Query Benchmark
                                </Typography>
                                <Button
                                    variant="contained"
                                    startIcon={benchmarking ? <CircularProgress size={16} color="inherit" /> : <SpeedIcon />}
                                    disabled={benchmarking}
                                    onClick={handleBenchmark}
                                    sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
                                >
                                    {benchmarking ? 'Benchmarking…' : 'Benchmark Public Routes'}
                                </Button>
                            </Box>
                            {benchmarks.length === 0 ? (
                                <Alert severity="info">Click "Benchmark Public Routes" to measure live TTFB, SQL query count, and memory usage.</Alert>
                            ) : (
                                <TableContainer>
                                    <Table size="small">
                                        <TableHead>
                                            <TableRow>
                                                <TableCell>Route</TableCell>
                                                <TableCell>HTTP</TableCell>
                                                <TableCell>TTFB (ms)</TableCell>
                                                <TableCell>SQL Queries</TableCell>
                                                <TableCell>Memory (MB)</TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {benchmarks.map((row) => (
                                                <TableRow key={row.path}>
                                                    <TableCell sx={{ fontFamily: 'monospace', fontWeight: 600 }}>{row.path}</TableCell>
                                                    <TableCell>
                                                        <Chip size="small" label={row.status} color={row.status < 400 ? 'success' : 'error'} />
                                                    </TableCell>
                                                    <TableCell>{row.ttfb_ms} ms</TableCell>
                                                    <TableCell>{row.sql_queries}</TableCell>
                                                    <TableCell>{row.memory_mb} MB</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </TableContainer>
                            )}
                        </CardContent>
                    </Card>
                </Box>
            )}

            {/* TAB 3: Logs & Audit Trail */}
            {tab === 2 && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                    <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
                        <CardContent sx={{ p: 2.5 }}>
                            <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>
                                Laravel Log Viewer
                            </Typography>
                            <Box component="form" onSubmit={handleFilterLogs} sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mb: 2 }}>
                                <FormControl size="small" sx={{ minWidth: 180 }}>
                                    <InputLabel>Log File</InputLabel>
                                    <Select label="Log File" value={logFile} onChange={(e) => setLogFile(e.target.value)}>
                                        {log_files.map((f) => (
                                            <MenuItem key={f.name} value={f.name}>
                                                {f.name} ({f.size_kb} KB)
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                                <FormControl size="small" sx={{ minWidth: 130 }}>
                                    <InputLabel>Level</InputLabel>
                                    <Select label="Level" value={logLevel} onChange={(e) => setLogLevel(e.target.value)}>
                                        {['ALL', 'ERROR', 'WARNING', 'INFO', 'DEBUG'].map((lvl) => (
                                            <MenuItem key={lvl} value={lvl}>{lvl}</MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                                <TextField
                                    size="small"
                                    label="Search logs..."
                                    value={logSearch}
                                    onChange={(e) => setLogSearch(e.target.value)}
                                />
                                <Button type="submit" variant="contained" sx={{ textTransform: 'none', fontWeight: 700 }}>
                                    Filter
                                </Button>
                                <Button
                                    variant="outlined"
                                    startIcon={<DownloadIcon />}
                                    href={`/admin/system/logs/download?file=${encodeURIComponent(logFile)}`}
                                    sx={{ textTransform: 'none', fontWeight: 700 }}
                                >
                                    Download .log
                                </Button>
                                <Button
                                    variant="outlined"
                                    color="error"
                                    startIcon={<DeleteSweepIcon />}
                                    onClick={handleClearLog}
                                    sx={{ textTransform: 'none', fontWeight: 700 }}
                                >
                                    Clear Log
                                </Button>
                            </Box>

                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, maxHeight: 420, overflowY: 'auto' }}>
                                {log_entries.length === 0 ? (
                                    <Typography variant="body2" color="text.secondary">No matching log entries.</Typography>
                                ) : (
                                    log_entries.map((entry, idx) => (
                                        <Box
                                            key={idx}
                                            sx={{
                                                p: 1.25,
                                                borderRadius: 2,
                                                border: '1px solid',
                                                borderColor: 'divider',
                                                cursor: entry.stack ? 'pointer' : 'default',
                                            }}
                                            onClick={() => entry.stack && setExpandedLogIdx(expandedLogIdx === idx ? null : idx)}
                                        >
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                                                <Chip
                                                    size="small"
                                                    label={entry.level}
                                                    color={entry.level === 'ERROR' || entry.level === 'CRITICAL' ? 'error' : entry.level === 'WARNING' ? 'warning' : 'default'}
                                                    sx={{ fontWeight: 800, height: 20, fontSize: '0.65rem' }}
                                                />
                                                <Typography variant="caption" sx={{ fontFamily: 'monospace' }} color="text.secondary">
                                                    {entry.timestamp}
                                                </Typography>
                                                <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.78rem', wordBreak: 'break-word' }}>
                                                    {entry.message}
                                                </Typography>
                                            </Box>
                                            <Collapse in={expandedLogIdx === idx}>
                                                <Box
                                                    component="pre"
                                                    sx={{
                                                        mt: 1,
                                                        p: 1,
                                                        borderRadius: 1.5,
                                                        bgcolor: 'action.hover',
                                                        fontSize: '0.7rem',
                                                        overflowX: 'auto',
                                                    }}
                                                >
                                                    {entry.stack}
                                                </Box>
                                            </Collapse>
                                        </Box>
                                    ))
                                )}
                            </Box>
                        </CardContent>
                    </Card>

                    <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
                        <CardContent sx={{ p: 2.5 }}>
                            <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>
                                Admin & Staff Audit Trail
                            </Typography>
                            <TableContainer sx={{ maxHeight: 380 }}>
                                <Table size="small" stickyHeader>
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>Time</TableCell>
                                            <TableCell>Actor</TableCell>
                                            <TableCell>Branch</TableCell>
                                            <TableCell>Action</TableCell>
                                            <TableCell>IP</TableCell>
                                            <TableCell>Before / After</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {audit_logs.map((log) => (
                                            <TableRow key={log.id}>
                                                <TableCell sx={{ whiteSpace: 'nowrap', fontSize: '0.75rem' }}>{log.created_at}</TableCell>
                                                <TableCell sx={{ fontSize: '0.75rem' }}>
                                                    <strong>{log.actor_name}</strong> ({log.actor_role})
                                                </TableCell>
                                                <TableCell sx={{ fontSize: '0.75rem' }}>{log.branch_name || 'Global'}</TableCell>
                                                <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>{log.action}</TableCell>
                                                <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>{log.ip_address || '—'}</TableCell>
                                                <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.7rem', maxWidth: 280, wordBreak: 'break-word' }}>
                                                    {log.before_values ? `Before: ${JSON.stringify(log.before_values)} ` : ''}
                                                    {log.after_values ? `After: ${JSON.stringify(log.after_values)}` : ''}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </CardContent>
                    </Card>
                </Box>
            )}

            {/* TAB 4: Maintenance, Branch Pause & Backups */}
            {tab === 3 && (
                <Grid container spacing={2.5} disableEqualOverflow>
                    <Grid size={{ xs: 12, md: 6 }}>
                        <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%' }}>
                            <CardContent sx={{ p: 2.5 }}>
                                <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>
                                    Cache & Queue Controls
                                </Typography>
                                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mb: 3 }}>
                                    <Button variant="outlined" onClick={() => handleMaintenance('clear_cache')} sx={{ textTransform: 'none', fontWeight: 700 }}>
                                        Clear App & View Cache
                                    </Button>
                                    <Button variant="outlined" color="warning" onClick={() => handleMaintenance('retry_failed_jobs')} sx={{ textTransform: 'none', fontWeight: 700 }}>
                                        Retry Failed Queue Jobs
                                    </Button>
                                </Box>

                                <Divider sx={{ my: 2 }} />
                                <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>
                                    Per-Branch Online Booking Pause
                                </Typography>
                                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                    {branches.map((branch) => {
                                        const draft = branchDrafts[branch.id] || { accepting_online_bookings: true, booking_pause_notice: '' };
                                        return (
                                            <Box key={branch.id} sx={{ p: 1.5, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                                                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                                                    <Typography variant="body2" fontWeight={800}>
                                                        {branch.name}
                                                    </Typography>
                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                        <Typography variant="caption" color={draft.accepting_online_bookings ? 'success.main' : 'error.main'} fontWeight={700}>
                                                            {draft.accepting_online_bookings ? 'Accepting Online' : 'PAUSED'}
                                                        </Typography>
                                                        <Switch
                                                            checked={Boolean(draft.accepting_online_bookings)}
                                                            onChange={(e) =>
                                                                setBranchDrafts((prev) => ({
                                                                    ...prev,
                                                                    [branch.id]: { ...draft, accepting_online_bookings: e.target.checked },
                                                                }))
                                                            }
                                                        />
                                                    </Box>
                                                </Box>
                                                <TextField
                                                    fullWidth
                                                    size="small"
                                                    label="Customer Pause Notice Banner (Optional)"
                                                    placeholder="e.g. Heavy coastal rain — counter desk only until 4 PM"
                                                    value={draft.booking_pause_notice}
                                                    onChange={(e) =>
                                                        setBranchDrafts((prev) => ({
                                                            ...prev,
                                                            [branch.id]: { ...draft, booking_pause_notice: e.target.value },
                                                        }))
                                                    }
                                                    sx={{ mb: 1 }}
                                                />
                                                <Button size="small" variant="contained" onClick={() => handleSaveBranchPause(branch.id)} sx={{ textTransform: 'none', fontWeight: 700 }}>
                                                    Save {branch.city} Status
                                                </Button>
                                            </Box>
                                        );
                                    })}
                                </Box>
                            </CardContent>
                        </Card>
                    </Grid>

                    <Grid size={{ xs: 12, md: 6 }}>
                        <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%' }}>
                            <CardContent sx={{ p: 2.5 }}>
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                                    <Typography variant="subtitle1" fontWeight={800}>
                                        Database Backup Manager
                                    </Typography>
                                    <Button
                                        variant="contained"
                                        startIcon={<BackupIcon />}
                                        onClick={handleBackupNow}
                                        sx={{ textTransform: 'none', fontWeight: 700 }}
                                    >
                                        Backup Now
                                    </Button>
                                </Box>
                                {backups.length === 0 ? (
                                    <Alert severity="info">No backups in storage/app/backups yet. Click "Backup Now" to create a snapshot.</Alert>
                                ) : (
                                    <TableContainer>
                                        <Table size="small">
                                            <TableHead>
                                                <TableRow>
                                                    <TableCell>Backup File</TableCell>
                                                    <TableCell>Size</TableCell>
                                                    <TableCell>Created</TableCell>
                                                    <TableCell align="right">Action</TableCell>
                                                </TableRow>
                                            </TableHead>
                                            <TableBody>
                                                {backups.map((b) => (
                                                    <TableRow key={b.name}>
                                                        <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>{b.name}</TableCell>
                                                        <TableCell>{b.size_kb} KB</TableCell>
                                                        <TableCell sx={{ fontSize: '0.75rem' }}>{b.created_at}</TableCell>
                                                        <TableCell align="right">
                                                            <Button
                                                                size="small"
                                                                startIcon={<DownloadIcon />}
                                                                href={`/admin/system/backups/download?file=${encodeURIComponent(b.name)}`}
                                                                sx={{ textTransform: 'none', fontWeight: 700 }}
                                                            >
                                                                Download
                                                            </Button>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </TableContainer>
                                )}
                            </CardContent>
                        </Card>
                    </Grid>
                </Grid>
            )}
        </AdminLayout>
    );
}
