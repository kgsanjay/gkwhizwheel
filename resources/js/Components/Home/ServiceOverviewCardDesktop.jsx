import React from 'react';
import { Link } from '@inertiajs/react';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import HouseIcon from '@mui/icons-material/House';
import SailingIcon from '@mui/icons-material/Sailing';
import ScubaDivingIcon from '@mui/icons-material/ScubaDiving';
import HikingIcon from '@mui/icons-material/Hiking';
import CardTravelIcon from '@mui/icons-material/CardTravel';
import { getServicePlaceholder } from '../../utils/placeholder';

const SERVICE_ICONS = {
    bikes: <TwoWheelerIcon sx={{ fontSize: 18 }} />,
    cabs: <DirectionsCarIcon sx={{ fontSize: 18 }} />,
    homestays: <HouseIcon sx={{ fontSize: 18 }} />,
    rooms: <HouseIcon sx={{ fontSize: 18 }} />,
    boating: <SailingIcon sx={{ fontSize: 18 }} />,
    scuba: <ScubaDivingIcon sx={{ fontSize: 18 }} />,
    guide: <HikingIcon sx={{ fontSize: 18 }} />,
    tours: <CardTravelIcon sx={{ fontSize: 18 }} />,
};

const SERVICE_HOOKS = {
    bikes: '₹0 Deposit · 2 Helmets',
    cabs: 'Local & Outstation',
    homestays: 'Riverfront Stays',
    rooms: 'Temple Proximity',
    boating: '45-Min Estuary Cruise',
    scuba: 'Netrani Island',
    guide: 'Custom Sightseeing',
    tours: 'All-Inclusive Trips',
};

function formatTariff(service) {
    if (!service?.min_price) {
        return 'Instant Desk Quote';
    }
    const unit = String(service.price_unit || 'booking').replace(/^per\s+/i, '');
    return `From ₹${Number(service.min_price).toLocaleString('en-IN')} / ${unit}`;
}

export default function ServiceOverviewCardDesktop({ service, branchSlug, isDark = false }) {
    const href = branchSlug ? `/${branchSlug}/services/${service.slug}` : (service.url || `/services/${service.slug}`);
    const hookLabel = SERVICE_HOOKS[service.slug] || 'Verified Local Service';

    return (
        <Link
            href={href}
            className={`group flex flex-col h-full rounded-2xl border overflow-hidden no-underline transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg ${
                isDark
                    ? 'bg-[#131D2F] border-white/10 hover:border-teal-400/40'
                    : 'bg-white border-slate-200/80 shadow-xs hover:border-teal-700/30'
            }`}
        >
            {/* Image Header */}
            <div className="aspect-[16/10] overflow-hidden relative bg-slate-900">
                <img
                    src={service.image_url || getServicePlaceholder(service.slug)}
                    alt={service.label}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = getServicePlaceholder(service.slug);
                    }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-transparent" />
                <span className="absolute top-3 left-3 inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold tracking-tight text-white bg-slate-950/65 backdrop-blur-md border border-white/15">
                    {hookLabel}
                </span>
            </div>

            {/* Content Body */}
            <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center gap-2.5 mb-2">
                    <span
                        className={`inline-flex items-center justify-center w-8 h-8 rounded-xl shrink-0 ${
                            isDark ? 'bg-teal-500/15 text-teal-300' : 'bg-teal-50 text-teal-700'
                        }`}
                    >
                        {SERVICE_ICONS[service.slug] || <CardTravelIcon sx={{ fontSize: 18 }} />}
                    </span>
                    <h3
                        className={`m-0 text-lg font-extrabold tracking-tight transition-colors ${
                            isDark
                                ? 'text-slate-50 group-hover:text-teal-300'
                                : 'text-slate-900 group-hover:text-teal-800'
                        }`}
                    >
                        {service.label}
                    </h3>
                </div>

                <p
                    className={`m-0 text-sm leading-relaxed line-clamp-2 pretty-text ${
                        isDark ? 'text-slate-400' : 'text-slate-600'
                    }`}
                >
                    {service.description}
                </p>

                {/* Uncluttered Footer */}
                <div
                    className={`mt-auto pt-4 border-t flex items-center justify-between gap-3 ${
                        isDark ? 'border-white/10' : 'border-slate-100'
                    }`}
                >
                    <div className="min-w-0">
                        <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                            <span className={`text-[11px] font-semibold ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                                Available Now
                            </span>
                        </div>
                        <p className={`m-0 text-xs font-bold truncate ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                            {formatTariff(service)}
                        </p>
                    </div>

                    <span
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition shrink-0 whitespace-nowrap ${
                            isDark
                                ? 'bg-sky-400 text-slate-950 group-hover:bg-teal-300'
                                : 'bg-slate-900 text-white group-hover:bg-teal-800'
                        }`}
                    >
                        Explore &amp; Book →
                    </span>
                </div>
            </div>
        </Link>
    );
}
