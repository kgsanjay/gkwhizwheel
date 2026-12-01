import React from 'react';
import { Link } from '@inertiajs/react';
import { getServicePlaceholder } from '../../utils/placeholder';

function formatTariff(service) {
    if (!service?.min_price) {
        return 'Instant Desk Quote';
    }
    const unit = String(service.price_unit || 'booking').replace(/^per\s+/i, '');
    return `From ₹${Number(service.min_price).toLocaleString('en-IN')} / ${unit}`;
}

export default function ServiceOverviewCardMobile({ service, branchSlug, isDark = false }) {
    const href = branchSlug ? `/${branchSlug}/services/${service.slug}` : (service.url || `/services/${service.slug}`);

    return (
        <Link
            href={href}
            className={`p-3 rounded-2xl border shadow-xs flex items-center gap-3.5 no-underline transition-colors ${
                isDark
                    ? 'bg-[#131D2F] border-white/10 active:bg-slate-800/80'
                    : 'bg-white border-slate-200/80 active:bg-slate-50'
            }`}
        >
            <img
                src={service.image_url || getServicePlaceholder(service.slug)}
                alt={service.label}
                loading="lazy"
                className="w-24 h-24 rounded-xl object-cover shrink-0"
                onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = getServicePlaceholder(service.slug);
                }}
            />
            <div className="flex-1 min-w-0 flex flex-col justify-between gap-1.5">
                <div>
                    <h3 className={`m-0 text-sm font-extrabold truncate ${isDark ? 'text-slate-50' : 'text-slate-900'}`}>
                        {service.label}
                    </h3>
                    <p className={`m-0 mt-0.5 text-xs line-clamp-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                        {service.description}
                    </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                    <span className={`text-xs font-bold truncate ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                        {formatTariff(service)}
                    </span>
                    <span
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold shrink-0 whitespace-nowrap ${
                            isDark ? 'bg-sky-400 text-slate-950' : 'bg-slate-900 text-white'
                        }`}
                    >
                        Explore →
                    </span>
                </div>
            </div>
        </Link>
    );
}
