<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class WebVitalMetric extends Model
{
    public $timestamps = false;

    protected $table = 'web_vitals_metrics';

    protected $fillable = [
        'path',
        'device_type',
        'viewport',
        'source',
        'connection_type',
        'lcp_ms',
        'inp_ms',
        'cls_score',
        'ttfb_ms',
        'recorded_at',
    ];

    protected function casts(): array
    {
        return [
            'lcp_ms' => 'float',
            'inp_ms' => 'float',
            'cls_score' => 'float',
            'ttfb_ms' => 'float',
            'recorded_at' => 'datetime',
        ];
    }
}
