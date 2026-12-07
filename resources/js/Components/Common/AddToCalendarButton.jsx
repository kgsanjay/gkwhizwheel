import React from 'react';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import { downloadBookingCalendarIcs } from '@/utils/calendarIcs';

export default function AddToCalendarButton({
    bookingReference = '',
    vehicleOrServiceName = '',
    startDate = '',
    pickupTime = '09:00',
    endDate = '',
    returnTime = '08:00',
    hubLocation = '',
    passUrl = '',
    fullWidth = false,
    className = '',
}) {
    const handleDownload = () => {
        downloadBookingCalendarIcs({
            bookingReference,
            vehicleOrServiceName,
            startDate,
            pickupTime,
            endDate,
            returnTime,
            hubLocation,
            passUrl,
        });
    };

    return (
        <button
            type="button"
            onClick={handleDownload}
            className={`${fullWidth ? 'w-full' : ''} min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.99] text-slate-800 dark:text-slate-100 font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer ${className}`}
        >
            <CalendarMonthOutlinedIcon sx={{ fontSize: 17 }} />
            <span>Add to Calendar</span>
        </button>
    );
}
