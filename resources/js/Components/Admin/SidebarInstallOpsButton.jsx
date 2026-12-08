import React, { useState } from 'react';
import { usePage } from '@inertiajs/react';
import {
    Box,
    Button,
    Dialog,
    DialogContent,
    DialogTitle,
    IconButton,
    Tooltip,
    Typography,
} from '@mui/material';
import InstallMobileIcon from '@mui/icons-material/InstallMobile';
import CloseIcon from '@mui/icons-material/Close';
import usePwaInstall from '@/Hooks/usePwaInstall';

const ALLOWED_OPS_ROLES = new Set([
    'super_admin',
    'admin',
    'branch_admin',
    'branch_manager',
    'manager',
    'staff',
]);

/**
 * Always-visible sidebar/drawer PWA install trigger for Admin & Staff OPS until standalone installed.
 */
export default function SidebarInstallOpsButton({ collapsed = false, fullWidth = false }) {
    const { auth = {} } = usePage().props || {};
    const role = String(auth?.user?.role || '').toLowerCase();
    const isOpsUser = Boolean(auth?.admin) || ALLOWED_OPS_ROLES.has(role);

    const { canInstall, isInstalled, promptInstall } = usePwaInstall();
    const [guideOpen, setGuideOpen] = useState(false);

    if (!isOpsUser || isInstalled) {
        return null;
    }

    const handleClick = async () => {
        if (canInstall) {
            const res = await promptInstall();
            if (res?.status === 'accepted') return;
        }
        setGuideOpen(true);
    };

    const button = collapsed ? (
        <Tooltip title="Install OPS App" placement="right">
            <IconButton
                onClick={handleClick}
                aria-label="Install OPS App"
                size="small"
                sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 2,
                    bgcolor: 'rgba(245, 158, 11, 0.14)',
                    color: '#F59E0B',
                    border: '1px solid rgba(245, 158, 11, 0.35)',
                    '&:hover': { bgcolor: 'rgba(245, 158, 11, 0.24)' },
                }}
            >
                <InstallMobileIcon fontSize="small" />
            </IconButton>
        </Tooltip>
    ) : (
        <Button
            type="button"
            onClick={handleClick}
            fullWidth={fullWidth || !collapsed}
            variant="outlined"
            size="small"
            startIcon={<InstallMobileIcon sx={{ color: '#F59E0B' }} />}
            sx={{
                justifyContent: 'flex-start',
                minHeight: 42,
                borderRadius: 2.5,
                textTransform: 'none',
                fontWeight: 700,
                fontSize: '0.82rem',
                borderColor: 'rgba(245, 158, 11, 0.4)',
                bgcolor: 'rgba(245, 158, 11, 0.08)',
                color: '#D97706',
                '&:hover': {
                    borderColor: '#F59E0B',
                    bgcolor: 'rgba(245, 158, 11, 0.16)',
                },
            }}
        >
            Install OPS App
        </Button>
    );

    return (
        <>
            {button}

            <Dialog
                open={guideOpen}
                onClose={() => setGuideOpen(false)}
                maxWidth="xs"
                fullWidth
                PaperProps={{ sx: { borderRadius: 3, overflowX: 'hidden' } }}
            >
                <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 800, fontSize: '1rem' }}>
                    <span className="flex items-center gap-2">
                        <InstallMobileIcon sx={{ color: '#F59E0B' }} />
                        Install WhizWheel OPS App
                    </span>
                    <IconButton size="small" onClick={() => setGuideOpen(false)} aria-label="Close install guide">
                        <CloseIcon fontSize="small" />
                    </IconButton>
                </DialogTitle>
                <DialogContent dividers>
                    <Box className="space-y-3 text-sm">
                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10">
                            <Typography variant="body2" fontWeight={700}>
                                1. Open Browser Menu
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                Tap the browser menu icon (<strong>⋮</strong> in Chrome/Edge or <strong>Share</strong> in iOS Safari).
                            </Typography>
                        </div>
                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10">
                            <Typography variant="body2" fontWeight={700}>
                                2. Select &ldquo;Install App&rdquo; or &ldquo;Add to Home Screen&rdquo;
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                Confirm the installation prompt to pin the OPS console.
                            </Typography>
                        </div>
                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10">
                            <Typography variant="body2" fontWeight={700}>
                                3. Launch in Standalone OPS Mode
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                Open WhizWheel OPS directly from your home screen or desktop app launcher for full-screen scanning &amp; dispatch.
                            </Typography>
                        </div>
                    </Box>
                </DialogContent>
            </Dialog>
        </>
    );
}
