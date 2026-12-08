<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web\Admin;

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Http\Controllers\Controller;
use App\Models\StaffWebauthnCredential;
use App\Models\User;
use App\Services\StaffWebauthnService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Facades\Hash;
use InvalidArgumentException;

class AdminQuickAuthController extends Controller
{
    public const STAFF_HINT_COOKIE = 'ww_staff_hint';
    private const MAX_MPIN_ATTEMPTS = 5;
    private const MPIN_LOCKOUT_MINUTES = 15;

    public function __construct(private readonly StaffWebauthnService $webauthn) {}

    /**
     * Resolve a remembered, active staff/admin user from the encrypted ww_staff_hint cookie.
     */
    public static function resolveHintedStaffUser(Request $request): ?User
    {
        $raw = $request->cookie(self::STAFF_HINT_COOKIE);
        if (! is_string($raw) || $raw === '') {
            return null;
        }

        $decoded = json_decode($raw, true);
        $userId = is_array($decoded) ? ($decoded['user_id'] ?? null) : null;
        if (! is_numeric($userId)) {
            return null;
        }

        $user = User::find((int) $userId);
        if (! $user || ! self::isEligibleStaff($user)) {
            return null;
        }

        return $user;
    }

    /**
     * Queue the encrypted ww_staff_hint cookie for 30 days.
     */
    public static function queueStaffHintCookie(User $user): void
    {
        if (! self::isEligibleStaff($user)) {
            return;
        }

        Cookie::queue(Cookie::make(
            self::STAFF_HINT_COOKIE,
            json_encode(['user_id' => $user->id], JSON_THROW_ON_ERROR),
            60 * 24 * 30,
            '/',
            null,
            null,
            true,
            false,
            'Lax'
        ));
    }

    public static function isEligibleStaff(User $user): bool
    {
        if ($user->status !== UserStatus::ACTIVE) {
            return false;
        }

        $roleVal = $user->role instanceof UserRole ? $user->role->value : (string) $user->role;

        return $roleVal !== UserRole::CUSTOMER->value && $user->isStaffOrAdmin();
    }

