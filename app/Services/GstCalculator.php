<?php

declare(strict_types=1);

namespace App\Services;

/**
 * Exact SAC 997311 inclusive GST reverse-calculator (intra-state Karnataka CGST + SGST split).
 */
final class GstCalculator
{
    /**
     * Extract taxable base, total GST, CGST, and SGST from an inclusive total amount.
     *
     * @return array{
     *     sac_code: string,
     *     gst_rate: float,
     *     taxable_amount: float,
     *     gst_amount: float,
     *     cgst_amount: float,
     *     sgst_amount: float,
     *     total_amount: float
     * }
     */
    public static function splitInclusive(float $total, float $gstRate = 18.0, string $sacCode = '997311'): array
    {
        $total = round(max(0.0, $total), 2);
        $rate = round(max(0.0, min(100.0, $gstRate)), 2);
        $sac = trim($sacCode) !== '' ? trim($sacCode) : '997311';

        $taxable = $rate > 0
            ? round($total / (1 + ($rate / 100)), 2)
            : $total;
        $gst = round($total - $taxable, 2);
        $cgst = round($gst / 2, 2);
        $sgst = round($gst - $cgst, 2);

        return [
            'sac_code' => $sac,
            'gst_rate' => $rate,
            'taxable_amount' => $taxable,
            'gst_amount' => $gst,
            'cgst_amount' => $cgst,
            'sgst_amount' => $sgst,
            'total_amount' => $total,
        ];
    }
}
