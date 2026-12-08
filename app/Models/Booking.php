<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\BookingChannel;
use App\Enums\BookingStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Facades\Storage;

class Booking extends Model
{
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $appends = [
        'agreement_signature_url',
    ];

    public function getAgreementSignatureUrlAttribute(): ?string
    {
        $path = $this->agreement_signature_path;
        if (empty($path) || $path === 'COUNTER_STAFF_QR_HANDOVER') {
            return null;
        }
        if (Storage::disk('public')->exists($path)) {
            return '/storage/' . ltrim($path, '/');
        }
        return null;
    }

    protected static function booted(): void
    {
        $dispatchConfirmedPush = static function (self $booking): void {
            if ($booking->status !== BookingStatus::CONFIRMED) {
                return;
            }
            try {
                app(\App\Services\StaffWebPushService::class)->notifyConfirmedBooking($booking);
            } catch (\Throwable) {
                // Never block booking confirmation if Web Push fails
            }
        };

        static::created($dispatchConfirmedPush);
        static::updated(static function (self $booking) use ($dispatchConfirmedPush): void {
            if ($booking->wasChanged('status')) {
                $dispatchConfirmedPush($booking);
            }
        });
    }

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'booking_reference',
        'bike_id',
        'bike_model_id',
        'user_id',
        'pickup_store_id',
        'pickup_point_id',
        'return_point_id',
        'pickup_location_details',
        'return_location_details',
        'custom_pickup_maps_url',
        'custom_drop_maps_url',
        'return_store_id',
        'channel',
        'status',
        'start_date',
        'end_date',
        'base_amount',
        'pricing_adjustments_amount',
        'one_way_fee_amount',
        'addon_amount',
        'discount_amount',
        'deposit_amount',
        'late_fee_amount',
        'damage_fee_amount',
        'total_amount',
        'gst_rate',
        'sac_code',
        'taxable_amount',
        'cgst_amount',
        'sgst_amount',
        'tax_amount',
        'is_tax_inclusive',
        'price_breakdown_json',
        'held_until',
        'created_by',
        'completed_by',
        'agreement_signed_at',
        'agreement_signature_path',
        'handover_photos',
        'return_photos',
        'pickup_odometer',
        'return_odometer',
        'pickup_fuel_level',
        'return_fuel_level',
        'helmets_issued',
        'physical_dl_verified_at',
        'verified_by_user_id',
        'idempotency_key',
        'utm_source',
        'utm_medium',
        'utm_campaign',
        'gclid',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'channel' => BookingChannel::class,
            'status' => BookingStatus::class,
            'start_date' => 'date',
            'end_date' => 'date',
            'base_amount' => 'decimal:2',
            'pricing_adjustments_amount' => 'decimal:2',
            'one_way_fee_amount' => 'decimal:2',
            'addon_amount' => 'decimal:2',
            'discount_amount' => 'decimal:2',
            'deposit_amount' => 'decimal:2',
            'late_fee_amount' => 'decimal:2',
            'damage_fee_amount' => 'decimal:2',
            'total_amount' => 'decimal:2',
            'gst_rate' => 'decimal:2',
            'taxable_amount' => 'decimal:2',
            'cgst_amount' => 'decimal:2',
            'sgst_amount' => 'decimal:2',
            'tax_amount' => 'decimal:2',
            'is_tax_inclusive' => 'boolean',
            'price_breakdown_json' => 'array',
            'held_until' => 'datetime',
            'agreement_signed_at' => 'datetime',
            'handover_photos' => 'array',
            'return_photos' => 'array',
            'pickup_odometer' => 'integer',
            'return_odometer' => 'integer',
            'helmets_issued' => 'integer',
            'physical_dl_verified_at' => 'datetime',
        ];
    }

    /**
     * Compute overdue hours past scheduled return date/time for active rentals.
     */
    public function computeOverdueHours(): int
    {
        if ($this->status !== BookingStatus::HANDED_OVER || ! $this->end_date) {
            return 0;
        }

        $returnTime = (string) (($this->price_breakdown_json ?? [])['return_time'] ?? '08:00');
        $scheduled = \Illuminate\Support\Carbon::parse(
            $this->end_date->toDateString() . ' ' . $returnTime,
            'Asia/Kolkata'
        );
        $now = now('Asia/Kolkata');

        if ($now->lte($scheduled)) {
            return 0;
        }

        return (int) max(1, (int) ceil($scheduled->diffInMinutes($now) / 60));
    }

    /**
     * Bike reserved for this booking.
     */
    public function bike(): BelongsTo
    {
        return $this->belongsTo(Bike::class, 'bike_id');
    }

    /**
     * Customer who booked the bike.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * Store where pickup occurs.
     */
    public function pickupStore(): BelongsTo
    {
        return $this->belongsTo(Store::class, 'pickup_store_id');
    }

    /**
     * Store where return occurs.
     */
    public function pickupPoint(): BelongsTo
    {
        return $this->belongsTo(PickupPoint::class, 'pickup_point_id');
    }

    public function returnPoint(): BelongsTo
    {
        return $this->belongsTo(PickupPoint::class, 'return_point_id');
    }

    public function returnStore(): BelongsTo
    {
        return $this->belongsTo(Store::class, 'return_store_id');
    }

    /**
     * Staff user who initiated/created this booking (null if customer self-service).
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Staff user who processed return/completed this booking.
     */
    public function completer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'completed_by');
    }

    /**
     * Individual bike units reserved under this booking (1 or more for group bookings).
     */
    public function items(): HasMany
    {
        return $this->hasMany(BookingItem::class, 'booking_id');
    }

    /**
     * Add-ons selected with this booking.
     */
    public function addons(): HasMany
    {
        return $this->hasMany(BookingAddon::class, 'booking_id');
    }

    /**
     * Payments collected for this booking.
     */
    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class, 'booking_id');
    }

    /**
     * Refunds issued for this booking.
     */
    public function refunds(): HasMany
    {
        return $this->hasMany(Refund::class, 'booking_id');
    }

    /**
     * Review submitted for this booking.
     */
    public function review(): HasOne
    {
        return $this->hasOne(Review::class, 'booking_id');
    }

    /**
     * Handover and return inspection logs.
     */
    public function conditionLogs(): HasMany
    {
        return $this->hasMany(BikeConditionLog::class, 'booking_id');
    }

    /**
     * Coupon redemptions applied to this booking.
     */
    public function couponUsages(): HasMany
    {
        return $this->hasMany(CouponUsage::class, 'booking_id');
    }

    /**
     * Notifications dispatched for this booking.
     */
    public function notificationLogs(): HasMany
    {
        return $this->hasMany(NotificationLog::class, 'booking_id');
    }
}
