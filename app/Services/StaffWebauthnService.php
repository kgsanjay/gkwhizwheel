<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\StaffWebauthnCredential;
use App\Models\User;
use Illuminate\Http\Request;
use InvalidArgumentException;

class StaffWebauthnService
{
    public const REG_CHALLENGE_KEY = 'admin.webauthn.register_challenge';
    public const AUTH_CHALLENGE_KEY = 'admin.webauthn.auth_challenge';

    /**
     * Generate WebAuthn registration (navigator.credentials.create) options for a staff user.
     */
    public function generateRegistrationOptions(User $user, Request $request): array
    {
        $challenge = $this->base64UrlEncode(random_bytes(32));
        $request->session()->put(self::REG_CHALLENGE_KEY, $challenge);

        $rpId = $this->resolveRpId($request);
        $excludeCredentials = $user->webauthnCredentials()
            ->pluck('credential_id')
            ->map(fn (string $id): array => ['type' => 'public-key', 'id' => $id])
            ->values()
            ->all();

        return [
            'challenge' => $challenge,
            'rp' => [
                'name' => config('app.name', 'G.K. WhizWheel') . ' OPS',
                'id' => $rpId,
            ],
            'user' => [
                'id' => $this->base64UrlEncode((string) $user->id),
                'name' => $user->email ?: ($user->phone ?: "staff-{$user->id}"),
                'displayName' => $user->name,
            ],
            'pubKeyCredParams' => [
                ['type' => 'public-key', 'alg' => -7],   // ES256 (ECDSA P-256)
                ['type' => 'public-key', 'alg' => -257], // RS256 (RSASSA-PKCS1-v1_5)
            ],
            'timeout' => 60000,
            'attestation' => 'none',
            'authenticatorSelection' => [
                'authenticatorAttachment' => 'platform',
                'residentKey' => 'preferred',
                'userVerification' => 'required',
            ],
            'excludeCredentials' => $excludeCredentials,
        ];
    }

    /**
     * Verify WebAuthn registration payload and persist credential with PEM public key.
     */
    public function verifyAndStoreRegistration(User $user, Request $request, array $payload): StaffWebauthnCredential
    {
        $expectedChallenge = (string) $request->session()->pull(self::REG_CHALLENGE_KEY, '');
        if ($expectedChallenge === '') {
            throw new InvalidArgumentException('Registration challenge expired. Please try again.');
        }

        $clientDataRaw = $this->base64UrlDecode((string) ($payload['clientDataJSON'] ?? ''));
        $clientData = json_decode($clientDataRaw, true);
        if (! is_array($clientData)) {
            throw new InvalidArgumentException('Invalid clientDataJSON.');
        }

        if (($clientData['type'] ?? '') !== 'webauthn.create') {
            throw new InvalidArgumentException('Unexpected WebAuthn ceremony type.');
        }

        if (! hash_equals($expectedChallenge, (string) ($clientData['challenge'] ?? ''))) {
            throw new InvalidArgumentException('WebAuthn registration challenge mismatch.');
        }

        $this->assertValidOrigin((string) ($clientData['origin'] ?? ''), $request);

        $credentialId = trim((string) ($payload['credential_id'] ?? ''));
        if ($credentialId === '') {
            throw new InvalidArgumentException('Missing credential ID.');
        }

        $pemPublicKey = $this->resolvePublicKeyPem($payload);
        $deviceName = trim((string) ($payload['device_name'] ?? ''));
        if ($deviceName === '') {
            $deviceName = 'Staff Biometric Device';
        }

        return StaffWebauthnCredential::updateOrCreate(
            ['credential_id' => $credentialId],
            [
                'user_id' => $user->id,
                'public_key' => $pemPublicKey,
                'device_name' => mb_substr($deviceName, 0, 120),
                'sign_count' => 0,
                'last_used_at' => now(),
            ]
        );
    }

    /**
     * Generate WebAuthn assertion (navigator.credentials.get) options for a remembered staff user.
     */
    public function generateAssertionOptions(User $user, Request $request): array
    {
        $challenge = $this->base64UrlEncode(random_bytes(32));
        $request->session()->put(self::AUTH_CHALLENGE_KEY, $challenge);

        $allowCredentials = $user->webauthnCredentials()
            ->pluck('credential_id')
            ->map(fn (string $id): array => ['type' => 'public-key', 'id' => $id])
            ->values()
            ->all();

        return [
            'challenge' => $challenge,
            'rpId' => $this->resolveRpId($request),
            'timeout' => 60000,
            'userVerification' => 'required',
            'allowCredentials' => $allowCredentials,
        ];
    }

