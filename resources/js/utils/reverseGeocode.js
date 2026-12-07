const LOCAL_LANDMARKS = [
    { name: 'Sharavathi Circle, Honnavar', lat: 14.2799, lng: 74.4439 },
    { name: 'Honnavar KSRTC Bus Stand, Honnavar', lat: 14.2788, lng: 74.4446 },
    { name: 'Honnavar Railway Station, Honnavar', lat: 14.2896, lng: 74.4628 },
    { name: 'Kasarkod Eco Beach, Honnavar', lat: 14.2367, lng: 74.4368 },
    { name: 'Apsarakonda, Honnavar', lat: 14.2228, lng: 74.4438 },
    { name: 'Bhatkal / Honnavar Highway', lat: 14.265, lng: 74.4465 },
    { name: 'Murudeshwar Temple Gate', lat: 14.0941, lng: 74.4845 },
    { name: 'Murudeshwar Beach', lat: 14.0956, lng: 74.4841 },
    { name: 'Murudeshwar Railway Station', lat: 14.0991, lng: 74.5042 },
];

const toRad = (deg) => (deg * Math.PI) / 180;

function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestLandmark(lat, lng, maxKm = 1.2) {
    let closest = null;
    let minKm = Infinity;
    for (const lm of LOCAL_LANDMARKS) {
        const dist = haversineKm(lat, lng, lm.lat, lm.lng);
        if (dist <= maxKm && dist < minKm) {
            minKm = dist;
            closest = lm.name;
        }
    }
    return closest ? `Near ${closest}` : null;
}

export function formatNominatimLabel(data) {
    const addr = data?.address || {};
    const primary =
        addr.amenity ||
        addr.tourism ||
        addr.attraction ||
        addr.leisure ||
        addr.shop ||
        addr.building ||
        addr.road ||
        addr.neighbourhood ||
        '';
    const locality =
        addr.suburb ||
        addr.village ||
        addr.town ||
        addr.city_district ||
        addr.city ||
        addr.county ||
        '';

    if (primary && locality && primary.toLowerCase() !== locality.toLowerCase()) {
        return `Near ${primary}, ${locality}`;
    }
    if (primary) {
        return `Near ${primary}`;
    }
    if (locality) {
        return locality;
    }
    const display = String(data?.display_name || '')
        .split(',')
        .slice(0, 2)
        .map((s) => s.trim())
        .filter(Boolean)
        .join(', ');
    return display || null;
}

/**
 * Resolve human-readable nearby landmark/locality for GPS coordinates.
 * Never returns raw decimal coordinates.
 */
export async function resolvePlaceName(lat, lng) {
    const local = findNearestLandmark(lat, lng, 1.2);
    if (local) {
        return local;
    }

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 4500) : null;

    try {
        const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=17&addressdetails=1`,
            {
                headers: { Accept: 'application/json' },
                signal: controller?.signal,
            }
        );
        if (!res.ok) {
            return 'Current GPS Location (Pin Attached)';
        }
        const data = await res.json();
        return formatNominatimLabel(data) || 'Current GPS Location (Pin Attached)';
    } catch {
        return 'Current GPS Location (Pin Attached)';
    } finally {
        if (timer) clearTimeout(timer);
    }
}
