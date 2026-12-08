<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Schema;

class SecurityLog extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'event_type',
        'user_id',
        'identifier',
        'role',
        'ip_address',
        'user_agent',
        'details',
        'resolved_at',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'details' => 'array',
            'resolved_at' => 'datetime',
            'created_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Record a security or lockout event without disrupting the request lifecycle.
     *
     * @param array<string, mixed>|null $details
     */
    public static function record(
        string $eventType,
        ?int $userId = null,
        ?string $identifier = null,
        ?string $role = null,
        ?string $ipAddress = null,
        ?string $userAgent = null,
        ?array $details = null
    ): ?self {
        try {
            if (! Schema::hasTable('security_logs')) {
                return null;
            }

            $req = request();

            return self::create([
                'event_type' => $eventType,
                'user_id' => $userId,
                'identifier' => $identifier ? mb_substr($identifier, 0, 191) : null,
                'role' => $role,
                'ip_address' => $ipAddress ?? $req?->ip(),
                'user_agent' => $userAgent ?? ($req?->userAgent() ? mb_substr((string) $req->userAgent(), 0, 500) : null),
                'details' => $details,
                'created_at' => now(),
            ]);
        } catch (\Throwable) {
            return null;
        }
    }
}
