<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Trip Receipt #{{ $booking->booking_reference }} — G K Whizwheels Rental Bike</title>
    <style>
        * { box-sizing: border-box; }
        body {
            margin: 0;
            padding: 16px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background: #F1F5F9;
            color: #0F172A;
            line-height: 1.45;
        }
        .receipt-wrap {
            max-width: 680px;
            margin: 0 auto;
            background: #FFFFFF;
            border: 1px solid #E2E8F0;
            border-radius: 16px;
            overflow: hidden;
            box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
        }
        .toolbar {
            max-width: 680px;
            margin: 0 auto 12px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
        }
        .btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            min-height: 42px;
            padding: 8px 16px;
            border-radius: 10px;
            font-size: 13px;
            font-weight: 700;
            text-decoration: none;
            border: 1px solid #CBD5E1;
            background: #FFFFFF;
            color: #0F172A;
            cursor: pointer;
        }
        .btn-primary {
            background: #2563EB;
            border-color: #2563EB;
            color: #FFFFFF;
        }
        .header {
            background: #0F172A;
            color: #FFFFFF;
            padding: 20px 22px;
            display: flex;
            flex-wrap: wrap;
            justify-content: space-between;
            gap: 12px;
        }
        .brand { font-size: 20px; font-weight: 900; letter-spacing: -0.02em; }
        .brand span { color: #F59E0B; }
        .muted { color: #94A3B8; font-size: 12px; }
        .badge {
            display: inline-block;
            padding: 3px 10px;
            border-radius: 999px;
            font-size: 11px;
            font-weight: 800;
            text-transform: uppercase;
            background: rgba(16, 185, 129, 0.2);
            color: #34D399;
        }
        .section { padding: 18px 22px; border-bottom: 1px solid #E2E8F0; }
        .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
        @media (max-width: 560px) {
            .grid { grid-template-columns: 1fr; }
        }
        .lbl { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #64748B; letter-spacing: 0.04em; }
        .val { font-size: 14px; font-weight: 700; color: #0F172A; margin-top: 2px; }
        .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; }
        th, td { padding: 9px 4px; font-size: 13px; border-bottom: 1px solid #F1F5F9; }
        th { text-align: left; color: #64748B; font-size: 11px; text-transform: uppercase; }
        td.amt, th.amt { text-align: right; font-variant-numeric: tabular-nums; }
        .total-row td { font-size: 16px; font-weight: 900; border-top: 2px solid #0F172A; border-bottom: 0; padding-top: 12px; }
        .footer { padding: 14px 22px; background: #F8FAFC; font-size: 11px; color: #64748B; text-align: center; }
        @media print {
            body { background: #FFFFFF; padding: 0; }
            .toolbar { display: none !important; }
            .receipt-wrap { box-shadow: none; border: 0; border-radius: 0; max-width: 100%; }
        }
    </style>
</head>
<body>
    @php
        $breakdown = is_array($booking->price_breakdown_json) ? $booking->price_breakdown_json : [];
        $days = (int) ($breakdown['days'] ?? 1);
        $pickupTime = $breakdown['pickup_time'] ?? '09:00';
        $returnTime = $breakdown['return_time'] ?? '08:00';
        $successfulPayments = $booking->payments->where('status', \App\Enums\PaymentStatus::SUCCESS);
        $paidAmount = (float) $successfulPayments->sum('amount');
        $totalAmount = (float) $booking->total_amount;
        $balanceDue = max(0.0, round($totalAmount - $paidAmount, 2));
        $multiDayPct = (float) ($breakdown['multi_day_discount_percent'] ?? 0);
        $multiDayAmt = (float) ($breakdown['multi_day_discount_amount'] ?? 0);
        $statusVal = $booking->status instanceof \App\Enums\BookingStatus ? $booking->status->value : (string) $booking->status;
    @endphp

    <div class="toolbar">
        <a href="javascript:history.back()" class="btn">← Back</a>
        <button type="button" onclick="window.print()" class="btn btn-primary">Download / Print Receipt</button>
    </div>

    <div class="receipt-wrap">
        <div class="header">
            <div>
                <div class="brand">G K <span>Whizwheels Rental Bike</span></div>
                <div class="muted">{{ $booking->pickupStore?->name ?? 'Honnavar Hub' }} · {{ $booking->pickupStore?->address_line ?? 'Coastal Karnataka' }}</div>
                <div class="muted">Helpline: {{ $booking->pickupStore?->phone ?? '+91 86609 89586' }}@if($gstin) · GSTIN: <span class="mono">{{ $gstin }}</span>@endif</div>
            </div>
            <div style="text-align: right;">
                <div class="badge">{{ str_replace('_', ' ', $statusVal) }}</div>
                <div class="mono" style="font-size: 14px; font-weight: 800; margin-top: 6px;">#{{ $booking->booking_reference }}</div>
                <div class="muted">Issued {{ now()->timezone('Asia/Kolkata')->format('d M Y, h:i A') }}</div>
            </div>
        </div>

        <div class="section">
            <div class="grid">
                <div>
                    <div class="lbl">Customer &amp; Verified Phone</div>
                    <div class="val">{{ $booking->user?->name ?? 'Guest Rider' }}</div>
                    <div class="muted mono">
                        {{ $booking->user?->phone ?? '—' }}
                        @if($booking->user?->phone_verified_at)
                            · ✓ Verified
                        @endif
                    </div>
                </div>
                <div>
                    <div class="lbl">Vehicle &amp; Reg Plate</div>
                    <div class="val">{{ trim(($booking->bike?->brand ?? '') . ' ' . ($booking->bike?->model_name ?? 'Rental Bike')) }}</div>
                    <div class="muted mono">{{ $booking->bike?->registration_number ?? 'Assigned at Hub' }}</div>
                </div>
                <div>
                    <div class="lbl">Pickup</div>
                    <div class="val">{{ $booking->pickupStore?->name ?? 'Honnavar Hub' }}</div>
                    <div class="muted">{{ $booking->start_date?->format('d M Y') }} at {{ $pickupTime }} IST</div>
                </div>
                <div>
                    <div class="lbl">Return</div>
                    <div class="val">{{ $booking->returnStore?->name ?? $booking->pickupStore?->name ?? 'Honnavar Hub' }}</div>
                    <div class="muted">{{ $booking->end_date?->format('d M Y') }} at {{ $returnTime }} IST ({{ $days }} {{ $days === 1 ? 'Day' : 'Days' }})</div>
                </div>
            </div>
        </div>

        <div class="section">
            <div class="lbl">Itemized Tariff Breakdown</div>
            <table>
                <thead>
                    <tr>
                        <th>Description</th>
                        <th class="amt">Amount</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>Base Tariff ({{ $days }} {{ $days === 1 ? 'Day' : 'Days' }})</td>
                        <td class="amt">₹{{ number_format((float) $booking->base_amount, 2) }}</td>
                    </tr>
                    @if((float) $booking->pricing_adjustments_amount != 0)
                    <tr>
                        <td>Weekend / Seasonal Tariff Adjustment</td>
                        <td class="amt">₹{{ number_format((float) $booking->pricing_adjustments_amount, 2) }}</td>
                    </tr>
                    @endif
                    @if((float) $booking->one_way_fee_amount > 0)
                    <tr>
                        <td>One-Way Relocation Fee</td>
                        <td class="amt">₹{{ number_format((float) $booking->one_way_fee_amount, 2) }}</td>
                    </tr>
                    @endif
                    @if((float) $booking->addon_amount > 0)
                    <tr>
                        <td>Add-ons &amp; Accessories</td>
                        <td class="amt">₹{{ number_format((float) $booking->addon_amount, 2) }}</td>
                    </tr>
                    @endif
                    @if((float) $booking->discount_amount > 0)
                    <tr>
                        <td style="color: #059669; font-weight: 700;">
                            @if($multiDayAmt > 0)
                                Multi-Day / Promo Savings ({{ $multiDayPct > 0 ? $multiDayPct . '% off' : 'Discount' }})
                            @else
                                Promo / Discount Savings
                            @endif
                        </td>
                        <td class="amt" style="color: #059669; font-weight: 700;">-₹{{ number_format((float) $booking->discount_amount, 2) }}</td>
                    </tr>
                    @endif
                    @if((float) $booking->tax_amount > 0 || (float) $booking->gst_rate > 0)
                    @php
                        $rcSac = $booking->sac_code ?: '997311';
                        $rcRate = (float) ($booking->gst_rate ?? 18);
                        $rcSplit = \App\Services\GstCalculator::splitInclusive((float) $totalAmount, $rcRate, $rcSac);
                        $rcTaxable = (float) $booking->taxable_amount > 0 ? (float) $booking->taxable_amount : $rcSplit['taxable_amount'];
                        $rcCgst = (float) $booking->cgst_amount > 0 ? (float) $booking->cgst_amount : $rcSplit['cgst_amount'];
                        $rcSgst = (float) $booking->sgst_amount > 0 ? (float) $booking->sgst_amount : $rcSplit['sgst_amount'];
                        $rcHalf = rtrim(rtrim(number_format($rcRate / 2, 1), '0'), '.');
                    @endphp
                    <tr>
                        <td>Taxable Value (SAC {{ $rcSac }})</td>
                        <td class="amt">₹{{ number_format($rcTaxable, 2) }}</td>
                    </tr>
                    <tr>
                        <td>CGST ({{ $rcHalf }}%) + SGST ({{ $rcHalf }}%)</td>
                        <td class="amt">₹{{ number_format($rcCgst, 2) }} + ₹{{ number_format($rcSgst, 2) }}</td>
                    </tr>
                    @endif
                    @if((float) $booking->late_fee_amount > 0)
                    <tr>
                        <td>Late Return Fee</td>
                        <td class="amt">₹{{ number_format((float) $booking->late_fee_amount, 2) }}</td>
                    </tr>
                    @endif
                    @if((float) $booking->damage_fee_amount > 0)
                    <tr>
                        <td>Damage / Repair Assessment</td>
                        <td class="amt">₹{{ number_format((float) $booking->damage_fee_amount, 2) }}</td>
                    </tr>
                    @endif
                    <tr class="total-row">
                        <td>Total Trip Payable</td>
                        <td class="amt">₹{{ number_format($totalAmount, 2) }}</td>
                    </tr>
                    <tr>
                        <td style="color: #059669; font-weight: 700;">Paid ({{ $successfulPayments->count() }} payment{{ $successfulPayments->count() === 1 ? '' : 's' }})</td>
                        <td class="amt" style="color: #059669; font-weight: 700;">₹{{ number_format($paidAmount, 2) }}</td>
                    </tr>
                    @if($balanceDue > 0)
                    <tr>
                        <td style="color: #D97706; font-weight: 700;">Balance Due</td>
                        <td class="amt" style="color: #D97706; font-weight: 700;">₹{{ number_format($balanceDue, 2) }}</td>
                    </tr>
                    @endif
                </tbody>
            </table>
        </div>

        @if($successfulPayments->isNotEmpty())
        <div class="section">
            <div class="lbl">Payment Reference(s)</div>
            @foreach($successfulPayments as $pay)
                <div style="display: flex; justify-content: space-between; font-size: 12px; margin-top: 6px;">
                    <span class="mono">
                        {{ strtoupper($pay->method instanceof \App\Enums\PaymentMethod ? $pay->method->value : (string) $pay->method) }}
                        · {{ $pay->gateway_reference ?? $pay->transaction_id ?? ('PAY-' . $pay->id) }}
                    </span>
                    <strong>₹{{ number_format((float) $pay->amount, 2) }}</strong>
                </div>
            @endforeach
        </div>
        @endif

        <div class="footer">
            G K Whizwheels Rental Bike · Honnavar &amp; Murudeshwar · Computer-generated trip receipt
        </div>
    </div>
</body>
</html>
