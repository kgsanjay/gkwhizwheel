<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SlowQueryLog extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'sql',
        'time_ms',
        'route',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'time_ms' => 'float',
            'created_at' => 'datetime',
        ];
    }
}
