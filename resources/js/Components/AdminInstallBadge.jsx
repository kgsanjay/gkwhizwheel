import React, { useState } from 'react';
import { usePage } from '@inertiajs/react';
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

const DISMISS_KEY = 'ww_admin_install_dismissed';

/**
 * Bottom-left sticky corner PWA install badge strictly for authenticated Admin & Staff OPS routes.
 */
export default function AdminInstallBadge() {
    const { auth = {} } = usePage().props || {};
    const role = String(auth?.user?.role || '').toLowerCase();
    const isOpsUser = Boolean(auth?.admin) || ALLOWED_OPS_ROLES.has(role);

    const { canInstall, isInstalled, isIosSafari, promptInstall } = usePwaInstall();
    const [dismissed, setDismissed] = useState(() => {
        if (typeof window === 'undefined') return false;
        try {
            return window.sessionStorage?.getItem(DISMISS_KEY) === '1';
        } catch {
            return false;
        }
    });
    const [showIosTip, setShowIosTip] = useState(false);

    if (!isOpsUser || isInstalled || dismissed) {
        return null;
    }

    if (!canInstall && !isIosSafari) {
        return null;
    }

    const handleInstall = async () => {
        if (canInstall) {
            await promptInstall();
            return;
        }
        if (isIosSafari) {
            setShowIosTip((prev) => !prev);
        }
    };

    const handleDismiss = () => {
        setDismissed(true);
        try {
            window.sessionStorage?.setItem(DISMISS_KEY, '1');
        } catch {
            // Ignore storage errors
        }
    };

    return (
        <div className="fixed bottom-20 left-3 md:bottom-4 md:left-4 z-40 flex flex-col items-start gap-2">
            {showIosTip && (
                <div className="px-3 py-1.5 rounded-xl bg-slate-900 text-slate-100 text-[11px] font-medium border border-slate-700/80 shadow-lg">
                    Tap <strong>Share</strong> → <strong>Add to Home Screen</strong>
                </div>
            )}
            <div className="bg-slate-900 text-white shadow-lg border border-slate-700/80 rounded-full px-3.5 py-2 text-xs font-medium flex items-center gap-2">
                <button
                    type="button"
                    onClick={handleInstall}
                    className="inline-flex items-center gap-1.5 bg-transparent border-0 p-0 text-white text-xs font-medium cursor-pointer hover:text-amber-300 transition"
                >
                    <InstallMobileIcon sx={{ fontSize: 16, color: '#F59E0B' }} />
                    <span>Install OPS App</span>
                </button>
                <button
                    type="button"
                    onClick={handleDismiss}
                    aria-label="Dismiss Install OPS App badge"
                    className="ml-0.5 p-0.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white border-0 cursor-pointer inline-flex items-center justify-center"
                >
                    <CloseIcon sx={{ fontSize: 13 }} />
                </button>
            </div>
        </div>
    );
}
