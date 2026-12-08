<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\BikeConditionLog;
use App\Models\Booking;
use App\Models\BookingAddon;
use App\Models\Payment;
use App\Models\Refund;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Booking
 */
class BookingResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'booking_reference' => $this->booking_reference,
            'user_id' => $this->user_id,
            'bike_id' => $this->bike_id,
            'bike_model_id' => $this->bike_model_id,
            'pickup_point_id' => $this->pickup_point_id,
            'return_point_id' => $this->return_point_id,
            'pickup_location_details' => $this->pickup_location_details,
            'return_location_details' => $this->return_location_details,
            'custom_pickup_maps_url' => $this->custom_pickup_maps_url,
            'custom_drop_maps_url' => $this->custom_drop_maps_url,
            'channel' => $this->channel?->value ?? (string) $this->channel,
            'status' => $this->status?->value ?? (string) $this->status,
            'start_date' => $this->start_date?->toDateString(),
            'end_date' => $this->end_date?->toDateString(),
            'base_amount' => (float) $this->base_amount,
            'pricing_adjustments_amount' => (float) ($this->pricing_adjustments_amount ?? 0.0),
            'one_way_fee_amount' => (float) ($this->one_way_fee_amount ?? 0.0),
            'addon_amount' => (float) ($this->addon_amount ?? 0.0),
            'discount_amount' => (float) ($this->discount_amount ?? 0.0),
            'deposit_amount' => (float) $this->deposit_amount,
            'total_amount' => (float) $this->total_amount,
            'gst_rate' => $this->gst_rate !== null ? (float) $this->gst_rate : (float) (($this->price_breakdown_json ?? [])['bike_gst']['gst_rate_percent'] ?? 18.0),
            'sac_code' => $this->sac_code ?: (($this->price_breakdown_json ?? [])['bike_gst']['sac_code'] ?? '9973'),
            'taxable_amount' => (float) ($this->taxable_amount > 0 ? $this->taxable_amount : (($this->price_breakdown_json ?? [])['bike_gst']['taxable_amount'] ?? 0)),
            'cgst_amount' => (float) ($this->cgst_amount > 0 ? $this->cgst_amount : (($this->price_breakdown_json ?? [])['bike_gst']['cgst_amount'] ?? 0)),
            'sgst_amount' => (float) ($this->sgst_amount > 0 ? $this->sgst_amount : (($this->price_breakdown_json ?? [])['bike_gst']['sgst_amount'] ?? 0)),
            'tax_amount' => (float) ($this->tax_amount > 0 ? $this->tax_amount : (($this->price_breakdown_json ?? [])['bike_gst']['gst_amount'] ?? 0)),
            'is_tax_inclusive' => $this->is_tax_inclusive ?? (($this->price_breakdown_json ?? [])['bike_gst']['is_tax_inclusive'] ?? true),
            'pickup_fee_amount' => (float) (($this->price_breakdown_json ?? [])['pickup_fee_amount'] ?? 0),
            'return_fee_amount' => (float) (($this->price_breakdown_json ?? [])['return_fee_amount'] ?? 0),
            'location_fee_amount' => (float) (($this->price_breakdown_json ?? [])['location_fee_amount'] ?? 0),
            'payment_option' => ($this->price_breakdown_json ?? [])['checkout_payment_option'] ?? null,
            'billing' => ($this->price_breakdown_json ?? [])['checkout_billing'] ?? null,
            'bike_gst' => ($this->price_breakdown_json ?? [])['bike_gst'] ?? (($this->tax_amount ?? 0) > 0 ? [
                'status' => 'configured',
                'taxable_amount' => (float) $this->taxable_amount,
                'gst_rate_percent' => (float) $this->gst_rate,
                'gst_amount' => (float) $this->tax_amount,
                'cgst_amount' => (float) $this->cgst_amount,
                'sgst_amount' => (float) $this->sgst_amount,
                'sac_code' => (string) ($this->sac_code ?: '9973'),
                'is_tax_inclusive' => (bool) ($this->is_tax_inclusive ?? true),
                'price_mode' => ($this->is_tax_inclusive ?? true) ? 'inclusive' : 'exclusive',
                'total_after_gst' => (float) $this->total_amount,
            ] : null),
            'checkout_amount' => ($this->price_breakdown_json ?? [])['checkout_amount'] ?? null,
            'paid_amount' => $this->relationLoaded('payments')
                ? (float) $this->payments->where('status', \App\Enums\PaymentStatus::SUCCESS)->sum('amount')
                : (float) $this->payments()->where('status', \App\Enums\PaymentStatus::SUCCESS)->sum('amount'),
            'balance_due' => \App\Services\BikeBookingPayments::remainder($this->resource),
            'late_fee_amount' => (float) $this->late_fee_amount,
            'damage_fee_amount' => (float) $this->damage_fee_amount,
            'held_until' => $this->held_until?->toIso8601String(),
            'agreement_signed_at' => $this->agreement_signed_at?->toIso8601String(),
            'handover_photos' => $this->handover_photos ?? [],
            'return_photos' => $this->return_photos ?? [],
            'pickup_odometer' => $this->pickup_odometer,
            'return_odometer' => $this->return_odometer,
            'pickup_fuel_level' => $this->pickup_fuel_level,
            'return_fuel_level' => $this->return_fuel_level,
            'helmets_issued' => $this->helmets_issued ?? 1,
            'overdue_hours' => $this->computeOverdueHours(),
            'estimated_late_fee' => $this->computeOverdueHours() * (float) (\App\Models\SiteSetting::get('late_return_fee_per_hour') ?: 100),
            'physical_dl_verified_at' => $this->physical_dl_verified_at?->toIso8601String(),
            'verified_by_user_id' => $this->verified_by_user_id,
            'price_breakdown_json' => $this->price_breakdown_json,
            'qr_code_url' => route('bookings.qr', $this->id),
            'qr_data_uri' => $this->resource->qr_data_uri ?? null,
            'user' => $this->whenLoaded('user', fn () => [
                'id' => $this->user->id,
                'name' => $this->user->name,
                'email' => $this->user->email,
                'phone' => $this->user->phone,
            ]),
            'bike' => $this->whenLoaded('bike', fn () => (new BikeResource($this->bike))->resolve()),
            'items_count' => $this->whenLoaded('items', fn () => max(1, $this->items->count()), 1),
            'items' => $this->whenLoaded('items', fn () => $this->items->map(function ($item) {
                $bike = $item->bike;
                $model = $item->bikeModel;
                return [
                    'id' => $item->id,
                    'bike_id' => $item->bike_id,
                    'bike_model_id' => $item->bike_model_id,
                    'registration_number' => $bike?->registration_number,
                    'model_name' => $model?->name ?? $bike?->model_name ?? $bike?->name,
                    'brand' => $model?->brand ?? $bike?->brand,
                    'category_name' => $bike?->category?->name ?? $model?->category?->name ?? 'Scooter',
                    'odometer_reading' => $bike?->odometer_reading,
                    'total_amount' => (float) $item->total_amount,
                    'physical_dl_verified_at' => $item->physical_dl_verified_at?->toIso8601String(),
                ];
            })->values()),
            'pickup_store' => $this->whenLoaded('pickupStore', fn () => [
                'id' => $this->pickupStore->id,
                'name' => $this->pickupStore->name,
                'city' => $this->pickupStore->city,
                'address_line' => $this->pickupStore->address_line,
            ]),
            'pickup_point' => $this->whenLoaded('pickupPoint', fn () => [
                'id' => $this->pickupPoint?->id,
                'name' => $this->pickupPoint?->name,
                'slug' => $this->pickupPoint?->slug,
                'address_line' => $this->pickupPoint?->address_line,
                'google_maps_url' => $this->pickupPoint?->google_maps_url,
            ]),
            'return_point' => $this->whenLoaded('returnPoint', fn () => [
                'id' => $this->returnPoint?->id,
                'name' => $this->returnPoint?->name,
                'slug' => $this->returnPoint?->slug,
                'address_line' => $this->returnPoint?->address_line,
                'google_maps_url' => $this->returnPoint?->google_maps_url,
            ]),
            'return_store' => $this->whenLoaded('returnStore', fn () => [
                'id' => $this->returnStore->id,
                'name' => $this->returnStore->name,
                'city' => $this->returnStore->city,
                'address_line' => $this->returnStore->address_line,
            ]),
            'addons' => $this->whenLoaded('addons', fn () => $this->addons->map(fn (BookingAddon $addon) => [
                'id' => $addon->id,
                'addon_type' => $addon->addon_type?->value ?? (string) $addon->addon_type,
                'quantity' => (int) $addon->quantity,
                'unit_price' => (float) $addon->unit_price,
                'total_price' => (float) $addon->total_price,
            ])),
            'payments' => $this->whenLoaded('payments', fn () => $this->payments->map(fn (Payment $payment) => [
                'id' => $payment->id,
                'type' => $payment->type?->value ?? (string) $payment->type,
                'amount' => (float) $payment->amount,
                'method' => $payment->method?->value ?? (string) $payment->method,
                'status' => $payment->status?->value ?? (string) $payment->status,
                'gateway_reference' => $payment->gateway_reference,
                'created_at' => $payment->created_at?->toIso8601String(),
            ])),
            'refunds' => $this->whenLoaded('refunds', fn () => $this->refunds->map(fn (Refund $refund) => [
                'id' => $refund->id,
                'amount' => (float) $refund->amount,
                'reason' => $refund->reason,
                'status' => $refund->status?->value ?? (string) $refund->status,
                'gateway_reference' => $refund->gateway_reference,
                'created_at' => $refund->created_at?->toIso8601String(),
            ])),
            'condition_logs' => $this->whenLoaded('conditionLogs', fn () => $this->conditionLogs->map(fn (BikeConditionLog $log) => [
                'id' => $log->id,
                'stage' => $log->stage?->value ?? (string) $log->stage,
                'odometer_reading' => (int) $log->odometer_reading,
                'notes' => $log->notes,
                'photos' => $log->relationLoaded('photos') ? $log->photos->map(fn ($p) => [
                    'id' => $p->id,
                    'photo_url' => $p->photo_url,
                    'photo_path' => $p->photo_path,
                ]) : [],
                'created_at' => $log->created_at?->toIso8601String(),
            ])),
            'review' => $this->whenLoaded('review', fn () => $this->review ? [
                'id' => $this->review->id,
                'rating' => (int) $this->review->rating,
                'comment' => $this->review->comment,
                'created_at' => $this->review->created_at?->toIso8601String(),
            ] : null),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
