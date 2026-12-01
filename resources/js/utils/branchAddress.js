/**
 * Normalize branch city name without trailing "Hub" so "{city} Hub" never duplicates.
 */
export function getBranchCityName(branch, fallback = 'Our') {
    const raw = (branch?.city || branch?.name || fallback || '').toString().trim();
    return raw.replace(/\s+Hub$/i, '').trim() || fallback;
}

/**
 * Format branch address without repeating city, state, or pincode if already present.
 */
export function formatBranchAddress(branch, fallbackCity = '') {
    const base = (branch?.address_line || branch?.address || '').toString().trim();
    const parts = base ? [base] : [];
    const lowerBase = base.toLowerCase();

    const city = (branch?.city || fallbackCity || '').toString().trim();
    if (city && !lowerBase.includes(city.toLowerCase())) {
        parts.push(city);
    }

    const state = (branch?.state || '').toString().trim();
    if (state && !lowerBase.includes(state.toLowerCase())) {
        parts.push(state);
    }

    const pincode = (branch?.pincode || '').toString().trim();
    if (pincode && !base.includes(pincode)) {
        parts.push(pincode);
    }

    return parts.filter(Boolean).join(', ');
}
