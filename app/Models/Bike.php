<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\BikeStatus;
use App\Enums\FuelType;
use App\Enums\Transmission;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Bike extends Model
{
    use HasFactory;
    use SoftDeletes;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'category_id',
        'bike_model_id',
        'current_store_id',
        'home_store_id',
        'brand',
        'model_name',
        'registration_number',
        'fuel_type',
        'sac_code',
        'gst_rate',
        'transmission',
        'base_daily_rate_override',
        'weekend_daily_rate_override',
        'deposit_amount_override',
        'odometer_reading',
        'status',
        'next_service_due_date',
        'primary_image_path',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'fuel_type' => FuelType::class,
            'gst_rate' => 'decimal:2',
            'transmission' => Transmission::class,
            'status' => BikeStatus::class,
            'base_daily_rate_override' => 'decimal:2',
            'weekend_daily_rate_override' => 'decimal:2',
            'deposit_amount_override' => 'decimal:2',
            'odometer_reading' => 'integer',
            'next_service_due_date' => 'date',
        ];
    }

    /**
     * Resolve effective GST rate (%) from linked BikeModel or vehicle fuel type.
     */
    public function effectiveGstRate(): float
    {
        if ($this->gst_rate !== null) {
            return (float) $this->gst_rate;
        }

        if ($this->bike_model_id !== null) {
            $model = $this->relationLoaded('bikeModel') ? $this->bikeModel : $this->bikeModel()->first();
            if ($model !== null) {
                return $model->effectiveGstRate();
            }
        }

        if ($this->fuel_type === FuelType::ELECTRIC) {
            return (float) config('bike_gst.slabs.electric', 5.0);
        }

        return (float) config('bike_gst.rate_percent', 18.0);
    }

    public function effectiveSacCode(): string
    {
        if (! empty($this->sac_code)) {
            return (string) $this->sac_code;
        }

        if ($this->bike_model_id !== null) {
            $model = $this->relationLoaded('bikeModel') ? $this->bikeModel : $this->bikeModel()->first();
            if ($model !== null) {
                return $model->effectiveSacCode();
            }
        }

        return (string) config('bike_gst.sac', '997311');
    }

    /**
     * Category this bike belongs to.
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(BikeCategory::class, 'category_id');
    }

    /**
     * Shared catalog model (e.g. Honda Activa 6G) for this physical vehicle.
     */
    public function bikeModel(): BelongsTo
    {
        return $this->belongsTo(BikeModel::class, 'bike_model_id');
    }

    /**
     * Physical store where the bike currently sits.
     */
    public function currentStore(): BelongsTo
    {
        return $this->belongsTo(Store::class, 'current_store_id');
    }

    /**
     * Store this bike is nominally assigned to.
     */
    public function homeStore(): BelongsTo
    {
        return $this->belongsTo(Store::class, 'home_store_id');
    }

    /**
     * Additional photos/gallery images for this bike.
     */
    public function images(): HasMany
    {
        return $this->hasMany(BikeImage::class, 'bike_id');
    }

    /**
     * RC, insurance, and emission documents for this bike.
     */
    public function documents(): HasMany
    {
        return $this->hasMany(BikeDocument::class, 'bike_id');
    }

    /**
     * Pricing rules specific to this bike.
     */
    public function pricingRules(): HasMany
    {
        return $this->hasMany(PricingRule::class, 'bike_id');
    }

    /**
     * Bookings made for this bike.
     */
    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class, 'bike_id');
    }

    /**
     * Reviews written for this bike.
     */
    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class, 'bike_id');
    }
}
