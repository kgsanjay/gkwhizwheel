const CONVERSION_STORAGE_PREFIX = 'ww_conv_';

/**
 * Fire a deduplicated GA4 purchase + Google Ads conversion event once per booking reference.
 */
export function trackPurchaseConversion({ reference, value }) {
    if (typeof window === 'undefined' || !reference) return;
    const key = `${CONVERSION_STORAGE_PREFIX}${reference}`;

    try {
        if (window.sessionStorage?.getItem(key)) return;
        window.sessionStorage?.setItem(key, '1');
    } catch {
        // Ignore storage errors in private browsing modes
    }

    if (typeof window.gtag !== 'function') return;

    const numericValue = Number(value || 0);
    window.gtag('event', 'purchase', {
        transaction_id: String(reference),
        value: numericValue,
        currency: 'INR',
    });

    const adsId = import.meta.env.VITE_GOOGLE_ADS_ID;
    const adsLabel = import.meta.env.VITE_GOOGLE_ADS_CONVERSION_LABEL;
    if (adsId && adsLabel) {
        window.gtag('event', 'conversion', {
            send_to: `${adsId}/${adsLabel}`,
            transaction_id: String(reference),
            value: numericValue,
            currency: 'INR',
        });
    }
}

/**
 * Fire GA4 contact + whatsapp_click events when a customer initiates WhatsApp chat.
 */
export function trackWhatsAppClick({ hub = 'honnavar' } = {}) {
    if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
    window.gtag('event', 'contact', { method: 'whatsapp', hub });
    window.gtag('event', 'whatsapp_click', { hub });
}
