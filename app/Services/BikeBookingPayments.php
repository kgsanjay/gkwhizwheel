<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Booking;

final class BikeBookingPayments
{
    /**
     * New web rental bookings have no refundable deposit. Leave historical
     * booking totals unchanged; gateways must charge only the chosen amount.
     */
    public static function waiveDeposit(array $quote): array
    {
        $deposit = (float) ($quote['deposit_amount'] ?? 0);
        $rentalGross = round(max(0, (float) $quote['total_amount'] - $deposit), 2);
        $quote['deposit_amount'] = 0.0;
        $quote['price_breakdown_json']['deposit_amount'] = 0.0;
        $quote['price_breakdown_json']['deposit_waived'] = true;

        $existingGst = $quote['price_breakdown_json']['bike_gst'] ?? null;
        $overrideRate = isset($quote['gst_rate'])
            ? (float) $quote['gst_rate']
            : (isset($existingGst['gst_rate_percent']) ? (float) $existingGst['gst_rate_percent'] : null);
        $sacCode = $quote['sac_code'] ?? ($existingGst['sac_code'] ?? null);

        // If bike_gst was already calculated in exclusive mode, avoid double-taxing on repeated calls.
        if (is_array($existingGst) && ($existingGst['price_mode'] ?? null) === 'exclusive' && ($existingGst['total_after_gst'] ?? null) === $rentalGross) {
            $quote['total_amount'] = $rentalGross;
            $quote['price_breakdown_json']['total_amount'] = $rentalGross;

            return $quote;
        }

        // Recompute tax breakdown on the final post-discount, post-location-fee gross payable.
        $baseGross = is_array($existingGst) && ($existingGst['price_mode'] ?? null) === 'exclusive'
            ? round((float) ($existingGst['taxable_amount'] ?? 0) + max(0.0, $rentalGross - (float) ($existingGst['total_after_gst'] ?? 0)), 2)
            : $rentalGross;

        $gst = app(BikeGstQuote::class)->calculate($baseGross, $overrideRate, $sacCode);
        $quote['price_breakdown_json']['bike_gst'] = $gst;
        $quote['price_breakdown_json']['gst_rate'] = $gst['gst_rate_percent'] ?? $overrideRate ?? 18.0;
        $quote['price_breakdown_json']['sac_code'] = $gst['sac_code'];
        $quote['price_breakdown_json']['taxable_amount'] = $gst['taxable_amount'];
        $quote['price_breakdown_json']['cgst_amount'] = $gst['cgst_amount'];
        $quote['price_breakdown_json']['sgst_amount'] = $gst['sgst_amount'];
        $quote['price_breakdown_json']['tax_amount'] = $gst['gst_amount'];
        $quote['price_breakdown_json']['is_tax_inclusive'] = $gst['is_tax_inclusive'];

        $quote['gst_rate'] = $gst['gst_rate_percent'] ?? $overrideRate ?? 18.0;
        $quote['sac_code'] = $gst['sac_code'];
        $quote['taxable_amount'] = $gst['taxable_amount'];
        $quote['cgst_amount'] = $gst['cgst_amount'];
        $quote['sgst_amount'] = $gst['sgst_amount'];
        $quote['tax_amount'] = $gst['gst_amount'];
        $quote['is_tax_inclusive'] = $gst['is_tax_inclusive'];
        $quote['total_amount'] = $gst['total_after_gst'];
        $quote['price_breakdown_json']['total_amount'] = $quote['total_amount'];

        return $quote;
    }

    public static function amountFor(Booking $booking, string $option): float
    {
        $total = round((float) $booking->total_amount, 2);
        if ($option === 'advance') {
            if ((float) $booking->deposit_amount > 0) {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'payment_option' => 'Advance-only checkout is available for deposit-free bookings.',
                ]);
            }
            if ($total <= 0) {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'payment_option' => 'Advance checkout is not available for a zero-value booking.',
                ]);
            }

            $unitCount = max(1, (int) ($booking->items()->count() ?: 1));
            $advancePerBike = (float) config('booking.web_advance_amount', 100);

            return min($total, round($advancePerBike * $unitCount, 2));
        }

        return $total;
    }

    public static function expectedGatewayAmount(Booking $booking): float
    {
        $breakdown = $booking->price_breakdown_json ?? [];

        return (float) ($breakdown['checkout_amount'] ?? $booking->total_amount);
    }

    public static function remainder(Booking $booking): float
    {
        $paid = (float) $booking->payments()->where('status', \App\Enums\PaymentStatus::SUCCESS)->sum('amount');

        return max(0, round((float) $booking->total_amount - $paid, 2));
    }
}
