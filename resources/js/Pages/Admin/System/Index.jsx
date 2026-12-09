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
import HubIcon from '@mui/icons-material/Hub';
import SecurityIcon from '@mui/icons-material/Security';
import StorageIcon from '@mui/icons-material/Storage';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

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
                                        {item.heal_action === 'heartbeat'
                                            ? 'Ping Heartbeat Now'
                                            : item.heal_action === 'vapid'
                                                ? 'Generate Keys Now'
                                                : 'Seed Live Services'}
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
    benchmarks: initialBenchmarks = [],
    log_files = [],
    selected_log_file = 'laravel.log',
    log_entries = [],
    audit_logs = [],
    integration_logs = [],
    security_logs = [],
    active_sessions = [],
    slow_queries = [],
    table_stats = [],
    client_errors = [],
    scheduled_task_runs = [],
    branches = [],
    backups = [],
}) {
    const [tab, setTab] = useState(0);
    const [health, setHealth] = useState(initialHealth);
    const [probing, setProbing] = useState(false);
    const [pollIntervalSec, setPollIntervalSec] = useState(0);
    const [healingKey, setHealingKey] = useState(null);

    const [benchmarks, setBenchmarks] = useState(initialBenchmarks);
    const [vitalsSummary, setVitalsSummary] = useState(initialVitals);
    const [benchmarking, setBenchmarking] = useState(false);
    const [viewportFilter, setViewportFilter] = useState('all');

    const [logFile, setLogFile] = useState(selected_log_file);
    const [logLevel, setLogLevel] = useState('ALL');
    const [logSearch, setLogSearch] = useState('');
    const [hideResolvedLogs, setHideResolvedLogs] = useState(true);
    const [expandedLogIdx, setExpandedLogIdx] = useState(null);

    const [integrationFilter, setIntegrationFilter] = useState('all');
    const [expandedIntegrationId, setExpandedIntegrationId] = useState(null);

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
            const res = await axios.post('/admin/system/probes', { full: 1, online: true });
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

    useEffect(() => {
        if (tab === 2) {
            router.reload({ only: ['log_entries', 'audit_logs'], preserveState: true, preserveScroll: true });
        } else if (tab === 3) {
            router.reload({ only: ['branches', 'backups'], preserveState: true, preserveScroll: true });
        }
    }, [tab]);

    const handleHeal = (healAction) => {
        const url = `/admin/system/heal/${healAction}`;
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
                <Tab icon={<HubIcon fontSize="small" />} iconPosition="start" label={`Integrations (${integration_logs.length})`} />
                <Tab icon={<SecurityIcon fontSize="small" />} iconPosition="start" label={`Security & Sessions (${active_sessions.length})`} />
                <Tab icon={<StorageIcon fontSize="small" />} iconPosition="start" label={`SQL & Client Errors (${slow_queries.length + client_errors.length})`} />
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

                    {/* Scheduled Cron Run History */}
                    <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
                        <CardContent sx={{ p: 2.5 }}>
                            <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>
                                Scheduled Cron Run History
                            </Typography>
                            {scheduled_task_runs.length === 0 ? (
                                <Typography variant="body2" color="text.secondary">No scheduled task runs recorded yet.</Typography>
                            ) : (
                                <TableContainer sx={{ maxHeight: 260 }}>
                                    <Table size="small" stickyHeader>
                                        <TableHead>
                                            <TableRow>
                                                <TableCell>Ran At</TableCell>
                                                <TableCell>Command</TableCell>
                                                <TableCell>Status</TableCell>
                                                <TableCell>Duration</TableCell>
                                                <TableCell>Output</TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {scheduled_task_runs.map((run) => (
                                                <TableRow key={run.id}>
                                                    <TableCell sx={{ fontSize: '0.75rem', whiteSpace: 'nowrap' }}>{run.ran_at}</TableCell>
                                                    <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>{run.command}</TableCell>
                                                    <TableCell>
                                                        <Chip size="small" label={String(run.status).toUpperCase()} color={run.status === 'success' ? 'success' : 'error'} sx={{ fontWeight: 700, height: 20, fontSize: '0.65rem' }} />
                                                    </TableCell>
                                                    <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>{run.duration_ms ?? 0} ms</TableCell>
                                                    <TableCell sx={{ fontSize: '0.75rem' }}>{run.output || '—'}</TableCell>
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

            {/* TAB 2: Page Speed & Web Vitals */}
            {tab === 1 && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                    {vitalsSummary?.slowest_alerts?.length > 0 && (
                        <Alert severity="warning" sx={{ borderRadius: 2.5 }}>
                            <Typography variant="subtitle2" fontWeight={800}>
                                Slowest Pages Bottleneck Alert
                            </Typography>
                            <Typography variant="caption" display="block">
                                {vitalsSummary.slowest_alerts.join(' · ')}
                            </Typography>
                        </Alert>
                    )}

                    <Grid container spacing={2} disableEqualOverflow>
                        {[
                            { key: 'overall', title: 'All Visitors (P75 · 14d)' },
                            { key: 'mobile', title: 'Mobile (<768px)' },
                            { key: 'tablet', title: 'Tablet (768–1023px)' },
                            { key: 'desktop', title: 'Desktop (≥1024px)' },
                        ].map(({ key, title }) => {
                            const s = vitalsSummary?.[key] || {};
                            return (
                                <Grid key={key} size={{ xs: 12, sm: 6, lg: 3 }}>
                                    <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%' }}>
                                        <CardContent sx={{ p: 2.25 }}>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5, gap: 1 }}>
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
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 1.5, mb: 2 }}>
                                <Box>
                                    <Typography variant="subtitle1" fontWeight={800}>
                                        All-Pages Speed &amp; Viewport Matrix
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        {vitalsSummary?.benchmarked_at
                                            ? `Last server benchmark: ${vitalsSummary.benchmarked_at}`
                                            : 'Run Benchmark All Pages Now to populate server TTFB & SQL metrics'}
                                    </Typography>
                                </Box>
                                <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.25 }}>
                                    <ToggleButtonGroup
                                        size="small"
                                        exclusive
                                        value={viewportFilter}
                                        onChange={(_, v) => v && setViewportFilter(v)}
                                    >
                                        <ToggleButton value="all" sx={{ textTransform: 'none', fontWeight: 700 }}>All Views</ToggleButton>
                                        <ToggleButton value="mobile" sx={{ textTransform: 'none', fontWeight: 700 }}>Mobile</ToggleButton>
                                        <ToggleButton value="tablet" sx={{ textTransform: 'none', fontWeight: 700 }}>Tablet</ToggleButton>
                                        <ToggleButton value="desktop" sx={{ textTransform: 'none', fontWeight: 700 }}>Desktop</ToggleButton>
                                    </ToggleButtonGroup>
                                    <Button
                                        variant="contained"
                                        startIcon={benchmarking ? <CircularProgress size={16} color="inherit" /> : <SpeedIcon />}
                                        disabled={benchmarking}
                                        onClick={handleBenchmark}
                                        sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
                                    >
                                        {benchmarking ? 'Benchmarking…' : 'Benchmark All Pages Now'}
                                    </Button>
                                    <Button
                                        variant="outlined"
                                        color="warning"
                                        onClick={() => router.delete('/admin/system/vitals/prune', { preserveScroll: true, onSuccess: () => handleBenchmark() })}
                                        sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
                                    >
                                        Reset Stale Samples
                                    </Button>
                                </Box>
                            </Box>

                            <TableContainer sx={{ maxHeight: 560 }}>
                                <Table size="small" stickyHeader>
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>Page &amp; Route</TableCell>
                                            {(viewportFilter === 'all' || viewportFilter === 'mobile') && <TableCell>Mobile (&lt;768px)</TableCell>}
                                            {(viewportFilter === 'all' || viewportFilter === 'tablet') && <TableCell>Tablet (768–1023px)</TableCell>}
                                            {(viewportFilter === 'all' || viewportFilter === 'desktop') && <TableCell>Desktop (≥1024px)</TableCell>}
                                            <TableCell>Server Benchmark</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {(vitalsSummary?.page_matrix || []).map((row) => {
                                            const bench = row.benchmark || benchmarks.find((b) => b.path === row.path);
                                            const renderViewportCell = (vp) => {
                                                if (!vp || !vp.samples) {
                                                    return <Typography variant="caption" color="text.secondary">No samples yet</Typography>;
                                                }
                                                const scoreColor = vp.score >= 85 ? 'success' : vp.score >= 60 ? 'warning' : 'error';
                                                return (
                                                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.35 }}>
                                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                                                            <Chip size="small" color={scoreColor} label={`${vp.score ?? '—'}/100`} sx={{ fontWeight: 800, height: 20, fontSize: '0.68rem' }} />
                                                            <Typography variant="caption" color="text.secondary">{vp.samples}× hits</Typography>
                                                        </Box>
                                                        <Typography variant="caption" sx={{ fontFamily: 'monospace', fontSize: '0.68rem' }}>
                                                            LCP {vp.p75_lcp_ms ?? '—'}ms · INP {vp.p75_inp_ms ?? '—'}ms · CLS {vp.p75_cls ?? '—'} · TTFB {vp.p75_ttfb_ms ?? '—'}ms
                                                        </Typography>
                                                    </Box>
                                                );
                                            };

                                            const tier = bench?.speed_tier || (bench?.ttfb_ms < 300 ? 'fast' : bench?.ttfb_ms <= 800 ? 'moderate' : 'slow');
                                            const tierColor = tier === 'fast' ? 'success' : tier === 'moderate' ? 'warning' : 'error';
                                            const tierLabel = tier === 'fast' ? 'Fast <300ms' : tier === 'moderate' ? 'Moderate' : 'Slow >800ms';

                                            return (
                                                <TableRow key={row.path} hover>
                                                    <TableCell>
                                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                                                            <Chip size="small" label={row.group} variant="outlined" sx={{ height: 18, fontSize: '0.62rem', fontWeight: 700 }} />
                                                            <Typography variant="body2" fontWeight={700}>{row.label}</Typography>
                                                        </Box>
                                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.25 }}>
                                                            <Typography variant="caption" sx={{ fontFamily: 'monospace' }} color="text.secondary">{row.path}</Typography>
                                                            <a href={row.path} target="_blank" rel="noreferrer" className="text-[11px] font-semibold text-blue-600 hover:underline">
                                                                Open ↗
                                                            </a>
                                                        </Box>
                                                    </TableCell>
                                                    {(viewportFilter === 'all' || viewportFilter === 'mobile') && <TableCell>{renderViewportCell(row.mobile)}</TableCell>}
                                                    {(viewportFilter === 'all' || viewportFilter === 'tablet') && <TableCell>{renderViewportCell(row.tablet)}</TableCell>}
                                                    {(viewportFilter === 'all' || viewportFilter === 'desktop') && <TableCell>{renderViewportCell(row.desktop)}</TableCell>}
                                                    <TableCell>
                                                        {bench ? (
                                                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.35 }}>
                                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                                                                    <Chip size="small" color={bench.status < 400 ? 'success' : 'error'} label={`HTTP ${bench.status}`} sx={{ height: 18, fontSize: '0.62rem', fontWeight: 700 }} />
                                                                    <Chip size="small" color={tierColor} label={tierLabel} sx={{ height: 18, fontSize: '0.62rem', fontWeight: 700 }} />
                                                                </Box>
                                                                <Typography variant="caption" sx={{ fontFamily: 'monospace', fontSize: '0.7rem' }}>
                                                                    {bench.ttfb_ms} ms · {bench.sql_queries} SQL · {bench.memory_mb} MB
                                                                </Typography>
                                                            </Box>
                                                        ) : (
                                                            <Typography variant="caption" color="text.secondary">Pending</Typography>
                                                        )}
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}
                                    </TableBody>
                                </Table>
                            </TableContainer>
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
                                <Button
                                    variant={hideResolvedLogs ? 'contained' : 'outlined'}
                                    color="secondary"
                                    size="small"
                                    onClick={() => setHideResolvedLogs((prev) => !prev)}
                                    sx={{ textTransform: 'none', fontWeight: 700 }}
                                >
                                    {hideResolvedLogs ? 'Showing Unresolved Only' : 'Showing All (incl. Resolved)'}
                                </Button>
                            </Box>

                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, maxHeight: 420, overflowY: 'auto' }}>
                                {log_entries.filter((e) => !hideResolvedLogs || !e.resolved).length === 0 ? (
                                    <Typography variant="body2" color="text.secondary">No matching log entries.</Typography>
                                ) : (
                                    log_entries
                                        .filter((e) => !hideResolvedLogs || !e.resolved)
                                        .map((entry, idx) => (
                                        <Box
                                            key={entry.signature || idx}
                                            sx={{
                                                p: 1.25,
                                                borderRadius: 2,
                                                border: '1px solid',
                                                borderColor: 'divider',
                                                opacity: entry.resolved ? 0.6 : 1,
                                                cursor: entry.stack ? 'pointer' : 'default',
                                            }}
                                            onClick={() => entry.stack && setExpandedLogIdx(expandedLogIdx === idx ? null : idx)}
                                        >
                                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                                                    <Chip
                                                        size="small"
                                                        label={entry.level}
                                                        color={entry.level === 'ERROR' || entry.level === 'CRITICAL' ? 'error' : entry.level === 'WARNING' ? 'warning' : 'default'}
                                                        sx={{ fontWeight: 800, height: 20, fontSize: '0.65rem' }}
                                                    />
                                                    {(entry.occurrences || 1) > 1 && (
                                                        <Chip
                                                            size="small"
                                                            label={`${entry.occurrences}x Occurrences`}
                                                            color="primary"
                                                            variant="outlined"
                                                            sx={{ fontWeight: 800, height: 20, fontSize: '0.65rem' }}
                                                        />
                                                    )}
                                                    <Typography variant="caption" sx={{ fontFamily: 'monospace' }} color="text.secondary">
                                                        {entry.first_seen && entry.first_seen !== entry.last_seen
                                                            ? `First: ${entry.first_seen} · Last: ${entry.last_seen}`
                                                            : entry.timestamp}
                                                    </Typography>
                                                </Box>
                                                {entry.signature && !entry.resolved && (
                                                    <Button
                                                        size="small"
                                                        variant="text"
                                                        color="success"
                                                        startIcon={<CheckCircleIcon sx={{ fontSize: 14 }} />}
                                                        onClick={(ev) => {
                                                            ev.stopPropagation();
                                                            router.post('/admin/system/logs/resolve', { signature: entry.signature }, { preserveScroll: true });
                                                        }}
                                                        sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.7rem', py: 0 }}
                                                    >
                                                        Mark Resolved
                                                    </Button>
                                                )}
                                            </Box>
                                            <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.78rem', wordBreak: 'break-word', mt: 0.5 }}>
                                                {entry.message}
                                            </Typography>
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

            {/* TAB 5: Integrations & Webhooks */}
            {tab === 4 && (
                <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
                    <CardContent sx={{ p: 2.5 }}>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1.5, mb: 2 }}>
                            <Typography variant="subtitle1" fontWeight={800}>
                                PhonePe & Meta WhatsApp Webhook / Delivery Logs
                            </Typography>
                            <ToggleButtonGroup
                                size="small"
                                exclusive
                                value={integrationFilter}
                                onChange={(_, v) => v && setIntegrationFilter(v)}
                            >
                                <ToggleButton value="all" sx={{ textTransform: 'none', fontWeight: 700 }}>All</ToggleButton>
                                <ToggleButton value="phonepe" sx={{ textTransform: 'none', fontWeight: 700 }}>PhonePe</ToggleButton>
                                <ToggleButton value="whatsapp" sx={{ textTransform: 'none', fontWeight: 700 }}>WhatsApp</ToggleButton>
                                <ToggleButton value="failed" sx={{ textTransform: 'none', fontWeight: 700 }}>Failed Only</ToggleButton>
                            </ToggleButtonGroup>
                        </Box>
                        <TableContainer sx={{ maxHeight: 520 }}>
                            <Table size="small" stickyHeader>
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Time</TableCell>
                                        <TableCell>Channel</TableCell>
                                        <TableCell>Direction</TableCell>
                                        <TableCell>Reference</TableCell>
                                        <TableCell>Endpoint</TableCell>
                                        <TableCell>Status</TableCell>
                                        <TableCell>Duration</TableCell>
                                        <TableCell align="right">Actions</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {integration_logs
                                        .filter((l) => {
                                            if (integrationFilter === 'failed') return l.status === 'failed';
                                            if (integrationFilter !== 'all') return l.channel === integrationFilter;
                                            return true;
                                        })
                                        .map((log) => (
                                            <React.Fragment key={log.id}>
                                                <TableRow hover>
                                                    <TableCell sx={{ fontSize: '0.73rem', whiteSpace: 'nowrap' }}>{log.created_at}</TableCell>
                                                    <TableCell><Chip size="small" label={String(log.channel).toUpperCase()} sx={{ fontWeight: 700, height: 20, fontSize: '0.65rem' }} /></TableCell>
                                                    <TableCell sx={{ fontSize: '0.75rem' }}>{log.direction}</TableCell>
                                                    <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.73rem' }}>{log.reference_id || '—'}</TableCell>
                                                    <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.73rem', maxWidth: 200, wordBreak: 'break-word' }}>{log.endpoint || '—'}</TableCell>
                                                    <TableCell>
                                                        <Chip
                                                            size="small"
                                                            label={`${String(log.status).toUpperCase()}${log.http_status ? ` (${log.http_status})` : ''}`}
                                                            color={log.status === 'success' ? 'success' : 'error'}
                                                            sx={{ fontWeight: 700, height: 20, fontSize: '0.65rem' }}
                                                        />
                                                    </TableCell>
                                                    <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.73rem' }}>{log.duration_ms != null ? `${log.duration_ms} ms` : '—'}</TableCell>
                                                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                                        <Button
                                                            size="small"
                                                            onClick={() => setExpandedIntegrationId(expandedIntegrationId === log.id ? null : log.id)}
                                                            sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.72rem' }}
                                                        >
                                                            {expandedIntegrationId === log.id ? 'Hide JSON' : 'Payload'}
                                                        </Button>
                                                        {log.status === 'failed' && log.channel === 'phonepe' && log.reference_id && (
                                                            <Button
                                                                size="small"
                                                                color="warning"
                                                                onClick={() => router.post(`/admin/system/integrations/${log.id}/reverify-phonepe`, {}, { preserveScroll: true })}
                                                                sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.72rem' }}
                                                            >
                                                                Re-Verify PhonePe
                                                            </Button>
                                                        )}
                                                        {log.status === 'failed' && log.channel === 'whatsapp' && (
                                                            <Button
                                                                size="small"
                                                                color="warning"
                                                                onClick={() => router.post(`/admin/system/integrations/${log.id}/retry-whatsapp`, {}, { preserveScroll: true })}
                                                                sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.72rem' }}
                                                            >
                                                                Retry WhatsApp
                                                            </Button>
                                                        )}
                                                    </TableCell>
                                                </TableRow>
                                                {expandedIntegrationId === log.id && (
                                                    <TableRow>
                                                        <TableCell colSpan={8} sx={{ bgcolor: 'action.hover', p: 1.5 }}>
                                                            {log.error_message && (
                                                                <Typography variant="caption" color="error" display="block" fontWeight={700} sx={{ mb: 0.75 }}>
                                                                    Error: {log.error_message}
                                                                </Typography>
                                                            )}
                                                            <Box component="pre" sx={{ m: 0, fontSize: '0.72rem', overflowX: 'auto' }}>
                                                                {JSON.stringify(log.payload || {}, null, 2)}
                                                            </Box>
                                                        </TableCell>
                                                    </TableRow>
                                                )}
                                            </React.Fragment>
                                        ))}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </CardContent>
                </Card>
            )}

            {/* TAB 6: Security & Active Sessions */}
            {tab === 5 && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                    <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
                        <CardContent sx={{ p: 2.5 }}>
                            <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>
                                Active Authenticated & Guest Sessions
                            </Typography>
                            <TableContainer sx={{ maxHeight: 340 }}>
                                <Table size="small" stickyHeader>
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>User</TableCell>
                                            <TableCell>Role</TableCell>
                                            <TableCell>IP Address</TableCell>
                                            <TableCell>User Agent</TableCell>
                                            <TableCell>Last Activity</TableCell>
                                            <TableCell align="right">Action</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {active_sessions.map((sess) => (
                                            <TableRow key={sess.id}>
                                                <TableCell sx={{ fontSize: '0.75rem' }}>
                                                    <strong>{sess.user_name}</strong>
                                                    {sess.user_email && <Typography variant="caption" display="block" color="text.secondary">{sess.user_email}</Typography>}
                                                </TableCell>
                                                <TableCell><Chip size="small" label={String(sess.role).toUpperCase()} sx={{ fontWeight: 700, height: 20, fontSize: '0.65rem' }} /></TableCell>
                                                <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.73rem' }}>{sess.ip_address || '—'}</TableCell>
                                                <TableCell sx={{ fontSize: '0.72rem', maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sess.user_agent || '—'}</TableCell>
                                                <TableCell sx={{ fontSize: '0.73rem', whiteSpace: 'nowrap' }}>{sess.last_activity_iso}</TableCell>
                                                <TableCell align="right">
                                                    {sess.is_current ? (
                                                        <Chip size="small" color="success" label="Current" sx={{ fontWeight: 700 }} />
                                                    ) : (
                                                        <Button
                                                            size="small"
                                                            color="error"
                                                            variant="outlined"
                                                            onClick={() => router.post(`/admin/system/sessions/${encodeURIComponent(sess.id)}/revoke`, {}, { preserveScroll: true })}
                                                            sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.72rem' }}
                                                        >
                                                            Revoke Session
                                                        </Button>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </CardContent>
                    </Card>

                    <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
                        <CardContent sx={{ p: 2.5 }}>
                            <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>
                                Failed Auth, MPIN Lockouts & OTP Rate-Limit Events
                            </Typography>
                            <TableContainer sx={{ maxHeight: 360 }}>
                                <Table size="small" stickyHeader>
                                    <TableHead>
                                        <TableRow>
                                            <TableCell>Time</TableCell>
                                            <TableCell>Event</TableCell>
                                            <TableCell>Identifier</TableCell>
                                            <TableCell>IP</TableCell>
                                            <TableCell>Details</TableCell>
                                            <TableCell align="right">Action</TableCell>
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {security_logs.map((slog) => (
                                            <TableRow key={slog.id}>
                                                <TableCell sx={{ fontSize: '0.73rem', whiteSpace: 'nowrap' }}>{slog.created_at}</TableCell>
                                                <TableCell>
                                                    <Chip size="small" color={slog.event_type.includes('lockout') ? 'error' : 'warning'} label={slog.event_type} sx={{ fontWeight: 700, height: 20, fontSize: '0.65rem' }} />
                                                </TableCell>
                                                <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.73rem' }}>{slog.identifier || '—'}</TableCell>
                                                <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.73rem' }}>{slog.ip_address || '—'}</TableCell>
                                                <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.7rem', maxWidth: 240, wordBreak: 'break-word' }}>{JSON.stringify(slog.details || {})}</TableCell>
                                                <TableCell align="right">
                                                    {slog.resolved_at ? (
                                                        <Chip size="small" color="success" label="Cleared" sx={{ fontWeight: 700 }} />
                                                    ) : (
                                                        <Button
                                                            size="small"
                                                            variant="outlined"
                                                            color="warning"
                                                            onClick={() => router.post(`/admin/system/security/${slog.id}/clear-lockout`, {}, { preserveScroll: true })}
                                                            sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.72rem' }}
                                                        >
                                                            Clear Lockout
                                                        </Button>
                                                    )}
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

            {/* TAB 7: Slow SQL Profiler, DB Table Sizes & Client JS Errors */}
            {tab === 6 && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                    <Grid container spacing={2.5} disableEqualOverflow>
                        <Grid size={{ xs: 12, lg: 7 }}>
                            <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%' }}>
                                <CardContent sx={{ p: 2.5 }}>
                                    <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>
                                        Slow SQL Query Profiler (&gt; 150ms · 7d Retention)
                                    </Typography>
                                    {slow_queries.length === 0 ? (
                                        <Typography variant="body2" color="text.secondary">No slow SQL queries recorded.</Typography>
                                    ) : (
                                        <TableContainer sx={{ maxHeight: 360 }}>
                                            <Table size="small" stickyHeader>
                                                <TableHead>
                                                    <TableRow>
                                                        <TableCell>Time</TableCell>
                                                        <TableCell>Duration</TableCell>
                                                        <TableCell>Route</TableCell>
                                                        <TableCell>SQL</TableCell>
                                                    </TableRow>
                                                </TableHead>
                                                <TableBody>
                                                    {slow_queries.map((q) => (
                                                        <TableRow key={q.id}>
                                                            <TableCell sx={{ fontSize: '0.72rem', whiteSpace: 'nowrap' }}>{q.created_at}</TableCell>
                                                            <TableCell><Chip size="small" color="warning" label={`${q.time_ms} ms`} sx={{ fontWeight: 700, fontFamily: 'monospace' }} /></TableCell>
                                                            <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.72rem' }}>{q.route || '—'}</TableCell>
                                                            <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.7rem', maxWidth: 320, wordBreak: 'break-word' }}>{q.sql}</TableCell>
                                                        </TableRow>
                                                    ))}
                                                </TableBody>
                                            </Table>
                                        </TableContainer>
                                    )}
                                </CardContent>
                            </Card>
                        </Grid>

                        <Grid size={{ xs: 12, lg: 5 }}>
                            <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider', height: '100%' }}>
                                <CardContent sx={{ p: 2.5 }}>
                                    <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>
                                        Database Table Size Inspector
                                    </Typography>
                                    <TableContainer sx={{ maxHeight: 360 }}>
                                        <Table size="small" stickyHeader>
                                            <TableHead>
                                                <TableRow>
                                                    <TableCell>Table</TableCell>
                                                    <TableCell align="right">Rows</TableCell>
                                                    <TableCell align="right">Size (MB)</TableCell>
                                                </TableRow>
                                            </TableHead>
                                            <TableBody>
                                                {table_stats.map((t) => (
                                                    <TableRow key={t.table_name}>
                                                        <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>{t.table_name}</TableCell>
                                                        <TableCell align="right" sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>{t.row_count}</TableCell>
                                                        <TableCell align="right" sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>{t.size_mb}</TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </TableContainer>
                                </CardContent>
                            </Card>
                        </Grid>
                    </Grid>

                    <Card sx={{ borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
                        <CardContent sx={{ p: 2.5 }}>
                            <Typography variant="subtitle1" fontWeight={800} sx={{ mb: 1.5 }}>
                                Frontend JS & PWA Crash Collector
                            </Typography>
                            {client_errors.length === 0 ? (
                                <Typography variant="body2" color="text.secondary">No client-side JS or PWA crashes collected.</Typography>
                            ) : (
                                <TableContainer sx={{ maxHeight: 360 }}>
                                    <Table size="small" stickyHeader>
                                        <TableHead>
                                            <TableRow>
                                                <TableCell>Last Seen</TableCell>
                                                <TableCell>Count</TableCell>
                                                <TableCell>Message</TableCell>
                                                <TableCell>URL</TableCell>
                                            </TableRow>
                                        </TableHead>
                                        <TableBody>
                                            {client_errors.map((ce) => (
                                                <TableRow key={ce.id}>
                                                    <TableCell sx={{ fontSize: '0.73rem', whiteSpace: 'nowrap' }}>{ce.last_seen_at}</TableCell>
                                                    <TableCell><Chip size="small" color="error" label={`${ce.occurrences}x`} sx={{ fontWeight: 800 }} /></TableCell>
                                                    <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.75rem', wordBreak: 'break-word' }}>{ce.message}</TableCell>
                                                    <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.72rem', maxWidth: 260, wordBreak: 'break-word' }}>{ce.url || '—'}</TableCell>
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
        </AdminLayout>
    );
}
