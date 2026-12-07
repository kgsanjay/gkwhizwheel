<?php

declare(strict_types=1);

namespace App\Services;

use InvalidArgumentException;

/**
 * Bike quote tax calculation under Indian GST SAC 9973 (CGST + SGST intra-state split).
 */
final class BikeGstQuote
{
    /**
     * @return array{
     *     status:string,
     *     taxable_amount:float,
     *     gst_rate_percent:float|null,
     *     gst_amount:float,
     *     cgst_amount:float,
     *     sgst_amount:float,
     *     sac_code:string,
     *     is_tax_inclusive:bool,
     *     total_after_gst:float,
     *     price_mode:string|null
     * }
     */
    public function calculate(float $subtotal, ?float $overrideRate = null, ?string $sacCode = null): array
    {
        $subtotal = round(max(0.0, $subtotal), 2);
        $sac = $sacCode ?: (string) config('bike_gst.sac', '997311');
        $configured = $overrideRate ?? config('bike_gst.rate_percent');

        if ($configured === null || $configured === '') {
            return [
                'status' => 'not_configured',
                'taxable_amount' => $subtotal,
                'gst_rate_percent' => null,
                'gst_amount' => 0.0,
                'cgst_amount' => 0.0,
                'sgst_amount' => 0.0,
                'sac_code' => $sac,
                'is_tax_inclusive' => config('bike_gst.price_mode', 'inclusive') === 'inclusive',
                'total_after_gst' => $subtotal,
                'price_mode' => null,
            ];
        }

        if (! is_numeric($configured) || (float) $configured < 0 || (float) $configured > 100) {
            throw new InvalidArgumentException('Invalid bike GST rate configuration.');
        }

        $rate = round((float) $configured, 2);
        $mode = config('bike_gst.price_mode', 'inclusive');
        if (! in_array($mode, ['exclusive', 'inclusive'], true)) {
            throw new InvalidArgumentException('Invalid bike GST price mode.');
        }

        if ($mode === 'inclusive') {
            $split = GstCalculator::splitInclusive($subtotal, $rate, $sac);
            $taxable = $split['taxable_amount'];
            $tax = $split['gst_amount'];
            $cgst = $split['cgst_amount'];
            $sgst = $split['sgst_amount'];
            $total = $split['total_amount'];
        } else {
            $taxable = $subtotal;
            $tax = round($subtotal * ($rate / 100), 2);
            $total = round($subtotal + $tax, 2);
            $cgst = round($tax / 2, 2);
            $sgst = round($tax - $cgst, 2);
        }

        return [
            'status' => 'configured',
            'taxable_amount' => $taxable,
            'gst_rate_percent' => $rate,
            'gst_amount' => $tax,
            'cgst_amount' => $cgst,
            'sgst_amount' => $sgst,
            'sac_code' => $sac,
            'is_tax_inclusive' => $mode === 'inclusive',
            'total_after_gst' => $total,
            'price_mode' => $mode,
        ];
    }
}