    /**
     * Verify WebAuthn assertion signature via native PHP OpenSSL and update sign_count.
     */
    public function verifyAssertion(User $user, Request $request, array $payload): StaffWebauthnCredential
    {
        $expectedChallenge = (string) $request->session()->pull(self::AUTH_CHALLENGE_KEY, '');
        if ($expectedChallenge === '') {
            throw new InvalidArgumentException('Biometric challenge expired. Please try again.');
        }

        $credentialId = trim((string) ($payload['credential_id'] ?? ''));
        $credential = $user->webauthnCredentials()->where('credential_id', $credentialId)->first();
        if (! $credential) {
            throw new InvalidArgumentException('This device is not enrolled for biometric unlock.');
        }

        $clientDataRaw = $this->base64UrlDecode((string) ($payload['clientDataJSON'] ?? ''));
        $clientData = json_decode($clientDataRaw, true);
        if (! is_array($clientData)) {
            throw new InvalidArgumentException('Invalid clientDataJSON.');
        }

        if (($clientData['type'] ?? '') !== 'webauthn.get') {
            throw new InvalidArgumentException('Unexpected WebAuthn assertion type.');
        }

        if (! hash_equals($expectedChallenge, (string) ($clientData['challenge'] ?? ''))) {
            throw new InvalidArgumentException('Biometric challenge mismatch.');
        }

        $this->assertValidOrigin((string) ($clientData['origin'] ?? ''), $request);

        $authDataRaw = $this->base64UrlDecode((string) ($payload['authenticatorData'] ?? ''));
        if (strlen($authDataRaw) < 37) {
            throw new InvalidArgumentException('Malformed authenticatorData.');
        }

        $rpIdHash = substr($authDataRaw, 0, 32);
        $expectedRpHash = hash('sha256', $this->resolveRpId($request), true);
        if (! hash_equals($expectedRpHash, $rpIdHash)) {
            throw new InvalidArgumentException('WebAuthn RP ID mismatch.');
        }

        $flags = ord($authDataRaw[32]);
        $userPresent = ($flags & 0x01) !== 0;
        $userVerified = ($flags & 0x04) !== 0;
        if (! $userPresent || ! $userVerified) {
            throw new InvalidArgumentException('Device biometric verification was not completed.');
        }

        $signCount = unpack('N', substr($authDataRaw, 33, 4))[1];
        if ($credential->sign_count > 0 && $signCount <= $credential->sign_count) {
            throw new InvalidArgumentException('Suspicious authenticator counter detected.');
        }

        $signatureRaw = $this->base64UrlDecode((string) ($payload['signature'] ?? ''));
        $signedPayload = $authDataRaw . hash('sha256', $clientDataRaw, true);
        $verified = openssl_verify($signedPayload, $signatureRaw, $credential->public_key, OPENSSL_ALGO_SHA256);

        if ($verified !== 1) {
            throw new InvalidArgumentException('Biometric signature verification failed.');
        }

        $credential->forceFill([
            'sign_count' => $signCount,
            'last_used_at' => now(),
        ])->save();

        return $credential;
    }

    private function resolvePublicKeyPem(array $payload): string
    {
        if (! empty($payload['public_key_pem']) && is_string($payload['public_key_pem'])) {
            $key = openssl_pkey_get_public($payload['public_key_pem']);
            if ($key !== false) {
                return $payload['public_key_pem'];
            }
        }

        if (! empty($payload['public_key_spki']) && is_string($payload['public_key_spki'])) {
            $der = $this->base64UrlDecode($payload['public_key_spki']);
            $pem = "-----BEGIN PUBLIC KEY-----\n" . chunk_split(base64_encode($der), 64, "\n") . "-----END PUBLIC KEY-----\n";
            if (openssl_pkey_get_public($pem) !== false) {
                return $pem;
            }
        }

        throw new InvalidArgumentException('Unable to read device public key. Please use a modern browser supporting WebAuthn.');
    }

    private function resolveRpId(Request $request): string
    {
        $host = $request->getHost();
        if ($host !== '') {
            return $host;
        }

        return (string) (parse_url((string) config('app.url'), PHP_URL_HOST) ?: 'localhost');
    }

    private function assertValidOrigin(string $origin, Request $request): void
    {
        $originHost = (string) parse_url($origin, PHP_URL_HOST);
        $expectedHost = $this->resolveRpId($request);

        if ($origin === '' || $originHost === '' || ! hash_equals(strtolower($expectedHost), strtolower($originHost))) {
            throw new InvalidArgumentException('WebAuthn origin mismatch.');
        }
    }

    public function base64UrlEncode(string $binary): string
    {
        return rtrim(strtr(base64_encode($binary), '+/', '-_'), '=');
    }

    public function base64UrlDecode(string $encoded): string
    {
        $padded = strtr($encoded, '-_', '+/');
        $remainder = strlen($padded) % 4;
        if ($remainder > 0) {
            $padded .= str_repeat('=', 4 - $remainder);
        }

        $decoded = base64_decode($padded, true);
        if ($decoded === false) {
            throw new InvalidArgumentException('Invalid base64url payload.');
        }

        return $decoded;
    }
}
