import React from 'react';
import { Link } from '@inertiajs/react';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';
import TwoWheelerIcon from '@mui/icons-material/TwoWheeler';
import MenuIcon from '@mui/icons-material/Menu';

export default function OpsBottomNav({
    url = '',
    pendingBookingsCount = 0,
    mobileMenuOpen = false,
    onOpenMenu,
}) {
    const isDash = url.startsWith('/admin/dashboard');
    const isBookings = url.startsWith('/admin/bookings');
    const isScan = url.startsWith('/staff/scan') || url.startsWith('/admin/check-in');
    const isFleet = url.startsWith('/admin/bikes');

    return (
        <nav
            aria-label="Mobile OPS navigation"
            className="fixed bottom-0 inset-x-0 z-40 md:hidden backdrop-blur-lg bg-white/95 dark:bg-slate-900/95 border-t border-slate-200/80 dark:border-slate-800 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] pb-[env(safe-area-inset-bottom)] select-none"
        >
            <div className="grid grid-cols-5 items-end h-16">
                <Link
                    href="/admin/dashboard"
                    prefetch
                    cacheFor="30s"
                    className={`h-16 flex flex-col items-center justify-center gap-1 active:scale-[0.97] transition-transform duration-100 ${
                        isDash
                            ? 'text-amber-600 dark:text-amber-400 font-bold'
                            : 'text-slate-500 dark:text-slate-400 font-semibold'
                    }`}
                >
                    <DashboardIcon sx={{ fontSize: 20 }} />
                    <span className="text-[11px] leading-none whitespace-nowrap">Dashboard</span>
                </Link>

                <Link
                    href="/admin/bookings"
                    prefetch
                    cacheFor="30s"
                    className={`relative h-16 flex flex-col items-center justify-center gap-1 active:scale-[0.97] transition-transform duration-100 ${
                        isBookings
                            ? 'text-amber-600 dark:text-amber-400 font-bold'
                            : 'text-slate-500 dark:text-slate-400 font-semibold'
                    }`}
                >
                    <span className="relative inline-flex">
                        <ReceiptLongIcon sx={{ fontSize: 20 }} />
                        {pendingBookingsCount > 0 && (
                            <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold leading-4 text-center tabular-nums">
                                {pendingBookingsCount > 99 ? '99+' : pendingBookingsCount}
                            </span>
                        )}
                    </span>
                    <span className="text-[11px] leading-none whitespace-nowrap">Bookings</span>
                </Link>

                <Link
                    href="/staff/scan"
                    prefetch
                    cacheFor="30s"
                    className="h-16 flex flex-col items-center justify-center gap-1 active:scale-[0.97] transition-transform duration-100"
                    aria-label="Scan QR"
                >
                    <span
                        className={`w-[52px] h-[52px] -mt-6 rounded-full flex items-center justify-center text-white shadow-lg shadow-blue-600/35 ring-4 ring-white dark:ring-slate-900 transition-transform ${
                            isScan ? 'bg-blue-700' : 'bg-blue-600 hover:bg-blue-700'
                        }`}
                    >
                        <QrCodeScannerIcon sx={{ fontSize: 24 }} />
                    </span>
                    <span className="text-[11px] leading-none font-bold text-blue-600 dark:text-blue-400 whitespace-nowrap">
                        Scan QR
                    </span>
                </Link>

                <Link
                    href="/admin/bikes"
                    prefetch
                    cacheFor="30s"
                    className={`h-16 flex flex-col items-center justify-center gap-1 active:scale-[0.97] transition-transform duration-100 ${
                        isFleet
                            ? 'text-amber-600 dark:text-amber-400 font-bold'
                            : 'text-slate-500 dark:text-slate-400 font-semibold'
                    }`}
                >
                    <TwoWheelerIcon sx={{ fontSize: 20 }} />
                    <span className="text-[11px] leading-none whitespace-nowrap">Fleet</span>
                </Link>

                <button
                    type="button"
                    onClick={onOpenMenu}
                    className={`h-16 flex flex-col items-center justify-center gap-1 active:scale-[0.97] transition-transform duration-100 cursor-pointer ${
                        mobileMenuOpen
                            ? 'text-amber-600 dark:text-amber-400 font-bold'
                            : 'text-slate-500 dark:text-slate-400 font-semibold'
                    }`}
                >
                    <MenuIcon sx={{ fontSize: 20 }} />
                    <span className="text-[11px] leading-none whitespace-nowrap">Menu</span>
                </button>
            </div>
        </nav>
    );
}
