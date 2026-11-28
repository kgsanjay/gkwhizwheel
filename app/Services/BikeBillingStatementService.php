<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\PaymentStatus;
use App\Models\Booking;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Response;

/**
 * Customer-accessible statement of the booking and recorded payments.
 *
 * This is deliberately NOT a GST tax invoice. Invoice issuance will require
 * immutable invoice numbers, verified supplier details and tax jurisdiction.
 */
final class BikeBillingStatementService
{
    public function download(Booking $booking): Response
    {
        $booking->loadMissing(['bike', 'pickupStore', 'returnStore', 'user', 'payments']);
        $successfulPayments = $booking->payments
            ->filter(fn ($payment) => $payment->status === PaymentStatus::SUCCESS);
        $paid = round((float) $successfulPayments->sum('amount'), 2);
        $jsonGst = ($booking->price_breakdown_json ?? [])['bike_gst'] ?? null;
        $tax = $jsonGst;
        if (($booking->taxable_amount ?? 0) > 0 || ($booking->tax_amount ?? 0) > 0) {
            $tax = [
                'status' => 'configured',
                'taxable_amount' => (float) $booking->taxable_amount,
                'gst_rate_percent' => (float) ($booking->gst_rate ?? ($jsonGst['gst_rate_percent'] ?? 18.0)),
                'gst_amount' => (float) $booking->tax_amount,
                'cgst_amount' => (float) $booking->cgst_amount,
                'sgst_amount' => (float) $booking->sgst_amount,
                'sac_code' => (string) ($booking->sac_code ?: ($jsonGst['sac_code'] ?? '9973')),
                'is_tax_inclusive' => (bool) ($booking->is_tax_inclusive ?? true),
                'price_mode' => ($booking->is_tax_inclusive ?? true) ? 'inclusive' : 'exclusive',
                'total_after_gst' => (float) $booking->total_amount,
            ];
        } elseif ($tax === null && (float) $booking->total_amount > 0) {
            $tax = app(BikeGstQuote::class)->calculate(
                max(0.0, (float) $booking->total_amount - (float) $booking->deposit_amount),
                $booking->bike?->effectiveGstRate(),
                $booking->bike?->effectiveSacCode()
            );
        }
        $billing = ($booking->price_breakdown_json ?? [])['checkout_billing'] ?? null;
        $verificationUrl = route('bookings.confirmation', $booking->id);
        $qrDataUri = app(\App\Services\QrCodeService::class)->generateDataUri($verificationUrl);

        $pdf = Pdf::loadView('vouchers.bike_billing_statement', [
            'booking' => $booking,
            'billing' => $billing,
            'tax' => $tax,
            'payments' => $successfulPayments,
            'paid' => $paid,
            'balance' => max(0, round((float) $booking->total_amount - $paid, 2)),
            'qrDataUri' => $qrDataUri,
        ])->setPaper('a4');

        return $pdf->download($booking->booking_reference.'_billing_statement.pdf');
    }
}
