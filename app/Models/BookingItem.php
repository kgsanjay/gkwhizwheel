<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BookingItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'booking_id',
        'bike_id',
        'bike_model_id',
        'base_amount',
        'pricing_adjustments_amount',
        'one_way_fee_amount',
        'discount_amount',
        'total_amount',
        'price_breakdown_json',
        'odometer_handover',
        'odometer_return',
        'physical_dl_verified_at',
    ];

    protected function casts(): array
    {
        return [
            'base_amount' => 'decimal:2',
            'pricing_adjustments_amount' => 'decimal:2',
            'one_way_fee_amount' => 'decimal:2',
            'discount_amount' => 'decimal:2',
            'total_amount' => 'decimal:2',
            'price_breakdown_json' => 'array',
            'odometer_handover' => 'integer',
            'odometer_return' => 'integer',
            'physical_dl_verified_at' => 'datetime',
        ];
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class, 'booking_id');
    }

    public function bike(): BelongsTo
    {
        return $this->belongsTo(Bike::class, 'bike_id');
    }

    public function bikeModel(): BelongsTo
    {
        return $this->belongsTo(BikeModel::class, 'bike_model_id');
    }
}
