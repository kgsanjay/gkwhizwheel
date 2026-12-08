import { useCallback, useEffect, useState } from 'react';

function checkIsStandalone() {
    if (typeof window === 'undefined') return false;
    return Boolean(
        window.matchMedia?.('(display-mode: standalone)')?.matches ||
        window.navigator?.standalone === true
    );
}

function checkIsIosSafari() {
    if (typeof window === 'undefined') return false;
    const ua = window.navigator?.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
}

export default function usePwaInstall() {
    const [deferredPrompt, setDeferredPrompt] = useState(() =>
        typeof window !== 'undefined' ? window.__wwDeferredInstallPrompt || null : null
    );
    const [isInstalled, setIsInstalled] = useState(() => checkIsStandalone());
    const [isIosSafari] = useState(() => checkIsIosSafari());

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        const syncPrompt = () => {
            setDeferredPrompt(window.__wwDeferredInstallPrompt || null);
        };

        const onBeforeInstall = (e) => {
            e.preventDefault();
            window.__wwDeferredInstallPrompt = e;
            setDeferredPrompt(e);
        };

        const onInstalled = () => {
            window.__wwDeferredInstallPrompt = null;
            setDeferredPrompt(null);
            setIsInstalled(true);
        };

        syncPrompt();
        setIsInstalled(checkIsStandalone());

        window.addEventListener('ww-pwa-prompt-ready', syncPrompt);
        window.addEventListener('ww-pwa-installed', onInstalled);
        window.addEventListener('beforeinstallprompt', onBeforeInstall);
        window.addEventListener('appinstalled', onInstalled);

        return () => {
            window.removeEventListener('ww-pwa-prompt-ready', syncPrompt);
            window.removeEventListener('ww-pwa-installed', onInstalled);
            window.removeEventListener('beforeinstallprompt', onBeforeInstall);
            window.removeEventListener('appinstalled', onInstalled);
        };
    }, []);

    const promptInstall = useCallback(async () => {
        const promptEvent = deferredPrompt || (typeof window !== 'undefined' ? window.__wwDeferredInstallPrompt : null);
        if (!promptEvent) {
            return { status: 'unavailable' };
        }

        promptEvent.prompt();
        try {
            const { outcome } = await promptEvent.userChoice;
            if (outcome === 'accepted') {
                if (typeof window !== 'undefined') {
                    window.__wwDeferredInstallPrompt = null;
                }
                setDeferredPrompt(null);
                return { status: 'accepted' };
            }
            return { status: 'dismissed' };
        } catch {
            return { status: 'dismissed' };
        }
    }, [deferredPrompt]);

    return {
        canInstall: Boolean(deferredPrompt),
        isInstalled,
        isIosSafari,
        promptInstall,
    };
}
