import React, { useState } from 'react';
import ShareRoundedIcon from '@mui/icons-material/ShareRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';

function resolveHubLabel(hubLocation = '') {
    const lower = String(hubLocation).toLowerCase();
    if (lower.includes('honnavar')) {
        return hubLocation.includes('Sharavathi') ? hubLocation : 'Honnavar — Sharavathi Circle';
    }
    if (lower.includes('murudeshwar')) {
        return hubLocation.includes('KSRTC') ? hubLocation : 'Murudeshwar — Near KSRTC Bus Stop';
    }
    return hubLocation || 'Honnavar — Sharavathi Circle';
}

export default function SharePassButton({
    bookingReference = '',
    vehicleOrServiceName = '',
    pickupDateTime = '',
    hubLocation = '',
    mapsUrl = '',
    passUrl = '',
    fullWidth = false,
    className = '',
}) {
    const [copied, setCopied] = useState(false);

    const handleShare = async () => {
        const resolvedPassUrl = passUrl || (typeof window !== 'undefined' ? window.location.href : '');
        const resolvedHub = resolveHubLabel(hubLocation);
        const summary = [
            'G.K. WhizWheel Digital Hub Pass',
            bookingReference ? `Booking Ref: #${bookingReference}` : null,
            vehicleOrServiceName ? `Vehicle / Service: ${vehicleOrServiceName}` : null,
            pickupDateTime ? `Pickup: ${pickupDateTime}` : null,
            `Hub: ${resolvedHub}`,
            mapsUrl ? `Google Maps: ${mapsUrl}` : null,
            resolvedPassUrl ? `QR Pass: ${resolvedPassUrl}` : null,
        ]
            .filter(Boolean)
            .join('\n');

        const payload = {
            title: `WhizWheel Pass #${bookingReference}`,
            text: summary,
            url: resolvedPassUrl,
        };

        if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
            try {
                if (!navigator.canShare || navigator.canShare(payload)) {
                    await navigator.share(payload);
                    return;
                }
            } catch (err) {
                if (err?.name === 'AbortError') {
                    return;
                }
            }
        }

        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
            try {
                await navigator.clipboard.writeText(summary);
                setCopied(true);
                setTimeout(() => setCopied(false), 2400);
            } catch {
                // ignore clipboard permission errors
            }
        }
    };

    return (
        <div className={`relative ${fullWidth ? 'w-full' : 'inline-flex'}`}>
            <button
                type="button"
                onClick={handleShare}
                className={`${fullWidth ? 'w-full' : ''} min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm shadow-blue-600/20 transition cursor-pointer ${className}`}
            >
                {copied ? <CheckRoundedIcon sx={{ fontSize: 17 }} /> : <ShareRoundedIcon sx={{ fontSize: 17 }} />}
                <span>{copied ? 'Pass details & link copied!' : 'Share Pass'}</span>
            </button>
        </div>
    );
}
