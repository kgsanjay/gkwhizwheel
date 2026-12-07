import React, { useState } from 'react';
import {
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    Stack,
    Tooltip,
    Typography,
} from '@mui/material';
import InstallMobileIcon from '@mui/icons-material/InstallMobile';
import GetAppRoundedIcon from '@mui/icons-material/GetAppRounded';
import IosShareIcon from '@mui/icons-material/IosShare';
import CloseIcon from '@mui/icons-material/Close';
import usePwaInstall from '@/hooks/usePwaInstall';

/**
 * Reusable PWA Install CTA supporting native Chromium install prompt
 * and a step-by-step iOS/fallback Add-to-Home-Screen instruction modal.
 */
export default function InstallAppButton({
    variant = 'customer-drawer',
    label,
    onAction,
}) {
    const { canInstall, isInstalled, isIosSafari, promptInstall } = usePwaInstall();
    const [helpModalOpen, setHelpModalOpen] = useState(false);

    if (isInstalled) {
        return null;
    }

    const handleClick = async () => {
        if (onAction) onAction();
        if (canInstall) {
            const result = await promptInstall();
            if (result.status !== 'unavailable') {
                return;
            }
        }
        setHelpModalOpen(true);
    };

    const resolvedLabel =
        label ||
        (variant === 'qr-pass'
            ? 'Save App & Offline Pass to Home Screen'
            : variant.startsWith('admin')
              ? 'Install WhizWheel OPS App'
              : 'Install App');

    const renderTrigger = () => {
        if (variant === 'customer-header') {
            return (
                <Button
                    type="button"
                    onClick={handleClick}
                    size="small"
                    variant="outlined"
                    startIcon={<InstallMobileIcon sx={{ fontSize: 16 }} />}
                    sx={{
                        minHeight: 40,
                        px: 1.5,
                        borderRadius: 2,
                        textTransform: 'none',
                        fontWeight: 750,
                        fontSize: '0.78rem',
                        borderColor: 'rgba(37, 99, 235, 0.35)',
                        color: 'primary.main',
                        whiteSpace: 'nowrap',
                        '&:hover': {
                            borderColor: 'primary.main',
                            bgcolor: 'rgba(37, 99, 235, 0.08)',
                        },
                    }}
                >
                    {resolvedLabel}
                </Button>
            );
        }

        if (variant === 'customer-drawer') {
            return (
                <Button
                    type="button"
                    onClick={handleClick}
                    fullWidth
                    variant="contained"
                    startIcon={<InstallMobileIcon sx={{ fontSize: 18 }} />}
                    sx={{
                        minHeight: 42,
                        borderRadius: 2,
                        textTransform: 'none',
                        fontWeight: 800,
                        fontSize: '0.84rem',
                        bgcolor: '#2563EB',
                        color: '#FFFFFF',
                        boxShadow: 'none',
                        '&:hover': { bgcolor: '#1D4ED8', boxShadow: 'none' },
                    }}
                >
                    {resolvedLabel}
                </Button>
            );
        }

        if (variant === 'qr-pass') {
            return (
                <Button
                    type="button"
                    onClick={handleClick}
                    variant="outlined"
                    color="primary"
                    size="small"
                    startIcon={<InstallMobileIcon sx={{ fontSize: 17 }} />}
                    sx={{
                        minHeight: 40,
                        mt: 1.5,
                        px: 2,
                        borderRadius: 2.5,
                        textTransform: 'none',
                        fontWeight: 800,
                        fontSize: '0.78rem',
                        borderColor: 'rgba(37, 99, 235, 0.4)',
                    }}
                >
                    {resolvedLabel}
                </Button>
            );
        }

        if (variant === 'admin-sidebar-collapsed') {
            return (
                <Tooltip title={resolvedLabel} placement="right">
                    <IconButton
                        type="button"
                        onClick={handleClick}
                        aria-label={resolvedLabel}
                        sx={{
                            width: 40,
                            height: 40,
                            borderRadius: 2,
                            bgcolor: 'rgba(37, 99, 235, 0.12)',
                            color: 'primary.main',
                            border: '1px solid rgba(37, 99, 235, 0.3)',
                            '&:hover': { bgcolor: 'rgba(37, 99, 235, 0.2)' },
                        }}
                    >
                        <InstallMobileIcon sx={{ fontSize: 19 }} />
                    </IconButton>
                </Tooltip>
            );
        }

        if (variant === 'admin-sidebar') {
            return (
                <Button
                    type="button"
                    onClick={handleClick}
                    fullWidth
                    variant="outlined"
                    startIcon={<InstallMobileIcon sx={{ fontSize: 18 }} />}
                    sx={{
                        minHeight: 40,
                        borderRadius: 2,
                        textTransform: 'none',
                        fontWeight: 800,
                        fontSize: '0.78rem',
                        justifyContent: 'flex-start',
                        px: 1.5,
                        borderColor: 'rgba(37, 99, 235, 0.35)',
                        color: 'primary.main',
                        bgcolor: 'rgba(37, 99, 235, 0.08)',
                        '&:hover': { bgcolor: 'rgba(37, 99, 235, 0.15)', borderColor: 'primary.main' },
                    }}
                >
                    {resolvedLabel}
                </Button>
            );
        }

        // Default: 'admin-menu' (slide-up mobile Menu drawer row)
        return (
            <button
                type="button"
                onClick={handleClick}
                className="w-full min-h-[44px] mb-3 px-3.5 py-2.5 rounded-xl border border-blue-500/35 bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-extrabold flex items-center justify-center gap-2 hover:bg-blue-500/15 transition cursor-pointer"
            >
                <GetAppRoundedIcon sx={{ fontSize: 18 }} />
                <span>{resolvedLabel}</span>
            </button>
        );
    };

    const isOps = variant.startsWith('admin');

    return (
        <>
            {renderTrigger()}

            <Dialog
                open={helpModalOpen}
                onClose={() => setHelpModalOpen(false)}
                maxWidth="xs"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        p: 0.5,
                        overflowX: 'hidden',
                    },
                }}
            >
                <DialogTitle sx={{ fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <InstallMobileIcon color="primary" />
                        <span>{isOps ? 'Install WhizWheel OPS App' : 'Install WhizWheel App'}</span>
                    </Box>
                    <IconButton size="small" onClick={() => setHelpModalOpen(false)} aria-label="Close install instructions">
                        <CloseIcon fontSize="small" />
                    </IconButton>
                </DialogTitle>
                <DialogContent sx={{ overflowX: 'hidden' }}>
                    <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                        {isOps
                            ? 'Add the Ground OPS Console to your home screen for instant QR scanning and dispatch access.'
                            : 'Add G.K. WhizWheel to your home screen for 1-tap trips, offline QR passes, and instant booking.'}
                    </Typography>
                    <Stack spacing={1.5}>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                            <Box sx={{ width: 24, height: 24, borderRadius: '50%', bgcolor: 'action.selected', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.75rem', flexShrink: 0 }}>
                                1
                            </Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                Tap the <strong>Share</strong> button <IosShareIcon sx={{ fontSize: 16, verticalAlign: 'middle', mx: 0.3 }} /> in your browser toolbar{isIosSafari ? '' : ' (or Chrome menu)'}.
                            </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                            <Box sx={{ width: 24, height: 24, borderRadius: '50%', bgcolor: 'action.selected', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.75rem', flexShrink: 0 }}>
                                2
                            </Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                Scroll down and tap <strong>"Add to Home Screen"</strong>{isIosSafari ? '' : ' / "Install app"'}.
                            </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                            <Box sx={{ width: 24, height: 24, borderRadius: '50%', bgcolor: 'action.selected', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.75rem', flexShrink: 0 }}>
                                3
                            </Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                Tap <strong>"Add"</strong> to launch <strong>{isOps ? 'WhizWheel OPS' : 'WhizWheel'}</strong> from your home screen.
                            </Typography>
                        </Box>
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ p: 2, pt: 0 }}>
                    <Button variant="contained" onClick={() => setHelpModalOpen(false)} sx={{ fontWeight: 700, textTransform: 'none', borderRadius: 2 }}>
                        Got it!
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
