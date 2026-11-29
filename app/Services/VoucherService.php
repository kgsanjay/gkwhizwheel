<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Booking;
use App\Models\ServiceBooking;
use App\Notifications\ServiceBookingConfirmedNotification;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Response;
use Illuminate\View\View;

class VoucherService
{
    public function __construct(
        protected QrCodeService $qrCodeService
    ) {
    }

    /**
     * Generate downloadable or streamable PDF voucher for a travel service booking.
     */
    public function generateServiceVoucherPdf(ServiceBooking $booking, bool $stream = false): Response
    {
        $verificationUrl = \Illuminate\Support\Facades\URL::signedRoute('staff.scan', ['booking_reference' => $booking->booking_number]);
        $qrDataUri = $this->qrCodeService->generateDataUri($verificationUrl);

        $coordinator = (new ServiceBookingConfirmedNotification($booking))->getCoordinatorDetails();

        $pdf = Pdf::loadView('vouchers.service_voucher', [
            'booking' => $booking,
            'coordinator' => $coordinator,
            'qrDataUri' => $qrDataUri,
            'isPdf' => true,
        ])->setPaper('a4', 'portrait');

        $filename = "{$booking->booking_number}_voucher.pdf";

        return $stream ? $pdf->stream($filename) : $pdf->download($filename);
    }

    /**
     * Render the print-optimized HTML view for a service booking.
     */
    public function renderServiceVoucherHtml(ServiceBooking $booking): View
    {
        $verificationUrl = \Illuminate\Support\Facades\URL::signedRoute('staff.scan', ['booking_reference' => $booking->booking_number]);
        $qrDataUri = $this->qrCodeService->generateDataUri($verificationUrl);

        $coordinator = (new ServiceBookingConfirmedNotification($booking))->getCoordinatorDetails();

        return view('vouchers.service_voucher', [
            'booking' => $booking,
            'coordinator' => $coordinator,
            'qrDataUri' => $qrDataUri,
            'isPdf' => false,
        ]);
    }

    /**
     * Generate downloadable or streamable PDF voucher for a two-wheeler fleet booking.
     */
    public function generateBikeVoucherPdf(Booking $booking, bool $stream = false): Response
    {
        $verificationUrl = \Illuminate\Support\Facades\URL::signedRoute('staff.scan', ['booking_reference' => $booking->booking_reference]);
        $qrDataUri = $this->qrCodeService->generateDataUri($verificationUrl);

        $pdf = Pdf::loadView('vouchers.bike_voucher', [
            'booking' => $booking->loadMissing(['bike.category', 'pickupStore', 'returnStore', 'addons', 'user', 'payments']),
            'qrDataUri' => $qrDataUri,
            'isPdf' => true,
        ])->setPaper('a4', 'portrait');

        $ref = $booking->booking_reference ?: "BK-{$booking->id}";
        $filename = "{$ref}_rental_agreement.pdf";

        return $stream ? $pdf->stream($filename) : $pdf->download($filename);
    }

    /**
     * Render the print-optimized HTML view for a fleet bike booking.
     */
    public function renderBikeVoucherHtml(Booking $booking): View
    {
        $verificationUrl = \Illuminate\Support\Facades\URL::signedRoute('staff.scan', ['booking_reference' => $booking->booking_reference]);
        $qrDataUri = $this->qrCodeService->generateDataUri($verificationUrl);

        return view('vouchers.bike_voucher', [
            'booking' => $booking->loadMissing(['bike.category', 'pickupStore', 'returnStore', 'addons', 'user', 'payments']),
            'qrDataUri' => $qrDataUri,
            'isPdf' => false,
        ]);
    }
}
