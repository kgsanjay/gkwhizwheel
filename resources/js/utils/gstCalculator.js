/**
 * SAC 997311 inclusive GST reverse-calculation helper.
 */
export function calculateInclusiveGst(total, gstRate = 18, sacCode = '997311') {
    const gross = Math.round(Math.max(0, Number(total) || 0) * 100) / 100;
    const rate = Math.round(Math.max(0, Math.min(100, Number(gstRate) || 0)) * 100) / 100;
    const taxableAmount = rate > 0
        ? Math.round((gross / (1 + rate / 100)) * 100) / 100
        : gross;
    const gstAmount = Math.round((gross - taxableAmount) * 100) / 100;
    const cgstAmount = Math.round((gstAmount / 2) * 100) / 100;
    const sgstAmount = Math.round((gstAmount - cgstAmount) * 100) / 100;

    return {
        sacCode: sacCode || '997311',
        gstRate: rate,
        taxableAmount,
        gstAmount,
        cgstAmount,
        sgstAmount,
        totalAmount: gross,
    };
}

export const BIKE_GST_SLABS = [
    {
        value: '18.00',
        rate: 18,
        sacCode: '997311',
        label: 'Petrol / CNG Motorcycles & Scooters (up to 350cc) — SAC 997311 — 18% GST',
    },
    {
        value: '40.00',
        rate: 40,
        sacCode: '997311',
        label: 'Petrol Motorcycles (above 350cc) — SAC 997311 — 40% GST',
    },
    {
        value: '5.00',
        rate: 5,
        sacCode: '997311',
        label: 'Electric Bikes & Scooters (EVs) — SAC 997311 — 5% GST',
    },
];
