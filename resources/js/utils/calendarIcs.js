function escapeIcsText(value = '') {
    return String(value)
        .replace(/\\/g, '\\\\')
        .replace(/\r?\n/g, '\\n')
        .replace(/,/g, '\\,')
        .replace(/;/g, '\\;');
}

function formatIstLocalDateTime(dateStr, timeStr = '09:00') {
    const cleanDate = String(dateStr || '').slice(0, 10).replace(/-/g, '');
    const match = String(timeStr || '09:00').match(/(\d{1,2}):(\d{2})/);
    const hh = match ? match[1].padStart(2, '0') : '09';
    const mm = match ? match[2].padStart(2, '0') : '00';
    if (!/^\d{8}$/.test(cleanDate)) {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        return `${y}${m}${d}T${hh}${mm}00`;
    }
    return `${cleanDate}T${hh}${mm}00`;
}

function formatUtcStamp(date = new Date()) {
    return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function resolveHubAddress(hubLocation = '') {
    const lower = String(hubLocation).toLowerCase();
    if (lower.includes('murudeshwar')) {
        return 'Near KSRTC Bus Stop, Murudeshwar';
    }
    if (lower.includes('honnavar')) {
        return 'Sharavathi Circle, Honnavar';
    }
    return hubLocation || 'Sharavathi Circle, Honnavar';
}

export function buildBookingIcsContent({
    bookingReference = '',
    vehicleOrServiceName = 'Rental Vehicle',
    startDate = '',
    pickupTime = '09:00',
    endDate = '',
    returnTime = '08:00',
    hubLocation = '',
    passUrl = '',
} = {}) {
    const dtStart = formatIstLocalDateTime(startDate, pickupTime);
    const dtEnd = formatIstLocalDateTime(endDate || startDate, returnTime);
    const dtStamp = formatUtcStamp();
    const uid = `${bookingReference || Date.now()}@whizwheels.in`;
    const location = resolveHubAddress(hubLocation);
    const resolvedPassUrl = passUrl || (typeof window !== 'undefined' ? window.location.href : 'https://whizwheels.in/account');

    const summary = `WhizWheel Pickup: ${vehicleOrServiceName} (${bookingReference})`;
    const description = [
        `Booking Ref: #${bookingReference}`,
        `Helpline: +91 86609 89586 / +91 78920 94155`,
        `Reminder: Please carry your original physical Driving Licence + Aadhaar Card for hub verification.`,
        `QR Ground Pass: ${resolvedPassUrl}`,
    ].join('\n');

    const lines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//G.K. WhizWheel//Booking Calendar//EN',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'BEGIN:VTIMEZONE',
        'TZID:Asia/Kolkata',
        'BEGIN:STANDARD',
        'DTSTART:19700101T000000',
        'TZOFFSETFROM:+0530',
        'TZOFFSETTO:+0530',
        'TZNAME:IST',
        'END:STANDARD',
        'END:VTIMEZONE',
        'BEGIN:VEVENT',
        `UID:${escapeIcsText(uid)}`,
        `DTSTAMP:${dtStamp}`,
        `DTSTART;TZID=Asia/Kolkata:${dtStart}`,
        `DTEND;TZID=Asia/Kolkata:${dtEnd}`,
        `SUMMARY:${escapeIcsText(summary)}`,
        `LOCATION:${escapeIcsText(location)}`,
        `DESCRIPTION:${escapeIcsText(description)}`,
        `URL:${resolvedPassUrl}`,
        'STATUS:CONFIRMED',
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        'DESCRIPTION:WhizWheel Pickup in 1 hour',
        'TRIGGER:-PT1H',
        'END:VALARM',
        'END:VEVENT',
        'END:VCALENDAR',
    ];

    return lines.join('\r\n');
}

export function downloadBookingCalendarIcs(options) {
    const content = buildBookingIcsContent(options);
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeRef = String(options?.bookingReference || 'booking').replace(/[^a-zA-Z0-9_-]/g, '');
    link.href = url;
    link.download = `whizwheel-${safeRef}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return content;
}
