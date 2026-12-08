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
        'compliance_hold',
        'next_service_due_date',
        'insurance_expiry',
        'puc_expiry',
        'last_service_km',
        'next_service_km',
        'primary_image_path',
        'model_3d_url',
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
            'compliance_hold' => 'boolean',
            'base_daily_rate_override' => 'decimal:2',
            'weekend_daily_rate_override' => 'decimal:2',
            'deposit_amount_override' => 'decimal:2',
            'odometer_reading' => 'integer',
            'next_service_due_date' => 'date',
            'insurance_expiry' => 'date',
            'puc_expiry' => 'date',
            'last_service_km' => 'integer',
            'next_service_km' => 'integer',
        ];
    }

    /**
     * Evaluate insurance, PUC, and odometer service compliance status.
     *
     * @return array{status: string, badge: string, severity: string, issues: list<string>}
     */
    public function complianceSummary(): array
    {
        $today = now()->startOfDay();
        $warnDate = $today->copy()->addDays(15);
        $issues = [];
        $hasExpired = false;
        $hasWarning = false;

        foreach (['insurance_expiry' => 'Insurance', 'puc_expiry' => 'PUC'] as $field => $label) {
            $date = $this->{$field};
            if (! $date) {
                continue;
            }
            if ($date->lt($today)) {
                $hasExpired = true;
                $issues[] = "{$label} expired on {$date->toDateString()}";
            } elseif ($date->lte($warnDate)) {
                $hasWarning = true;
                $issues[] = "{$label} expires on {$date->toDateString()}";
            }
        }

        if ($this->next_service_km !== null && $this->odometer_reading !== null) {
            $remainingKm = (int) $this->next_service_km - (int) $this->odometer_reading;
            if ($remainingKm <= 0) {
                $hasExpired = true;
                $issues[] = 'Service overdue';
            } elseif ($remainingKm <= 300) {
                $hasWarning = true;
                $issues[] = "Service due in {$remainingKm} km";
            }
        }

        if ($hasExpired) {
            return ['status' => 'expired', 'badge' => 'Expired', 'severity' => 'error', 'issues' => $issues];
        }
        if ($hasWarning) {
            return ['status' => 'expiring', 'badge' => 'Expiring in ≤15 days', 'severity' => 'warning', 'issues' => $issues];
        }

        return ['status' => 'valid', 'badge' => 'Valid', 'severity' => 'success', 'issues' => []];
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
