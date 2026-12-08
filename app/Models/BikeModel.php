<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\FuelType;
use App\Enums\Transmission;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BikeModel extends Model
{
    protected $fillable = [
        'category_id', 'brand', 'name', 'fuel_type', 'transmission',
        'engine_cc', 'gst_rate', 'sac_code',
        'description', 'primary_image_path', 'model_3d_url', 'is_active', 'free_helmets',
    ];

    protected function casts(): array
    {
        return [
            'fuel_type' => FuelType::class,
            'transmission' => Transmission::class,
            'engine_cc' => 'integer',
            'gst_rate' => 'decimal:2',
            'is_active' => 'boolean',
            'free_helmets' => 'integer',
        ];
    }

    /**
     * Resolve effective GST rate (%) for this bike model under SAC 9973.
     */
    public function effectiveGstRate(): float
    {
        if ($this->gst_rate !== null) {
            return (float) $this->gst_rate;
        }

        if ($this->fuel_type === FuelType::ELECTRIC) {
            return (float) config('bike_gst.slabs.electric', 5.0);
        }

        if ($this->engine_cc !== null && (int) $this->engine_cc > 350) {
            return (float) config('bike_gst.slabs.above_350cc', 40.0);
        }

        return (float) config('bike_gst.slabs.standard', 18.0);
    }

    public function effectiveSacCode(): string
    {
        return (string) ($this->sac_code ?: config('bike_gst.sac', '997311'));
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(BikeCategory::class, 'category_id');
    }

    public function branchPrices(): HasMany
    {
        return $this->hasMany(BranchBikeModelPrice::class);
    }

    public function bikes(): HasMany
    {
        return $this->hasMany(Bike::class, 'bike_model_id');
    }
}
