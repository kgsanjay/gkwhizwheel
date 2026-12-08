<?php

declare(strict_types=1);

namespace App\Models;

use App\Logging\MaskSensitiveDataProcessor;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AdminAuditLog extends Model
{
    public const UPDATED_AT = null;

    protected $fillable = [
        'user_id',
        'actor_name',
        'actor_role',
        'store_id',
        'branch_name',
        'action',
        'subject_type',
        'subject_id',
        'ip_address',
        'before_values',
        'after_values',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'before_values' => 'array',
            'after_values' => 'array',
            'created_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    /**
     * Record a critical admin/staff mutation with automatic secret masking.
     */
    public static function record(
        string $action,
        ?Model $subject = null,
        ?array $before = null,
        ?array $after = null,
        ?int $storeId = null,
        ?string $branchName = null
    ): self {
        $req = request();
        $user = $req?->user();

        if (! $storeId && $subject) {
            $storeId = $subject->getAttribute('store_id')
                ?? $subject->getAttribute('current_store_id')
                ?? $subject->getAttribute('pickup_store_id');
        }

        if ($storeId && ! $branchName) {
            $branchName = Store::whereKey($storeId)->value('name');
        }

        $roleValue = $user?->role instanceof \BackedEnum
            ? $user->role->value
            : (string) ($user?->role ?? 'system');

        return static::create([
            'user_id' => $user?->id,
            'actor_name' => $user?->name ?? 'System / CLI',
            'actor_role' => $roleValue,
            'store_id' => $storeId ? (int) $storeId : null,
            'branch_name' => $branchName,
            'action' => $action,
            'subject_type' => $subject ? $subject::class : null,
            'subject_id' => $subject?->getKey(),
            'ip_address' => $req?->ip(),
            'before_values' => $before ? MaskSensitiveDataProcessor::maskSensitiveArray($before) : null,
            'after_values' => $after ? MaskSensitiveDataProcessor::maskSensitiveArray($after) : null,
            'created_at' => now(),
        ]);
    }
}
