import React from 'react';
import { Link, usePage } from '@inertiajs/react';
import ExploreOutlinedIcon from '@mui/icons-material/ExploreOutlined';
import TwoWheelerOutlinedIcon from '@mui/icons-material/TwoWheelerOutlined';
import VillaOutlinedIcon from '@mui/icons-material/VillaOutlined';
import ConfirmationNumberOutlinedIcon from '@mui/icons-material/ConfirmationNumberOutlined';

export default function CustomerBottomNav() {
    const { url, props } = usePage();
    const branchSlug = props?.activeBranch?.slug || 'honnavar';

    const items = [
        {
            label: 'Explore',
            href: '/',
            icon: ExploreOutlinedIcon,
            active: url === '/' || url === `/${branchSlug}`,
        },
        {
            label: 'Bikes',
            href: `/${branchSlug}/services/bikes`,
            icon: TwoWheelerOutlinedIcon,
            active: url.includes('/services/bikes') || url.startsWith('/bikes'),
        },
        {
            label: 'Stays & Trips',
            href: `/${branchSlug}/services/homestays`,
            icon: VillaOutlinedIcon,
            active:
                url.includes('/services/homestays') ||
                url.includes('/services/boating') ||
                url.includes('/services/scuba') ||
                url.includes('/services/cabs') ||
                url.includes('/services/tours'),
        },
        {
            label: 'My Pass',
            href: '/track-booking',
            icon: ConfirmationNumberOutlinedIcon,
            active: url.startsWith('/track-booking') || url.startsWith('/account/bookings'),
        },
    ];

    return (
        <nav
            aria-label="Mobile customer navigation"
            className="fixed bottom-0 inset-x-0 z-40 md:hidden backdrop-blur-lg bg-white/95 dark:bg-slate-900/95 border-t border-slate-200/80 dark:border-slate-800 pb-[env(safe-area-inset-bottom)] select-none shadow-[0_-4px_20px_rgba(15,23,42,0.06)]"
        >
            <div className="grid grid-cols-4 h-16">
                {items.map((item) => {
                    const Icon = item.icon;
                    return (
                        <Link
                            key={item.label}
                            href={item.href}
                            prefetch
                            cacheFor="30s"
                            className={`flex flex-col items-center justify-center gap-1 active:scale-[0.97] transition-transform duration-100 ${
                                item.active
                                    ? 'text-teal-700 dark:text-teal-400 font-bold'
                                    : 'text-slate-500 dark:text-slate-400 font-medium'
                            }`}
                        >
                            <span
                                className={`px-3 py-0.5 rounded-full transition-colors ${
                                    item.active ? 'bg-teal-50 dark:bg-teal-950/60' : ''
                                }`}
                            >
                                <Icon sx={{ fontSize: 21 }} />
                            </span>
                            <span className="text-[11px] leading-none whitespace-nowrap">{item.label}</span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}
