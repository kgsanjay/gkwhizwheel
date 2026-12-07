import React, { useEffect, useState } from 'react';
import CookieOutlinedIcon from '@mui/icons-material/CookieOutlined';
import CloseIcon from '@mui/icons-material/Close';

const CONSENT_COOKIE = 'ww_cookie_consent';
const MAX_AGE_SECONDS = 180 * 24 * 60 * 60; // 180 days

function readConsentCookie() {
    if (typeof document === 'undefined') return null;
    const match = document.cookie.match(new RegExp(`(?:^|; )${CONSENT_COOKIE}=([^;]*)`));
    if (!match) return null;
    try {
        return JSON.parse(decodeURIComponent(match[1]));
    } catch {
        return null;
    }
}

function writeConsentCookie(analytics) {
    if (typeof document === 'undefined') return;
    const payload = JSON.stringify({
        essential: true,
        analytics: Boolean(analytics),
        updated_at: new Date().toISOString(),
    });
    const secureAttr = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${CONSENT_COOKIE}=${encodeURIComponent(payload)}; Max-Age=${MAX_AGE_SECONDS}; Path=/; SameSite=Lax${secureAttr}`;
}

export default function CookieConsent() {
    const [visible, setVisible] = useState(false);
    const [showPreferences, setShowPreferences] = useState(false);
    const [analyticsEnabled, setAnalyticsEnabled] = useState(true);

    useEffect(() => {
        const existing = readConsentCookie();
        if (!existing) {
            setVisible(true);
        } else {
            setAnalyticsEnabled(Boolean(existing.analytics));
        }

        const handleOpenSettings = () => {
            const current = readConsentCookie();
            setAnalyticsEnabled(current ? Boolean(current.analytics) : true);
            setShowPreferences(true);
            setVisible(true);
        };

        window.addEventListener('ww:open-cookie-settings', handleOpenSettings);
        return () => window.removeEventListener('ww:open-cookie-settings', handleOpenSettings);
    }, []);

    if (!visible) return null;

    const saveAndClose = (analytics) => {
        writeConsentCookie(analytics);
        setAnalyticsEnabled(analytics);
        setShowPreferences(false);
        setVisible(false);
    };

    return (
        <aside
            aria-label="Cookie consent"
            className="fixed bottom-16 md:bottom-4 left-3 right-3 md:left-auto md:right-4 md:max-w-md z-40 rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-2xl p-4 text-slate-800 dark:text-slate-100"
        >
            <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                    <CookieOutlinedIcon sx={{ fontSize: 19 }} className="text-amber-500 shrink-0" />
                    <h3 className="text-xs font-extrabold tracking-tight text-slate-900 dark:text-white">
                        Cookie &amp; Session Preferences
                    </h3>
                </div>
                <button
                    type="button"
                    aria-label="Close cookie banner"
                    onClick={() => saveAndClose(false)}
                    className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 cursor-pointer"
                >
                    <CloseIcon sx={{ fontSize: 16 }} />
                </button>
            </div>

            <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 mb-3">
                We use essential cookies to keep your login, selected branch, and PhonePe checkout session active. Optional analytics cookies help us improve coastal routes.
            </p>

            {showPreferences && (
                <div className="mb-3 space-y-2 rounded-xl border border-slate-200 dark:border-slate-700/70 bg-slate-50 dark:bg-slate-800/60 p-3">
                    <div className="flex items-center justify-between gap-2">
                        <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">Essential Cookies</p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">Session auth, hub selection, cart &amp; theme</p>
                        </div>
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                            Always Active
                        </span>
                    </div>
                    <label className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-700/60 cursor-pointer">
                        <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">Analytics &amp; Ads Cookies</p>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400">Helps measure traffic &amp; route popularity</p>
                        </div>
                        <input
                            type="checkbox"
                            checked={analyticsEnabled}
                            onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                            className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                        />
                    </label>
                </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
                {showPreferences ? (
                    <button
                        type="button"
                        onClick={() => saveAndClose(analyticsEnabled)}
                        className="flex-1 min-h-[38px] px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs transition cursor-pointer"
                    >
                        Save Preferences
                    </button>
                ) : (
                    <>
                        <button
                            type="button"
                            onClick={() => saveAndClose(true)}
                            className="flex-1 min-h-[38px] px-3 rounded-xl bg-slate-900 dark:bg-amber-500 hover:opacity-95 text-white dark:text-slate-950 font-extrabold text-xs transition cursor-pointer whitespace-nowrap"
                        >
                            Accept All
                        </button>
                        <button
                            type="button"
                            onClick={() => saveAndClose(false)}
                            className="flex-1 min-h-[38px] px-3 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer whitespace-nowrap"
                        >
                            Essential Only
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowPreferences(true)}
                            className="w-full text-center text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline py-1 cursor-pointer"
                        >
                            Manage Preferences
                        </button>
                    </>
                )}
            </div>
        </aside>
    );
}
