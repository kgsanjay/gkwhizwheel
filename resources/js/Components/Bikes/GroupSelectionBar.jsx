import React from 'react';
import { Link } from '@inertiajs/react';

export default function GroupSelectionBar({
    selectedEntries = [],
    totalSelectedBikes = 0,
    totalAmount = 0,
    checkoutUrl = '/services/bikes/checkout',
    onClear,
    isDark = false,
}) {
    if (totalSelectedBikes <= 0) {
        return null;
    }

    const summaryText = selectedEntries
        .map((entry) => `${entry.quantity}× ${entry.name}`)
        .join(', ');

    return (
        <div
            data-testid="group-selection-bar"
            className={`fixed inset-x-0 bottom-[calc(68px+env(safe-area-inset-bottom,0px))] md:bottom-0 pb-[env(safe-area-inset-bottom,0px)] z-40 border-t backdrop-blur-md shadow-[0_-8px_30px_rgba(15,23,42,0.14)] ${
                isDark
                    ? 'bg-slate-900/95 border-white/10 text-slate-50'
                    : 'bg-white/95 border-slate-200 text-slate-900'
            }`}
        >
            <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                                isDark
                                    ? 'bg-sky-400/20 text-sky-300'
                                    : 'bg-teal-50 text-teal-800 border border-teal-200/70'
                            }`}
                        >
                            {totalSelectedBikes} {totalSelectedBikes === 1 ? 'Bike' : 'Bikes'} Selected
                        </span>
                        <button
                            type="button"
                            onClick={onClear}
                            className={`text-[11px] font-bold underline cursor-pointer bg-transparent border-0 p-0 ${
                                isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-800'
                            }`}
                        >
                            Clear
                        </button>
                    </div>
                    <p
                        className={`text-xs font-semibold truncate mt-0.5 mb-0 ${
                            isDark ? 'text-slate-300' : 'text-slate-600'
                        }`}
                    >
                        {summaryText}
                    </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                        <div className="text-base sm:text-lg font-black leading-none">
                            ₹{Math.round(totalAmount).toLocaleString('en-IN')}
                        </div>
                        <div
                            className={`text-[10px] font-medium mt-0.5 ${
                                isDark ? 'text-slate-400' : 'text-slate-500'
                            }`}
                        >
                            Incl. taxes
                        </div>
                    </div>

                    <Link
                        href={checkoutUrl}
                        className={`h-10 sm:h-11 px-4 sm:px-5 rounded-xl font-bold text-xs sm:text-sm inline-flex items-center justify-center no-underline shadow-xs transition whitespace-nowrap ${
                            isDark
                                ? 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                                : 'bg-teal-800 hover:bg-teal-900 text-white'
                        }`}
                    >
                        Proceed to Checkout →
                    </Link>
                </div>
            </div>
        </div>
    );
}
