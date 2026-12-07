<?php

declare(strict_types=1);

namespace Tests\Unit;

use App\Services\BikeGstQuote;
use App\Services\GstCalculator;
use Tests\TestCase;

class GstCalculatorTest extends TestCase
{
    public function test_extracts_18_percent_inclusive_gst_from_400_rupees(): void
    {
        $split = GstCalculator::splitInclusive(400.00, 18.00, '997311');

        $this->assertSame('997311', $split['sac_code']);
        $this->assertSame(18.0, $split['gst_rate']);
        $this->assertSame(338.98, $split['taxable_amount']);
        $this->assertSame(61.02, $split['gst_amount']);
        $this->assertSame(30.51, $split['cgst_amount']);
        $this->assertSame(30.51, $split['sgst_amount']);
        $this->assertSame(400.00, $split['total_amount']);
    }

    public function test_extracts_5_percent_ev_slab_and_40_percent_above_350cc_slab(): void
    {
        $ev = GstCalculator::splitInclusive(400.00, 5.00, '997311');
        $this->assertSame(380.95, $ev['taxable_amount']);
        $this->assertSame(19.05, $ev['gst_amount']);
        $this->assertSame(9.53, $ev['cgst_amount']);
        $this->assertSame(9.52, $ev['sgst_amount']);
        $this->assertSame(400.00, $ev['total_amount']);

        $superbike = GstCalculator::splitInclusive(1400.00, 40.00, '997311');
        $this->assertSame(1000.00, $superbike['taxable_amount']);
        $this->assertSame(400.00, $superbike['gst_amount']);
        $this->assertSame(200.00, $superbike['cgst_amount']);
        $this->assertSame(200.00, $superbike['sgst_amount']);
        $this->assertSame(1400.00, $superbike['total_amount']);
    }

    public function test_bike_gst_quote_uses_inclusive_mode_and_sac_997311(): void
    {
        $quote = app(BikeGstQuote::class)->calculate(400.00, 18.00);

        $this->assertSame('configured', $quote['status']);
        $this->assertTrue($quote['is_tax_inclusive']);
        $this->assertSame('997311', $quote['sac_code']);
        $this->assertSame(338.98, $quote['taxable_amount']);
        $this->assertSame(61.02, $quote['gst_amount']);
        $this->assertSame(400.00, $quote['total_after_gst']);
    }
}
