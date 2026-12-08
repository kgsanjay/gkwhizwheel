<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Schema;

class IntegrationLog extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'channel',
        'direction',
        'reference_id',
        'endpoint',
        'http_status',
        'status',
        'payload',
        'error_message',
        'duration_ms',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'payload' => 'array',
            'http_status' => 'integer',
            'duration_ms' => 'integer',
            'created_at' => 'datetime',
        ];
    }

    /**
     * Record a sanitized integration log entry without risking caller failure.
     *
     * @param array<string, mixed>|null $payload
     */
    public static function record(
        string $channel,
        string $direction,
        string $status,
        ?string $referenceId = null,
        ?string $endpoint = null,
        ?int $httpStatus = null,
        ?array $payload = null,
        ?string $errorMessage = null,
        ?int $durationMs = null
    ): ?self {
        try {
            if (! Schema::hasTable('integration_logs')) {
                return null;
            }

            return self::create([
                'channel' => $channel,
                'direction' => $direction,
                'reference_id' => $referenceId ? mb_substr($referenceId, 0, 120) : null,
                'endpoint' => $endpoint ? mb_substr($endpoint, 0, 255) : null,
                'http_status' => $httpStatus,
                'status' => $status,
                'payload' => $payload !== null ? self::sanitizePayload($payload) : null,
                'error_message' => $errorMessage ? mb_substr($errorMessage, 0, 2000) : null,
                'duration_ms' => $durationMs,
                'created_at' => now(),
            ]);
        } catch (\Throwable) {
            return null;
        }
    }

    /**
     * Recursively redact secret-bearing keys before persisting JSON payloads.
     *
     * @param array<string, mixed> $data
     * @return array<string, mixed>
     */
    public static function sanitizePayload(array $data): array
    {
        $sensitivePattern = '/(token|secret|salt|password|authorization|x-verify|x_verify|api_key|mpin|otp|private_key)/i';
        $sanitized = [];

        foreach ($data as $key => $value) {
            if (is_string($key) && preg_match($sensitivePattern, $key)) {
                $sanitized[$key] = '[REDACTED]';
                continue;
            }

            if (is_array($value)) {
                $sanitized[$key] = self::sanitizePayload($value);
                continue;
            }

            $sanitized[$key] = $value;
        }

        return $sanitized;
    }
}
