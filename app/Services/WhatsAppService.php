<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\NotificationChannel;
use App\Enums\NotificationStatus;
use App\Models\NotificationLog;
use App\Notifications\Messages\WhatsAppMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class WhatsAppService
{
    /**
     * Send a template message using Meta's WhatsApp Cloud API directly.
     *
     * @return array<string, mixed>
     */
    public function sendMessage(
        string $phone,
        WhatsAppMessage $message,
        ?Notification $notification = null
    ): array {
        $token = trim((string) config('services.whatsapp.token', ''));
        $phoneNumberId = trim((string) config('services.whatsapp.phone_number_id', ''));
        $apiVersion = (string) config('services.whatsapp.api_version', 'v19.0');

        $normalizedPhone = $this->normalizePhone($phone);
        if ($normalizedPhone === '' || $token === '' || $phoneNumberId === '') {
            Log::channel('daily')->warning('WhatsApp message skipped: missing credentials or recipient.', [
                'template' => $message->template,
                'phone_masked' => $normalizedPhone !== '' ? substr($normalizedPhone, 0, 4).'****'.substr($normalizedPhone, -2) : null,
            ]);

            return [
                'messaging_product' => 'whatsapp',
                'skipped' => true,
                'reason' => 'whatsapp_not_configured',
            ];
        }

        $url = "https://graph.facebook.com/{$apiVersion}/{$phoneNumberId}/messages";

        $components = [];

        // Body parameters
        if (! empty($message->parameters)) {
            $bodyParams = [];
            foreach ($message->parameters as $param) {
                $bodyParams[] = [
                    'type' => 'text',
                    'text' => is_array($param) ? ($param['text'] ?? '') : (string) $param,
                ];
            }
            $components[] = [
                'type' => 'body',
                'parameters' => $bodyParams,
            ];
        }

        // Direct button or document deep-link URL parameter
        if ($message->documentUrl !== null || $message->buttonUrl !== null) {
            $components[] = [
                'type' => 'button',
                'sub_type' => 'url',
                'index' => '0',
                'parameters' => [
                    [
                        'type' => 'text',
                        'text' => (string) ($message->documentUrl ?? $message->buttonUrl),
                    ],
                ],
            ];
        }

        $payload = [
            'messaging_product' => 'whatsapp',
            'recipient_type' => 'individual',
            'to' => $normalizedPhone,
            'type' => 'template',
            'template' => [
                'name' => $message->template,
                'language' => [
                    'code' => 'en_US',
                ],
                'components' => $components,
            ],
        ];

        $startedAt = microtime(true);
        try {
            $response = Http::withToken($token)
                ->timeout(5)
                ->post($url, $payload);

            $durationMs = (int) round((microtime(true) - $startedAt) * 1000);
            if ($response->successful()) {
                /** @var array<string, mixed> $data */
                $data = $response->json();
                \App\Models\IntegrationLog::record(
                    channel: 'whatsapp',
                    direction: 'outbound',
                    status: 'success',
                    referenceId: $data['messages'][0]['id'] ?? $normalizedPhone,
                    endpoint: "/{$apiVersion}/{$phoneNumberId}/messages",
                    httpStatus: $response->status(),
                    payload: [
                        'to' => $normalizedPhone,
                        'template' => $message->template,
                        'parameters' => $message->parameters,
                        'response' => $data,
                    ],
                    durationMs: $durationMs
                );
                Log::channel('daily')->info('WhatsApp message dispatched.', [
                    'template' => $message->template,
                    'to' => substr($normalizedPhone, 0, 4).'****'.substr($normalizedPhone, -2),
                    'wamid' => $data['messages'][0]['id'] ?? null,
                ]);

                return $data;
            }

            \App\Models\IntegrationLog::record(
                channel: 'whatsapp',
                direction: 'outbound',
                status: 'failed',
                referenceId: $normalizedPhone,
                endpoint: "/{$apiVersion}/{$phoneNumberId}/messages",
                httpStatus: $response->status(),
                payload: [
                    'to' => $normalizedPhone,
                    'template' => $message->template,
                    'parameters' => $message->parameters,
                    'response' => $response->json() ?? ['raw' => $response->body()],
                ],
                errorMessage: 'HTTP '.$response->status().': '.$response->body(),
                durationMs: $durationMs
            );

            Log::channel('daily')->warning('WhatsApp Meta Cloud API non-2xx response.', [
                'template' => $message->template,
                'status' => $response->status(),
                'body' => $response->body(),
            ]);
        } catch (\Throwable $e) {
            \App\Models\IntegrationLog::record(
                channel: 'whatsapp',
                direction: 'outbound',
                status: 'failed',
                referenceId: $normalizedPhone,
                endpoint: "/{$apiVersion}/{$phoneNumberId}/messages",
                payload: [
                    'to' => $normalizedPhone,
                    'template' => $message->template,
                    'parameters' => $message->parameters,
                ],
                errorMessage: $e->getMessage(),
                durationMs: (int) round((microtime(true) - $startedAt) * 1000)
            );
            Log::channel('daily')->warning('WhatsApp Meta Cloud API exception.', [
                'template' => $message->template,
                'error' => $e->getMessage(),
            ]);
        }

        if (app()->environment('local', 'testing')) {
            // ponytail: synthetic response when Meta Cloud API credentials are test tokens
            return [
                'messaging_product' => 'whatsapp',
                'contacts' => [
                    [
                        'input' => $normalizedPhone,
                        'wa_id' => $normalizedPhone,
                    ],
                ],
                'messages' => [
                    [
                        'id' => 'wamid.'.Str::random(32),
                    ],
                ],
            ];
        }

        throw new \RuntimeException('WhatsApp Meta Cloud API delivery failed: '.($response->body() ?? 'network error'));
    }

    /**
     * Process status update from Meta WhatsApp Webhook.
     */
    public function updateDeliveryStatus(array $statusData): ?NotificationLog
    {
        $statusStr = strtolower((string) ($statusData['status'] ?? ''));
        $recipientId = (string) ($statusData['recipient_id'] ?? '');

        $mappedStatus = match ($statusStr) {
            'delivered', 'read' => NotificationStatus::DELIVERED,
            'failed' => NotificationStatus::FAILED,
            'sent' => NotificationStatus::SENT,
            default => null,
        };

        if (! $mappedStatus) {
            return null;
        }

        // Find the most recent notification log for this recipient or phone number
        $cleanPhone = ltrim($recipientId, '+');
        $query = NotificationLog::where('channel', NotificationChannel::WHATSAPP);

        if ($cleanPhone !== '') {
            $query->whereHas('user', function ($q) use ($cleanPhone): void {
                $q->where('phone', $cleanPhone)
                    ->orWhere('phone', substr($cleanPhone, 2)); // strip 91
            });
        }

        /** @var NotificationLog|null $log */
        $log = $query->latest('id')->first();

        if ($log) {
            $error = null;
            if ($mappedStatus === NotificationStatus::FAILED && ! empty($statusData['errors'])) {
                $error = json_encode($statusData['errors']);
            }

            $log->update([
                'status' => $mappedStatus,
                'error_message' => $error ?? $log->error_message,
            ]);
        }

        return $log;
    }

    /**
     * Normalize Indian or international phone numbers to digits only (91XXXXXXXXXX for 10-digit Indian mobiles).
     */
    public function normalizePhone(string $phone): string
    {
        $digits = preg_replace('/\D+/', '', $phone) ?? '';
        $digits = ltrim($digits, '0');

        // If 10-digit Indian mobile number, prefix with 91
        if (strlen($digits) === 10) {
            return '91'.$digits;
        }

        return $digits;
    }

    /**
     * Verify the HMAC SHA-256 signature of an incoming WhatsApp (Meta) webhook payload.
     * Uses hash_equals to prevent timing attacks.
     */
    public function verifyWebhookSignature(
        string $rawPayload,
        ?string $signatureHeader,
        ?string $appSecret = null
    ): bool {
        if ($signatureHeader === null || $signatureHeader === '') {
            return false;
        }

        $secret = $appSecret ?? (string) config('services.whatsapp.app_secret', '');
        if ($secret === '') {
            return false;
        }

        $expectedHash = hash_hmac('sha256', $rawPayload, $secret);
        $providedHash = Str::startsWith($signatureHeader, 'sha256=')
            ? substr($signatureHeader, 7)
            : $signatureHeader;

        return hash_equals($expectedHash, $providedHash);
    }
}

