<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ClientErrorLog extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'message',
        'stack',
        'url',
        'user_agent',
        'user_id',
        'ip_address',
        'occurrences',
        'last_seen_at',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'occurrences' => 'integer',
            'last_seen_at' => 'datetime',
            'created_at' => 'datetime',
        ];
    }
}
