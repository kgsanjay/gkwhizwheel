<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Schema;

class ScheduledTaskRun extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'command',
        'status',
        'output',
        'duration_ms',
        'ran_at',
    ];

    protected function casts(): array
    {
        return [
            'duration_ms' => 'integer',
            'ran_at' => 'datetime',
        ];
    }

    public static function record(
        string $command,
        string $status = 'success',
        ?string $output = null,
        ?int $durationMs = null
    ): ?self {
        try {
            if (! Schema::hasTable('scheduled_task_runs')) {
                return null;
            }

            return self::create([
                'command' => mb_substr($command, 0, 191),
                'status' => $status,
                'output' => $output ? mb_substr($output, 0, 2000) : null,
                'duration_ms' => $durationMs,
                'ran_at' => now(),
            ]);
        } catch (\Throwable) {
            return null;
        }
    }
}
