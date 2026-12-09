import React, { useEffect, useMemo, useState } from 'react';
import { usePage } from '@inertiajs/react';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import CloseIcon from '@mui/icons-material/Close';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { trackWhatsAppClick } from '@/utils/analytics';

const QUICK_QUESTIONS = [
    'Check Bike Availability',
    'Homestay + Boating Package',
    'Cab Fare Quote',
    'Custom Pickup / Help',
];

function normalizeWhatsappDigits(raw) {
    const digits = String(raw || '').replace(/\D/g, '');
    if (!digits) return '';
    return digits.length === 10 ? `91${digits}` : digits;
}

function formatIndianPhone(digits) {
    if (!digits) return '';
    if (digits.length === 12 && digits.startsWith('91')) {
        return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
    }
    if (digits.length === 10) {
        return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
    }
    return `+${digits}`;
}

export default function FloatingWhatsAppWidget() {
    const {
        public_branches: publicBranches = [],
        active_branch: activeBranch = null,
        site_settings: siteSettings = {},
    } = usePage().props || {};

    const hubOptions = useMemo(() => {
        const list = Array.isArray(publicBranches) ? publicBranches : [];
        const mapped = list
            .map((branch) => {
                const digits = normalizeWhatsappDigits(
                    branch?.whatsapp_number || branch?.whatsapp || branch?.phone || siteSettings?.whatsapp_number
                );
                if (!digits) return null;
                const city = (branch?.city || branch?.name || 'Hub').replace(/\s*Hub$/i, '');
                return {
                    key: branch?.slug || String(branch?.id || city.toLowerCase()),
                    label: `${city} Hub`,
                    displayPhone: formatIndianPhone(digits),
                    digits,
                };
            })
            .filter(Boolean);

        if (mapped.length > 0) return mapped;

        const fallbackDigits = normalizeWhatsappDigits(
            activeBranch?.whatsapp_number || activeBranch?.whatsapp || activeBranch?.phone || siteSettings?.whatsapp_number || siteSettings?.primary_phone
        );
        if (!fallbackDigits) return [];

        const city = (activeBranch?.city || activeBranch?.name || 'WhizWheel').replace(/\s*Hub$/i, '');
        return [{
            key: activeBranch?.slug || 'default',
            label: `${city} Hub`,
            displayPhone: formatIndianPhone(fallbackDigits),
            digits: fallbackDigits,
        }];
    }, [publicBranches, activeBranch, siteSettings]);

    const [open, setOpen] = useState(false);
    const defaultKey = activeBranch?.slug || hubOptions[0]?.key || '';
    const [selectedHubKey, setSelectedHubKey] = useState(defaultKey);
    const [selectedPrompt, setSelectedPrompt] = useState('');
    const [message, setMessage] = useState('Hi GK WhizWheel, I would like to check availability.');

    useEffect(() => {
        if (activeBranch?.slug) {
            setSelectedHubKey(activeBranch.slug);
        }
    }, [activeBranch?.slug]);

    const selectedHub = hubOptions.find((h) => h.key === selectedHubKey) || hubOptions[0] || null;
    if (!selectedHub) return null;

    const handleStartChat = (e) => {
        e?.preventDefault();
        trackWhatsAppClick({ hub: selectedHub.key });
        const text = String(message || '').trim() || `Hi GK WhizWheel ${selectedHub.label}, I need assistance.`;
        const url = `https://wa.me/${selectedHub.digits}?text=${encodeURIComponent(text)}`;
        window.open(url, '_blank', 'noopener,noreferrer');
    };

    return (
        <div className="fixed bottom-24 md:bottom-5 right-4 md:right-5 z-40 flex flex-col items-end gap-2.5">
            {open && (
                <div
                    role="dialog"
                    aria-label="WhatsApp Quick Chat"
                    className="w-[310px] sm:w-[330px] rounded-2xl backdrop-blur-md bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden transition-all duration-200"
                >
                    <div className="px-4 py-3 bg-emerald-600 text-white flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                            <WhatsAppIcon sx={{ fontSize: 20 }} />
                            <div className="min-w-0">
                                <p className="m-0 text-xs font-extrabold leading-tight truncate">
                                    G.K. WhizWheel Quick Chat
                                </p>
                                <p className="m-0 text-[11px] text-emerald-100 leading-tight truncate tabular-nums">
                                    {selectedHub.label} · {selectedHub.displayPhone}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            aria-label="Close WhatsApp quick chat"
                            className="p-1 rounded-full bg-white/15 hover:bg-white/25 text-white border-0 cursor-pointer inline-flex items-center justify-center"
                        >
                            <CloseIcon sx={{ fontSize: 16 }} />
                        </button>
                    </div>

                    <form onSubmit={handleStartChat} className="p-3.5 space-y-3">
                        {hubOptions.length > 1 && (
                            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
                                {hubOptions.map((hub) => {
                                    const active = hub.key === selectedHub.key;
                                    return (
                                        <button
                                            key={hub.key}
                                            type="button"
                                            onClick={() => setSelectedHubKey(hub.key)}
                                            className={`px-2 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                                                active
                                                    ? 'bg-amber-50 dark:bg-amber-500/15 border border-amber-500 ring-1 ring-amber-400 shadow-sm text-amber-700 dark:text-amber-300'
                                                    : 'bg-transparent border border-transparent text-slate-600 dark:text-slate-300'
                                            }`}
                                        >
                                            <div>{hub.label}</div>
                                            <div
                                                className={`text-[10px] tabular-nums ${
                                                    active
                                                        ? 'text-amber-600 dark:text-amber-400'
                                                        : 'text-slate-500 dark:text-slate-400'
                                                }`}
                                            >
                                                {hub.displayPhone}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        <div className="flex flex-wrap gap-1.5">
                            {QUICK_QUESTIONS.map((q) => {
                                const isSelected = selectedPrompt === q;
                                return (
                                    <button
                                        key={q}
                                        type="button"
                                        onClick={() => {
                                            setSelectedPrompt(q);
                                            setMessage(`Hi ${selectedHub.label}, ${q}`);
                                        }}
                                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer transition ${
                                            isSelected
                                                ? 'border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400'
                                                : 'bg-slate-100 border-slate-200 text-slate-700 hover:border-amber-500 hover:bg-amber-50 hover:text-amber-800 dark:bg-slate-800 dark:text-slate-200 dark:border-white/10 dark:hover:bg-amber-500/20 dark:hover:text-amber-200'
                                        }`}
                                    >
                                        {q}
                                    </button>
                                );
                            })}
                        </div>

                        <textarea
                            rows={2}
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            placeholder="Type your question..."
                            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 px-3 py-2 text-xs resize-none outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                        />

                        <button
                            type="submit"
                            className="w-full h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold border-0 cursor-pointer inline-flex items-center justify-center gap-1.5 shadow-sm transition"
                        >
                            <WhatsAppIcon sx={{ fontSize: 16 }} />
                            <span>Start WhatsApp Chat</span>
                            <OpenInNewIcon sx={{ fontSize: 14 }} />
                        </button>
                    </form>
                </div>
            )}

            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-label="Open WhatsApp quick chat"
                aria-expanded={open}
                className="w-12 h-12 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white border-0 shadow-lg hover:shadow-xl cursor-pointer inline-flex items-center justify-center transition-transform duration-200 hover:scale-105"
            >
                {open ? <CloseIcon sx={{ fontSize: 22 }} /> : <WhatsAppIcon sx={{ fontSize: 24 }} />}
            </button>
        </div>
    );
}
