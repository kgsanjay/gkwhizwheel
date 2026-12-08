import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import PageHead from '@/Components/SEO/PageHead';
import AddToCalendarButton from '@/Components/Common/AddToCalendarButton';
import { useColorMode } from '@/theme/ColorModeContext';
import { usePullToRefresh, PullToRefreshPill } from '@/hooks/usePullToRefresh';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import DirectionsIcon from '@mui/icons-material/Directions';
import SearchIcon from '@mui/icons-material/Search';

export default function TrackBooking({ pass = null, lookupError = null }) {
    const { mode } = useColorMode();
    const isDark = mode === 'dark';
    const [searchMode, setSearchMode] = useState('reference');
    const [bookingReference, setBookingReference] = useState('');
    const [mobile, setMobile] = useState('');
    const [pickupDate, setPickupDate] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const { pullDistance, refreshing } = usePullToRefresh();

    const handleSubmit = (e) => {
        e.preventDefault();
        setSubmitting(true);
        router.post(
            '/track-booking',
            {
                mode: searchMode,
                booking_reference: bookingReference,
                mobile,
                pickup_date: pickupDate,
            },
            {
                preserveScroll: true,
                onFinish: () => setSubmitting(false),
            }
        );
    };

    return (
        <AppLayout>
            <PullToRefreshPill pullDistance={pullDistance} refreshing={refreshing} />
            <PageHead
                title="Find My Pass / Track Booking | G.K. WhizWheel"
                description="Instantly retrieve your G.K. WhizWheel QR Ground Pass, verified Google Maps pickup pin, and calendar reminder."
            />

            <div className={`min-h-screen py-10 px-4 sm:px-6 ${isDark ? 'bg-[#0B1120] text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
                <div className="max-w-2xl mx-auto space-y-6">
                    <div className={`rounded-3xl p-6 md:p-8 border ${isDark ? 'bg-[#131D2F] border-white/10' : 'bg-white border-slate-200 shadow-sm'}`}>
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/25 mb-3">
                            <QrCode2Icon sx={{ fontSize: 15 }} />
                            <span>Instant QR Ground Pass Lookup</span>
                        </div>
                        <h1 className="m-0 text-2xl sm:text-3xl font-extrabold tracking-tight">
                            Find My Pass &amp; Track Booking
                        </h1>
                        <p className={`m-0 mt-2 text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                            Enter your Booking Reference or your 10-digit Mobile Number &amp; Pickup Date to view your QR Ground Pass and verified hub map pin.
                        </p>

                        {/* Mode Toggle */}
                        <div className="mt-5 grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
                            <button
                                type="button"
                                onClick={() => setSearchMode('reference')}
                                className={`h-10 rounded-lg text-xs font-bold border-0 cursor-pointer transition ${
                                    searchMode === 'reference'
                                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                                        : 'bg-transparent text-slate-600 dark:text-slate-300'
                                }`}
                            >
                                Booking Reference
                            </button>
                            <button
                                type="button"
                                onClick={() => setSearchMode('mobile')}
                                className={`h-10 rounded-lg text-xs font-bold border-0 cursor-pointer transition ${
                                    searchMode === 'mobile'
                                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                                        : 'bg-transparent text-slate-600 dark:text-slate-300'
                                }`}
                            >
                                Mobile + Pickup Date
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
                            {searchMode === 'reference' ? (
                                <div>
                                    <label className="block text-xs font-bold mb-1.5" htmlFor="booking_reference">
                                        Booking Reference
                                    </label>
                                    <input
                                        id="booking_reference"
                                        type="text"
                                        required
                                        value={bookingReference}
                                        onChange={(e) => setBookingReference(e.target.value)}
                                        placeholder="e.g. WW-20261208-0001"
                                        className="w-full h-[46px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-medium uppercase outline-none focus:border-teal-600"
                                    />
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-bold mb-1.5" htmlFor="mobile">
                                            10-Digit Mobile Number
                                        </label>
                                        <input
                                            id="mobile"
                                            type="tel"
                                            required
                                            value={mobile}
                                            onChange={(e) => setMobile(e.target.value)}
                                            placeholder="9876543210"
                                            className="w-full h-[46px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-medium tabular-nums outline-none focus:border-teal-600"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold mb-1.5" htmlFor="pickup_date">
                                            Pickup Date
                                        </label>
                                        <input
                                            id="pickup_date"
                                            type="date"
                                            required
                                            value={pickupDate}
                                            onChange={(e) => setPickupDate(e.target.value)}
                                            className="w-full h-[46px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-medium tabular-nums outline-none focus:border-teal-600"
                                        />
                                    </div>
                                </div>
                            )}

                            {lookupError && (
                                <div className="rounded-xl px-4 py-3 text-xs font-semibold bg-amber-50 dark:bg-amber-500/15 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-500/30">
                                    {lookupError}
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-full h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold border-0 cursor-pointer inline-flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-60"
                            >
                                <SearchIcon sx={{ fontSize: 18 }} />
                                <span>{submitting ? 'Searching…' : 'Retrieve QR Ground Pass'}</span>
                            </button>
                        </form>
                    </div>

                    {pass && (
                        <div className={`rounded-3xl p-6 md:p-8 border ${isDark ? 'bg-[#131D2F] border-white/10' : 'bg-white border-slate-200 shadow-sm'}`}>
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-white/10">
                                <div>
                                    <p className="m-0 text-xs font-bold uppercase tracking-wider text-slate-400">
                                        QR Ground Pass
                                    </p>
                                    <h2 className="m-0 text-xl font-extrabold tabular-nums">
                                        {pass.booking_reference}
                                    </h2>
                                </div>
                                <span className="px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                                    {pass.status}
                                </span>
                            </div>

                            <div className="mt-5 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                                <div className="sm:col-span-5 flex justify-center">
                                    <div className="p-3 rounded-2xl bg-white border border-slate-200 shadow-xs">
                                        <img
                                            src={pass.qr_data_uri}
                                            alt={`QR Ground Pass for ${pass.booking_reference}`}
                                            className="w-40 h-40 object-contain"
                                        />
                                    </div>
                                </div>

                                <div className="sm:col-span-7 space-y-2.5 text-sm">
                                    <p className="m-0 font-extrabold text-base">{pass.vehicle_name}</p>
                                    <p className="m-0 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                                        <strong>Pickup:</strong> {pass.start_date} · {pass.pickup_time}
                                    </p>
                                    <p className="m-0 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                                        <strong>Return:</strong> {pass.end_date} · {pass.return_time}
                                    </p>
                                    <p className="m-0 text-xs text-slate-600 dark:text-slate-300">
                                        <strong>Pickup Location:</strong> {pass.pickup_location_label}
                                    </p>

                                    <div className="pt-2 flex flex-wrap gap-2">
                                        {pass.pickup_maps_url && (
                                            <a
                                                href={pass.pickup_maps_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold no-underline inline-flex items-center gap-1.5"
                                            >
                                                <DirectionsIcon sx={{ fontSize: 16 }} />
                                                <span>Pickup Pin ↗</span>
                                            </a>
                                        )}
                                        <AddToCalendarButton
                                            bookingReference={pass.booking_reference}
                                            vehicleOrServiceName={pass.vehicle_name}
                                            startDate={pass.start_date}
                                            pickupTime={pass.pickup_time}
                                            endDate={pass.end_date}
                                            returnTime={pass.return_time}
                                            hubLocation={pass.pickup_location_label}
                                            passUrl={pass.pass_url}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
