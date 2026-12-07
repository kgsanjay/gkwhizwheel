import React, { useEffect, useState } from 'react';
import { Link } from '@inertiajs/react';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';

const STORAGE_KEY = 'ww_selected_combo_offers';

const TYPE_LABELS = {
    boating: 'Backwater Boating',
    scuba: 'Netrani Scuba',
    homestay: 'Coastal Stay',
};

export default function ComboUpsellEngine({ offers = [], bikeTotalAmount = 0, branchName = 'Honnavar' }) {
    const [selectedIds, setSelectedIds] = useState([]);

    useEffect(() => {
        try {
            const raw = sessionStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    setSelectedIds(parsed.map((o) => o.id));
                }
            }
        } catch {
            // ignore storage errors
        }
    }, []);

    if (!Array.isArray(offers) || offers.length === 0) {
        return null;
    }

    const toggleOffer = (offer) => {
        setSelectedIds((prev) => {
            const exists = prev.includes(offer.id);
            const nextIds = exists ? prev.filter((id) => id !== offer.id) : [...prev, offer.id];
            try {
                const selectedObjects = offers.filter((o) => nextIds.includes(o.id));
                sessionStorage.setItem(STORAGE_KEY, JSON.stringify(selectedObjects));
            } catch {
                // ignore storage errors
            }
            return nextIds;
        });
    };

    const selectedOffers = offers.filter((o) => selectedIds.includes(o.id));
    const comboSubtotal = selectedOffers.reduce((sum, o) => sum + Number(o.combo_price || 0), 0);
    const totalSavings = selectedOffers.reduce((sum, o) => sum + Number(o.savings || 0), 0);
    const combinedEstimate = Math.round(Number(bikeTotalAmount || 0) + comboSubtotal);

    return (
        <div className="mt-4 rounded-2xl border border-amber-500/35 bg-amber-50/70 dark:bg-amber-950/20 p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                        <LocalOfferOutlinedIcon sx={{ fontSize: 16 }} />
                    </span>
                    <div className="min-w-0">
                        <p className="m-0 text-xs font-extrabold text-slate-900 dark:text-white truncate">
                            Add Boating / Scuba / Stay &amp; Save 10%
                        </p>
                        <p className="m-0 text-[11px] text-slate-600 dark:text-slate-300 truncate">
                            Exclusive {branchName} rider bundle rates
                        </p>
                    </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold uppercase tracking-wider shrink-0">
                    Save 10%
                </span>
            </div>

            <div className="space-y-2.5">
                {offers.map((offer) => {
                    const isSelected = selectedIds.includes(offer.id);
                    return (
                        <div
                            key={offer.id}
                            className={`rounded-xl border p-2.5 flex items-center justify-between gap-2.5 transition ${
                                isSelected
                                    ? 'border-emerald-500 bg-white dark:bg-slate-900 shadow-sm'
                                    : 'border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/70'
                            }`}
                        >
                            <div className="flex items-center gap-2.5 min-w-0">
                                {offer.image_url ? (
                                    <img
                                        src={offer.image_url}
                                        alt={offer.name}
                                        className="w-12 h-12 rounded-lg object-cover shrink-0 bg-slate-100 dark:bg-slate-800"
                                    />
                                ) : (
                                    <div className="w-12 h-12 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0" />
                                )}
                                <div className="min-w-0">
                                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400 block">
                                        {TYPE_LABELS[offer.service_type] || offer.service_type}
                                    </span>
                                    <p className="m-0 text-xs font-extrabold text-slate-900 dark:text-white truncate">
                                        {offer.name}
                                    </p>
                                    <div className="flex items-center gap-1.5 mt-0.5">
                                        <span className="text-xs font-black text-emerald-700 dark:text-emerald-400">
                                            ₹{Number(offer.combo_price || 0).toLocaleString('en-IN')}
                                        </span>
                                        <span className="text-[11px] line-through text-slate-400">
                                            ₹{Number(offer.price_base || 0).toLocaleString('en-IN')}
                                        </span>
                                        <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                                            (Save ₹{Number(offer.savings || 0).toLocaleString('en-IN')})
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => toggleOffer(offer)}
                                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1 shrink-0 transition cursor-pointer ${
                                    isSelected
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 hover:opacity-90'
                                }`}
                            >
                                {isSelected ? (
                                    <>
                                        <CheckCircleRoundedIcon sx={{ fontSize: 15 }} />
                                        <span>Added</span>
                                    </>
                                ) : (
                                    <>
                                        <AddRoundedIcon sx={{ fontSize: 15 }} />
                                        <span>Add</span>
                                    </>
                                )}
                            </button>
                        </div>
                    );
                })}
            </div>

            {selectedOffers.length > 0 && (
                <div className="mt-3 pt-3 border-t border-amber-500/25 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-700 dark:text-slate-300">
                            Combined Trip Estimate ({selectedOffers.length} combo{selectedOffers.length > 1 ? 's' : ''})
                        </span>
                        <span className="font-black text-slate-900 dark:text-white">
                            ₹{combinedEstimate.toLocaleString('en-IN')}
                        </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                        <span>Instant 10% Combo Savings</span>
                        <span>-₹{totalSavings.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                        {selectedOffers.map((offer) => (
                            <Link
                                key={offer.id}
                                href={offer.book_url}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold no-underline"
                            >
                                <span>Reserve {TYPE_LABELS[offer.service_type] || offer.name}</span>
                                <OpenInNewRoundedIcon sx={{ fontSize: 12 }} />
                            </Link>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