    /**
     * Unlock admin session using the 4-digit MPIN on a remembered staff device.
     */
    public function mpinLogin(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'mpin' => ['required', 'digits:4'],
        ]);

        $user = self::resolveHintedStaffUser($request);
        if (! $user || ! $user->mpin_hash) {
            return response()->json([
                'message' => 'This device is not linked to an active staff MPIN. Please sign in with password.',
            ], 422);
        }

        if ($user->mpin_locked_until && $user->mpin_locked_until->isFuture()) {
            $minutes = max(1, (int) ceil(now()->diffInSeconds($user->mpin_locked_until) / 60));

            return response()->json([
                'message' => "Too many incorrect MPIN attempts. Try again in {$minutes} minute(s) or sign in with password.",
                'locked_until' => $user->mpin_locked_until->toIso8601String(),
            ], 423);
        }

        if (! Hash::check($validated['mpin'], $user->mpin_hash)) {
            $attempts = (int) $user->mpin_attempts + 1;
            $roleVal = $user->role instanceof UserRole ? $user->role->value : (string) $user->role;
            if ($attempts >= self::MAX_MPIN_ATTEMPTS) {
                $lockedUntil = now()->addMinutes(self::MPIN_LOCKOUT_MINUTES);
                $user->forceFill([
                    'mpin_attempts' => 0,
                    'mpin_locked_until' => $lockedUntil,
                ])->save();

                \App\Models\SecurityLog::record(
                    eventType: 'mpin_lockout',
                    userId: $user->id,
                    identifier: $user->email,
                    role: $roleVal,
                    details: ['locked_until' => $lockedUntil->toIso8601String(), 'attempts' => $attempts]
                );

                return response()->json([
                    'message' => 'Too many incorrect MPIN attempts. Quick unlock locked for 15 minutes.',
                    'locked_until' => $lockedUntil->toIso8601String(),
                    'attempts_remaining' => 0,
                ], 423);
            }

            $user->forceFill(['mpin_attempts' => $attempts])->save();
            $remaining = self::MAX_MPIN_ATTEMPTS - $attempts;

            \App\Models\SecurityLog::record(
                eventType: 'mpin_failed',
                userId: $user->id,
                identifier: $user->email,
                role: $roleVal,
                details: ['attempts' => $attempts, 'attempts_remaining' => $remaining]
            );

            return response()->json([
                'message' => "Incorrect 4-digit MPIN. {$remaining} attempt(s) remaining.",
                'attempts_remaining' => $remaining,
            ], 422);
        }

        $user->forceFill([
            'mpin_attempts' => 0,
            'mpin_locked_until' => null,
        ])->save();

        return $this->completeQuickLogin($request, $user, 'mpin');
    }

    /**
     * Issue WebAuthn assertion options for a remembered staff device.
     */
    public function webauthnLoginOptions(Request $request): JsonResponse
    {
        $user = self::resolveHintedStaffUser($request);
        if (! $user || ! $user->webauthnCredentials()->exists()) {
            return response()->json([
                'message' => 'Biometric unlock is not enrolled on this device.',
            ], 422);
        }

        return response()->json($this->webauthn->generateAssertionOptions($user, $request));
    }

    /**
     * Verify WebAuthn assertion and sign in the remembered staff user.
     */
    public function webauthnLogin(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'credential_id' => ['required', 'string'],
            'clientDataJSON' => ['required', 'string'],
            'authenticatorData' => ['required', 'string'],
            'signature' => ['required', 'string'],
        ]);

        $user = self::resolveHintedStaffUser($request);
        if (! $user) {
            return response()->json([
                'message' => 'Staff device session expired. Please sign in with password.',
            ], 422);
        }

        try {
            $this->webauthn->verifyAssertion($user, $request, $validated);
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        $user->forceFill([
            'mpin_attempts' => 0,
            'mpin_locked_until' => null,
        ])->save();

        return $this->completeQuickLogin($request, $user, 'biometric');
    }

    /**
     * Clear ww_staff_hint cookie so the user can switch staff accounts.
     */
    public function forgetDevice(): JsonResponse
    {
        Cookie::queue(Cookie::forget(self::STAFF_HINT_COOKIE));

        return response()->json(['ok' => true]);
    }

    /**
     * Set or update the authenticated staff member's 4-digit MPIN.
     */
    public function setMpin(Request $request): JsonResponse
    {
        /** @var User|null $user */
        $user = Auth::guard('admin')->user();
        if (! $user || ! self::isEligibleStaff($user)) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $validated = $request->validate([
            'mpin' => ['required', 'digits:4', 'confirmed'],
        ]);

        $user->forceFill([
            'mpin_hash' => Hash::make($validated['mpin']),
            'mpin_set_at' => now(),
            'mpin_attempts' => 0,
            'mpin_locked_until' => null,
        ])->save();

        self::queueStaffHintCookie($user);

        return response()->json([
            'ok' => true,
            'mpin_set_at' => $user->mpin_set_at?->toIso8601String(),
        ]);
    }

    /**
     * Generate WebAuthn registration options for the authenticated staff member.
     */
    public function webauthnRegisterOptions(Request $request): JsonResponse
    {
        /** @var User|null $user */
        $user = Auth::guard('admin')->user();
        if (! $user || ! self::isEligibleStaff($user)) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        return response()->json($this->webauthn->generateRegistrationOptions($user, $request));
    }

    /**
     * Verify & store a WebAuthn biometric credential for the authenticated staff member.
     */
    public function webauthnRegister(Request $request): JsonResponse
    {
        /** @var User|null $user */
        $user = Auth::guard('admin')->user();
        if (! $user || ! self::isEligibleStaff($user)) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $validated = $request->validate([
            'credential_id' => ['required', 'string', 'max:255'],
            'clientDataJSON' => ['required', 'string'],
            'public_key_spki' => ['nullable', 'string'],
            'public_key_pem' => ['nullable', 'string'],
            'device_name' => ['nullable', 'string', 'max:120'],
        ]);

        try {
            $credential = $this->webauthn->verifyAndStoreRegistration($user, $request, $validated);
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        self::queueStaffHintCookie($user);

        return response()->json([
            'ok' => true,
            'credential' => [
                'id' => $credential->id,
                'device_name' => $credential->device_name,
                'created_at' => $credential->created_at?->toIso8601String(),
            ],
        ]);
    }

    /**
     * Delete an enrolled WebAuthn biometric credential owned by the authenticated staff member.
     */
    public function deleteWebauthnCredential(StaffWebauthnCredential $credential): JsonResponse
    {
        /** @var User|null $user */
        $user = Auth::guard('admin')->user();
        if (! $user || ! self::isEligibleStaff($user) || $credential->user_id !== $user->id) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $credential->delete();

        return response()->json(['ok' => true]);
    }

    private function completeQuickLogin(Request $request, User $user, string $unlockMethod = 'mpin'): JsonResponse
    {
        Auth::guard('admin')->login($user, true);
        $request->session()->regenerate();
        $request->session()->put([
            'admin.last_activity_time' => time(),
            'admin_2fa_verified' => true,
            '2fa_verified_at' => now()->timestamp,
            'admin_unlock_method' => $unlockMethod,
        ]);
        self::queueStaffHintCookie($user);

        return response()->json(['redirect' => route('admin.dashboard')]);
    }
}
