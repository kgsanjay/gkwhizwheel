import React, { useState } from 'react';
import MyLocationRoundedIcon from '@mui/icons-material/MyLocationRounded';
import { findNearestHub } from '@/utils/hubDistance';

export default function NearestHubButton({ branches = [], onSelectBranch, className = '' }) {
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState(null); // { type: 'success' | 'error', text: string }

    const handleDetectNearest = () => {
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
            setStatus({
                type: 'error',
                text: 'Location unavailable — select Honnavar or Murudeshwar manually',
            });
            return;
        }

        setLoading(true);
        setStatus(null);

        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setLoading(false);
                const result = findNearestHub(pos.coords.latitude, pos.coords.longitude, branches);
                if (result?.branch) {
                    onSelectBranch?.(result.branch);
                    setStatus({ type: 'success', text: result.label });
                }
            },
            () => {
                setLoading(false);
                setStatus({
                    type: 'error',
                    text: 'Location unavailable — select Honnavar or Murudeshwar manually',
                });
            },
            { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
        );
    };

    return (
        <div className={`flex flex-col gap-1.5 ${className}`}>
            <button
                type="button"
                disabled={loading}
                onClick={handleDetectNearest}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/15 active:scale-[0.99] text-blue-700 dark:text-blue-300 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
                <MyLocationRoundedIcon sx={{ fontSize: 16 }} className={loading ? 'animate-spin' : ''} />
                <span>{loading ? 'Locating...' : 'Nearest Hub'}</span>
            </button>
            {status && (
                <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        status.type === 'success'
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25'
                            : 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/25'
                    }`}
                >
                    {status.text}
                </span>
            )}
        </div>
    );
}
