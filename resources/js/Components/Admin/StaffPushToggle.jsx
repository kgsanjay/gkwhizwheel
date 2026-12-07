import React, { useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import NotificationsOffOutlinedIcon from '@mui/icons-material/NotificationsOffOutlined';

function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}

export default function StaffPushToggle({ variant = 'menu' }) {
    const { auth = {} } = usePage().props;
    const vapidPublicKey = auth?.user?.vapid_public_key || '';
    const initialSubscribed = Boolean(auth?.user?.has_push_subscription);

    const [supported, setSupported] = useState(false);
    const [enabled, setEnabled] = useState(initialSubscribed);
    const [loading, setLoading] = useState(false);
    const [statusMsg, setStatusMsg] = useState('');

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const ok = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
        setSupported(ok);
        if (!ok) return;

        navigator.serviceWorker.ready
            .then((reg) => reg.pushManager.getSubscription())
            .then((sub) => {
                if (sub) setEnabled(true);
            })
            .catch(() => {});
    }, []);

    const csrfToken = () => document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';

    const handleToggle = async () => {
        if (!supported) {
            setStatusMsg('Push notifications are not supported on this browser.');
            return;
        }
        if (!vapidPublicKey && !enabled) {
            setStatusMsg('VAPID keys not configured on server yet.');
            return;
        }

        setLoading(true);
        setStatusMsg('');
        try {
            const registration = await navigator.serviceWorker.ready;

            if (enabled) {
                const sub = await registration.pushManager.getSubscription();
                const endpoint = sub?.endpoint || null;
                if (sub) {
                    await sub.unsubscribe();
                }
                await fetch('/admin/push/unsubscribe', {
                    method: 'DELETE',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRF-TOKEN': csrfToken(),
                        Accept: 'application/json',
                    },
                    credentials: 'same-origin',
                    body: JSON.stringify({ endpoint }),
                });
                setEnabled(false);
                setStatusMsg('Live Push Alerts paused on this device.');
            } else {
                const permission = await Notification.requestPermission();
                if (permission !== 'granted') {
                    setStatusMsg('Notification permission denied in browser settings.');
                    return;
                }

                const subscription = await registration.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
                });

                const json = subscription.toJSON();
                const res = await fetch('/admin/push/subscribe', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRF-TOKEN': csrfToken(),
                        Accept: 'application/json',
                    },
                    credentials: 'same-origin',
                    body: JSON.stringify({
                        endpoint: json.endpoint,
                        keys: json.keys,
                    }),
                });

                if (!res.ok) {
                    throw new Error('Could not save push subscription.');
                }

                setEnabled(true);
                setStatusMsg('Live Push Alerts enabled!');
            }
        } catch (err) {
            setStatusMsg(err?.message || 'Unable to update push alerts.');
        } finally {
            setLoading(false);
        }
    };

    const handleTestPush = async () => {
        setLoading(true);
        setStatusMsg('');
        try {
            const res = await fetch('/admin/push/test', {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': csrfToken(),
                    Accept: 'application/json',
                },
                credentials: 'same-origin',
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok) {
                setStatusMsg(data.sent > 0 ? 'Test alert sent!' : 'Subscribed (0 active endpoints reached).');
            } else {
                setStatusMsg(data.message || 'Test alert failed.');
            }
        } catch {
            setStatusMsg('Network error sending test alert.');
        } finally {
            setLoading(false);
        }
    };

    if (variant === 'card') {
        return (
            <div className="mb-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${enabled ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                        {enabled ? <NotificationsActiveOutlinedIcon sx={{ fontSize: 20 }} /> : <NotificationsOffOutlinedIcon sx={{ fontSize: 20 }} />}
                    </div>
                    <div>
                        <p className="text-sm font-extrabold text-slate-900 dark:text-white m-0">
                            Live Booking Push Alerts
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 m-0 mt-0.5">
                            Instant lock-screen alerts on this phone for confirmed bookings and 30m+ overdue rentals.
                        </p>
                        {statusMsg && (
                            <p className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 m-0 mt-1">{statusMsg}</p>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    {enabled && (
                        <button
                            type="button"
                            disabled={loading}
                            onClick={handleTestPush}
                            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                        >
                            Send Test
                        </button>
                    )}
                    <button
                        type="button"
                        disabled={loading}
                        onClick={handleToggle}
                        className={`px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer disabled:opacity-50 ${
                            enabled
                                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                : 'bg-blue-600 text-white hover:bg-blue-700'
                        }`}
                    >
                        {loading ? 'Saving...' : enabled ? 'Enabled (Turn Off)' : 'Enable Push Alerts'}
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="mb-3">
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    disabled={loading}
                    onClick={handleToggle}
                    className={`flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50 ${
                        enabled
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200'
                    }`}
                >
                    {enabled ? <NotificationsActiveOutlinedIcon sx={{ fontSize: 17 }} /> : <NotificationsOffOutlinedIcon sx={{ fontSize: 17 }} />}
                    <span>{loading ? 'Updating...' : enabled ? 'Live Booking Push Alerts: ON' : 'Enable Live Booking Push Alerts'}</span>
                </button>
                {enabled && (
                    <button
                        type="button"
                        disabled={loading}
                        onClick={handleTestPush}
                        className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 cursor-pointer shrink-0 disabled:opacity-50"
                    >
                        Test
                    </button>
                )}
            </div>
            {statusMsg && (
                <p className="mt-1 text-[11px] text-center font-medium text-blue-600 dark:text-blue-400">{statusMsg}</p>
            )}
        </div>
    );
}
