import { useState, useEffect, useMemo, useCallback, useRef } from 'react';

const parseInitialItemsFromUrl = () => {
    if (typeof window === 'undefined') return {};
    try {
        const params = new URLSearchParams(window.location.search);
        const result = {};
        for (const [key, value] of params.entries()) {
            const match = key.match(/^items\[(\d+)\]$/);
            if (match) {
                const modelId = Number(match[1]);
                const qty = Number(value);
                if (modelId > 0 && qty > 0) {
                    result[modelId] = qty;
                }
            }
        }
        return result;
    } catch {
        return {};
    }
};

export function useBikeGroupSelection({
    bikes = [],
    branchKey = '',
    startDate = '',
    endDate = '',
    days = 1,
    rateResolver = null,
}) {
    const [quantities, setQuantities] = useState(parseInitialItemsFromUrl);
    const contextSignature = `${branchKey}|${startDate}|${endDate}`;
    const prevSignatureRef = useRef(contextSignature);
    const rateResolverRef = useRef(rateResolver);
    rateResolverRef.current = rateResolver;

    // Clear selection automatically when branch or pickup/return dates change
    useEffect(() => {
        if (prevSignatureRef.current !== contextSignature) {
            prevSignatureRef.current = contextSignature;
            setQuantities({});
        }
    }, [contextSignature]);

    // Sync active selection to URL query params (items[model_id]=qty) without triggering Inertia reload
    useEffect(() => {
        if (typeof window === 'undefined') return;
        try {
            const url = new URL(window.location.href);
            for (const key of Array.from(url.searchParams.keys())) {
                if (/^items\[\d+\]$/.test(key)) {
                    url.searchParams.delete(key);
                }
            }
            Object.entries(quantities).forEach(([modelId, qty]) => {
                if (Number(qty) > 0) {
                    url.searchParams.set(`items[${modelId}]`, String(qty));
                }
            });
            window.history.replaceState(window.history.state, '', url.toString());
        } catch {
            // ignore URL sync errors in restricted contexts
        }
    }, [quantities]);

    const increment = useCallback((bike) => {
        const modelId = Number(bike?.id || 0);
        const maxAvail = Number(bike?.available_count ?? bike?.available_now ?? 0);
        if (!modelId || maxAvail <= 0) return;
        setQuantities((prev) => {
            const current = Number(prev[modelId] || 0);
            if (current >= maxAvail) return prev;
            return { ...prev, [modelId]: current + 1 };
        });
    }, []);

    const decrement = useCallback((bike) => {
        const modelId = Number(bike?.id || 0);
        if (!modelId) return;
        setQuantities((prev) => {
            const current = Number(prev[modelId] || 0);
            if (current <= 1) {
                const next = { ...prev };
                delete next[modelId];
                return next;
            }
            return { ...prev, [modelId]: current - 1 };
        });
    }, []);

    const clear = useCallback(() => {
        setQuantities({});
    }, []);

    const selectedEntries = useMemo(() => {
        const safeDays = Math.max(1, Number(days) || 1);
        return Object.entries(quantities)
            .map(([modelIdStr, qty]) => {
                const modelId = Number(modelIdStr);
                const quantity = Number(qty);
                if (!modelId || quantity <= 0) return null;
                const bike = bikes.find((b) => Number(b.id) === modelId);
                if (!bike) return null;
                const maxAvail = Number(bike.available_count ?? bike.available_now ?? 0);
                const cappedQty = maxAvail > 0 ? Math.min(quantity, maxAvail) : 0;
                if (cappedQty <= 0) return null;
                let resolvedRate = null;
                try {
                    if (typeof rateResolverRef.current === 'function') {
                        resolvedRate = rateResolverRef.current(bike);
                    }
                } catch {
                    resolvedRate = null;
                }
                const dailyRate = Math.round(
                    Number(
                        resolvedRate
                        ?? bike?.effective_daily_rate
                        ?? bike?.weekday_rate
                        ?? bike?.indicative_daily_rate
                        ?? bike?.daily_rate
                        ?? bike?.price_base
                        ?? 0
                    ) || 0
                );
                const unitTotal = Math.round(dailyRate * safeDays);
                return {
                    bike,
                    bike_model_id: modelId,
                    name: bike.name,
                    brand: bike.brand,
                    quantity: cappedQty,
                    dailyRate,
                    subtotal: unitTotal * cappedQty,
                };
            })
            .filter(Boolean);
    }, [quantities, bikes, days]);

    const totalSelectedBikes = useMemo(
        () => selectedEntries.reduce((sum, entry) => sum + entry.quantity, 0),
        [selectedEntries]
    );

    const totalEstimatedAmount = useMemo(
        () => selectedEntries.reduce((sum, entry) => sum + entry.subtotal, 0),
        [selectedEntries]
    );

    const buildGroupCheckoutUrl = useCallback(({
        pickupStoreId,
        returnStoreId,
        startDate: sDate,
        endDate: eDate,
        pickupTime = '09:00',
        returnTime = '09:00',
        pickupPointId = '',
    }) => {
        const params = new URLSearchParams({
            pickup_store_id: String(pickupStoreId || ''),
            return_store_id: String(returnStoreId || pickupStoreId || ''),
            start_date: String(sDate || ''),
            end_date: String(eDate || sDate || ''),
            pickup_time: String(pickupTime || '09:00'),
            return_time: String(returnTime || '09:00'),
        });
        if (pickupPointId) {
            params.set('pickup_point_id', String(pickupPointId));
        }
        selectedEntries.forEach((entry) => {
            params.set(`items[${entry.bike_model_id}]`, String(entry.quantity));
        });
        return `/services/bikes/checkout?${params.toString()}`;
    }, [selectedEntries]);

    return {
        quantities,
        selectedEntries,
        totalSelectedBikes,
        totalEstimatedAmount,
        increment,
        decrement,
        clear,
        buildGroupCheckoutUrl,
    };
}
