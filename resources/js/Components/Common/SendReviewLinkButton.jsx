import React, { useState } from 'react';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';

export default function SendReviewLinkButton({
    branchName = 'Honnavar Hub',
    reviewUrl = '',
    customerPhone = '',
    variant = 'admin',
    fullWidth = false,
    className = '',
}) {
    const [copied, setCopied] = useState(false);

    const resolvedReviewUrl = reviewUrl || 'https://g.page/r/whizwheel/review';
    const message = `Thank you for riding with G.K. WhizWheel ${branchName}! We'd love a quick 5-star review: ${resolvedReviewUrl}`;

    const handleClick = async () => {
        if (variant === 'customer') {
            if (reviewUrl) {
                window.open(reviewUrl, '_blank', 'noopener,noreferrer');
                return;
            }
        }

        const rawDigits = String(customerPhone || '').replace(/\D/g, '');
        if (rawDigits.length >= 10) {
            const waDigits = rawDigits.length === 10 ? `91${rawDigits}` : rawDigits;
            window.open(`https://wa.me/${waDigits}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
            return;
        }

        if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
            try {
                await navigator.share({
                    title: `Review G.K. WhizWheel ${branchName}`,
                    text: message,
                    url: resolvedReviewUrl,
                });
                return;
            } catch (err) {
                if (err?.name === 'AbortError') return;
            }
        }

        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
            try {
                await navigator.clipboard.writeText(message);
                setCopied(true);
                setTimeout(() => setCopied(false), 2200);
            } catch {
                // ignore clipboard errors
            }
        }
    };

    return (
        <button
            type="button"
            onClick={handleClick}
            className={`${fullWidth ? 'w-full' : ''} min-h-[36px] px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 font-extrabold text-xs inline-flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer whitespace-nowrap ${className}`}
        >
            {copied ? <CheckRoundedIcon sx={{ fontSize: 15 }} /> : <StarRoundedIcon sx={{ fontSize: 15 }} />}
            <span>{copied ? 'Review Link Copied!' : variant === 'customer' ? 'Leave Google Review' : 'Send Review Link'}</span>
        </button>
    );
}
