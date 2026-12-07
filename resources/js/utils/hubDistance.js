export const HUB_COORDINATES = {
    honnavar: {
        name: 'Honnavar Hub',
        address: 'Sharavathi Circle',
        latitude: 14.2798,
        longitude: 74.4439,
    },
    murudeshwar: {
        name: 'Murudeshwar Hub',
        address: 'Near KSRTC Bus Stop',
        latitude: 14.0940,
        longitude: 74.4845,
    },
};

/**
 * Compute great-circle Haversine distance in kilometers.
 */
export function haversineKm(lat1, lon1, lat2, lon2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

export function resolveHubCoords(branch) {
    const key = `${branch?.slug || ''} ${branch?.name || ''} ${branch?.city || ''}`.toLowerCase();
    if (key.includes('murudeshwar')) {
        return HUB_COORDINATES.murudeshwar;
    }
    if (key.includes('honnavar')) {
        return HUB_COORDINATES.honnavar;
    }

    const lat = Number(branch?.latitude);
    const lng = Number(branch?.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
        return { name: branch?.name || 'WhizWheel Hub', latitude: lat, longitude: lng };
    }

    return HUB_COORDINATES.honnavar;
}

/**
 * Find the closest branch in `branches` to the given GPS coordinates.
 */
export function findNearestHub(latitude, longitude, branches = []) {
    const list = Array.isArray(branches) && branches.length > 0
        ? branches
        : [
            { id: 'honnavar', slug: 'honnavar', name: HUB_COORDINATES.honnavar.name, city: 'Honnavar' },
            { id: 'murudeshwar', slug: 'murudeshwar', name: HUB_COORDINATES.murudeshwar.name, city: 'Murudeshwar' },
        ];

    let bestBranch = list[0];
    let minKm = Infinity;

    for (const branch of list) {
        const coords = resolveHubCoords(branch);
        const km = haversineKm(latitude, longitude, coords.latitude, coords.longitude);
        if (km < minKm) {
            minKm = km;
            bestBranch = branch;
        }
    }

    const displayName = bestBranch?.name || (bestBranch?.city ? `${bestBranch.city} Hub` : 'Hub');
    const roundedKm = Math.max(0.1, Math.round(minKm * 10) / 10);

    return {
        branch: bestBranch,
        distanceKm: roundedKm,
        label: `${displayName} selected (~${roundedKm.toFixed(1)} km away)`,
    };
}
