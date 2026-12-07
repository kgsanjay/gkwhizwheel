import React, { useEffect, useState } from 'react';
import GetAppRoundedIcon from '@mui/icons-material/GetAppRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import IosShareRoundedIcon from '@mui/icons-material/IosShareRounded';

const DISMISS_KEY = 'ww_pwa_install_dismissed';

export default function InstallAppPrompt({ variant = 'footer' }) {
    const [deferredPrompt, setDeferredPrompt] = useState(null);
    const [isStandalone, setIsStandalone] = useState(false);
    const [isIosSafari, setIsIosSafari] = useState(false);
    const [dismissed, setDismissed] = useState(false);
    const [showIosTip, setShowIosTip] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        const standalone = window.matchMedia?.('(display-mode: standalone)')?.matches || window.navigator?.standalone === true;
        setIsStandalone(Boolean(standalone));

        const ua = window.navigator?.userAgent || '';
        const ios = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
        setIsIosSafari(ios);

        try {
            if (localStorage.getItem(DISMISS_KEY) === '1') {
                setDismissed(true);
            }
        } catch {
            // ignore storage errors
        }

        const onBeforeInstall = (e) => {
            e.preventDefault();
            setDeferredPrompt(e);
        };
        const onInstalled = () => {
            setDeferredPrompt(null);
            setIsStandalone(true);
        };

        window.addEventListener('beforeinstallprompt', onBeforeInstall);
        window.addEventListener('appinstalled', onInstalled);
        return () => {
            window.removeEventListener('beforeinstallprompt', onBeforeInstall);
            window.removeEventListener('appinstalled', onInstalled);
        };
    }, []);

    if (isStandalone || dismissed || (!deferredPrompt && !isIosSafari)) {
        return null;
    }

    const handleInstall = async () => {
        if (deferredPrompt) {
            deferredPrompt.prompt();
            try {
                const { outcome } = await deferredPrompt.userChoice;
                if (outcome === 'accepted') {
                    setDeferredPrompt(null);
                }
            } catch {
                // ignore cancelled prompt
            }
            return;
        }
        setShowIosTip((prev) => !prev);
    };

    const handleDismiss = (e) => {
        e.stopPropagation();
        setDismissed(true);
        try {
            localStorage.setItem(DISMISS_KEY, '1');
        } catch {
            // ignore storage errors
        }
    };

    if (variant === 'admin-menu') {
        return (
            <div className="mb-3">
                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={handleInstall}
                        className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-bold flex items-center justify-center gap-2 hover:bg-blue-500/15 transition cursor-pointer"
                    >
                        <GetAppRoundedIcon sx={{ fontSize: 17 }} />
                        <span>Install WhizWheel App</span>
                    </button>
                    <button
                        type="button"
                        onClick={handleDismiss}
                        aria-label="Dismiss install prompt"
                        className="w-10 h-11 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center justify-center bg-transparent cursor-pointer shrink-0"
                    >
                        <CloseRoundedIcon sx={{ fontSize: 16 }} />
                    </button>
                </div>
                {showIosTip && (
                    <p className="mt-1.5 text-[11px] text-center text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg px-2.5 py-1.5 flex items-center justify-center gap-1">
                        <IosShareRoundedIcon sx={{ fontSize: 14 }} />
                        <span>Tap <strong>Share</strong> → <strong>Add to Home Screen</strong></span>
                    </p>
                )}
            </div>
        );
    }

    return (
        <div className="relative inline-flex flex-col items-start">
            <div className="inline-flex items-center gap-1 rounded-full bg-white/5 border border-white/10 pl-3 pr-1.5 py-1">
                <button
                    type="button"
                    onClick={handleInstall}
                    className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-400 hover:text-blue-300 bg-transparent border-0 p-0 cursor-pointer"
                >
                    <GetAppRoundedIcon sx={{ fontSize: 14 }} />
                    <span>Install WhizWheel App</span>
                </button>
                <button
                    type="button"
                    onClick={handleDismiss}
                    aria-label="Dismiss install app prompt"
                    className="inline-flex items-center justify-center w-5 h-5 rounded-full text-slate-400 hover:text-white bg-transparent border-0 p-0 cursor-pointer"
                >
                    <CloseRoundedIcon sx={{ fontSize: 13 }} />
                </button>
            </div>
            {showIosTip && (
                <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-white/15 text-[11px] text-slate-200">
                    <IosShareRoundedIcon sx={{ fontSize: 13 }} className="text-blue-400" />
                    <span>Tap <strong>Share</strong> → <strong>Add to Home Screen</strong></span>
                </div>
            )}
        </div>
    );
}
