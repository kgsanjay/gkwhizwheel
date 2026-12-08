<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web\Admin;

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Notifications\OtpNotification;
use App\Services\TwoFactorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class AdminAuthController extends Controller
{
    /**
     * Display the login view (Customer or Admin).
     */
    public function create(Request $request): Response|RedirectResponse
    {
        $isAdminRoute = $request->is('admin/*') || $request->routeIs('admin.*');

        if ($isAdminRoute) {
            $adminUser = Auth::guard('admin')->user() ?: Auth::guard('web')->user();
            if ($adminUser !== null && $adminUser->isStaffOrAdmin()) {
                $roleVal = $adminUser->role instanceof UserRole ? $adminUser->role->value : (string) $adminUser->role;
                if ($roleVal === UserRole::STAFF->value) {
                    return redirect()->route('staff.scan.index');
                }

                return redirect()->route('admin.dashboard');
            }
        } else {
            $customerUser = Auth::guard('web')->user();
            if ($customerUser !== null) {
                return redirect()->route('account.index');
            }
        }

        $component = $isAdminRoute ? 'Admin/Login' : 'Auth/Login';
        $props = [
            'status' => session('status'),
            'initialTab' => 0, // 0 for Login, 1 for Sign Up
        ];

        if ($isAdminRoute) {
            $hintUser = AdminQuickAuthController::resolveHintedStaffUser($request);
            if ($hintUser && ($hintUser->mpin_hash !== null || $hintUser->webauthnCredentials()->exists())) {
                $roleVal = $hintUser->role instanceof UserRole ? $hintUser->role->value : (string) $hintUser->role;
                $props['quickUnlock'] = [
                    'name' => $hintUser->name,
                    'role_label' => ucwords(str_replace('_', ' ', $roleVal)),
                    'has_mpin' => $hintUser->mpin_hash !== null,
                    'has_biometric' => $hintUser->webauthnCredentials()->exists(),
                    'mpin_locked_until' => $hintUser->mpin_locked_until?->toIso8601String(),
                ];
            }
        }

        return Inertia::render($component, $props);
    }

    /**
     * Display the customer sign up view.
     */
    public function createRegister(Request $request): Response|RedirectResponse
    {
        $user = Auth::guard('web')->user();

        if ($user !== null) {
            return redirect()->route('account.index');
        }

        return Inertia::render('Auth/Login', [
            'status' => session('status'),
            'initialTab' => 1, // Pre-select Sign Up
        ]);
    }

    /**
     * Route incoming authentication request to either admin guard or web guard.
     */
    public function store(Request $request): RedirectResponse
    {
        $isAdminRoute = $request->is('admin/*') || $request->routeIs('admin.login*');

        if ($isAdminRoute) {
            return $this->storeAdmin($request);
        }

        return $this->storeCustomer($request);
    }

    /**
     * Handle incoming admin/staff authentication request using the admin guard.
     */
    public function storeAdmin(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'login' => ['required', 'string'],
            'password' => ['required', 'string'],
            'remember' => ['nullable', 'boolean'],
        ]);

        $throttleKey = 'login.account:' . Str::transliterate(Str::lower($validated['login']));
        $maxAttempts = 5;
        $lockoutSeconds = 300; // 5 minutes lockout

        if (RateLimiter::tooManyAttempts($throttleKey, $maxAttempts)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            \App\Models\SecurityLog::record(
                eventType: 'failed_login',
                identifier: $validated['login'],
                details: ['reason' => 'rate_limit_lockout', 'retry_after_seconds' => $seconds]
            );

            return back()->withErrors([
                'login' => "Too many login attempts. This account is temporarily locked. Please try again in {$seconds} seconds.",
            ])->onlyInput('login');
        }

        $identifier = $validated['login'];
        $remember = (bool) ($validated['remember'] ?? false);

        $user = $this->findUserByIdentifier($identifier);

        $credentials = $user
            ? ['email' => $user->email, 'password' => $validated['password']]
            : ['email' => $identifier, 'password' => $validated['password']];

        if (! Auth::guard('admin')->attempt($credentials, $remember)) {
            RateLimiter::hit($throttleKey, $lockoutSeconds);
            \App\Models\SecurityLog::record(
                eventType: 'failed_login',
                userId: $user?->id,
                identifier: $identifier,
                role: $user?->role instanceof UserRole ? $user->role->value : ($user ? (string) $user->role : null),
                details: ['reason' => 'invalid_credentials']
            );

            return back()->withErrors([
                'login' => 'Invalid email/phone or password.',
            ])->onlyInput('login');
        }

        /** @var \App\Models\User $authenticatedUser */
        $authenticatedUser = Auth::guard('admin')->user();

        if ($authenticatedUser->status === UserStatus::BLACKLISTED) {
            Auth::guard('admin')->logout();
            RateLimiter::hit($throttleKey, $lockoutSeconds);

            throw ValidationException::withMessages([
                'login' => 'This account has been suspended or deactivated.',
            ]);
        }

        // Strict Spatie Role check post-login:
        // User must have super_admin, admin, store_manager, or staff roles
        $allowedRoles = ['super_admin', 'superadmin', 'admin', 'store_manager', 'staff', 'manager'];
        $hasAuthorizedRole = false;
        try {
            $hasAuthorizedRole = $authenticatedUser->hasAnyRole($allowedRoles);
        } catch (\Throwable) {
            $hasAuthorizedRole = false;
        }

        if (! $hasAuthorizedRole) {
            $roleVal = $authenticatedUser->role instanceof UserRole ? $authenticatedUser->role->value : (string) $authenticatedUser->role;
            $hasAuthorizedRole = in_array($roleVal, $allowedRoles, true) || $authenticatedUser->isStaffOrAdmin();
        }

        if (! $hasAuthorizedRole) {
            Auth::guard('admin')->logout();
            RateLimiter::hit($throttleKey, $lockoutSeconds);

            throw ValidationException::withMessages([
                'login' => 'Unauthorized access to admin portal.',
            ]);
        }

        RateLimiter::clear($throttleKey);

        // Two-Factor Authentication enforcement for admin & staff:
        if ($authenticatedUser->hasTwoFactorEnabled()) {
            Auth::guard('admin')->logout();
            $request->session()->put([
                'login.2fa.user_id' => $authenticatedUser->id,
                'login.2fa.remember' => $remember,
                'login.2fa.guard' => 'admin',
            ]);

            return redirect()->route('admin.2fa.challenge');
        }

        if ($authenticatedUser->requiresTwoFactor()) {
            Auth::guard('admin')->logout();
            $request->session()->put([
                'login.2fa.user_id' => $authenticatedUser->id,
                'login.2fa.remember' => $remember,
                'login.2fa.setup_required' => true,
                'login.2fa.guard' => 'admin',
            ]);

            return redirect()->route('admin.2fa.setup');
        }

        $request->session()->put('admin.last_activity_time', time());
        $request->session()->regenerate();
        AdminQuickAuthController::queueStaffHintCookie($authenticatedUser);

        $intended = session()->get('url.intended');
        if ($intended && str_contains($intended, '/admin') && ! str_contains($intended, '/admin/login')) {
            return redirect()->intended(route('admin.dashboard'));
        }

        return redirect()->route('admin.dashboard');
    }

    /**
     * Handle incoming public/customer authentication request using the default web guard.
     */
    public function storeCustomer(Request $request): RedirectResponse
    {
        $rawIdentifier = (string) ($request->input('login') ?? $request->input('identifier') ?? $request->input('customer_identifier') ?? '');
        if (! $request->has('login') && $rawIdentifier !== '') {
            $request->merge(['login' => $rawIdentifier]);
        }

        $validated = $request->validate([
            'login' => ['required', 'string'],
            'password' => ['required', 'string'],
            'remember' => ['nullable', 'boolean'],
        ]);

        $throttleKey = 'login.customer:' . Str::transliterate(Str::lower($validated['login']));
        $maxAttempts = 5;
        $lockoutSeconds = 300;

        if (RateLimiter::tooManyAttempts($throttleKey, $maxAttempts)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            \App\Models\SecurityLog::record(
                eventType: 'failed_login',
                identifier: $validated['login'],
                details: ['reason' => 'rate_limit_lockout', 'retry_after_seconds' => $seconds]
            );

            return back()->withErrors([
                'login' => "Too many login attempts. This account is temporarily locked. Please try again in {$seconds} seconds.",
            ])->onlyInput('login');
        }

        $identifier = $validated['login'];
        $remember = (bool) ($validated['remember'] ?? false);

        $user = $this->findUserByIdentifier($identifier);

        $credentials = $user
            ? ['email' => $user->email, 'password' => $validated['password']]
            : ['email' => $identifier, 'password' => $validated['password']];

        if (! Auth::guard('web')->attempt($credentials, $remember)) {
            RateLimiter::hit($throttleKey, $lockoutSeconds);

            return back()->withErrors([
                'login' => 'Invalid email/phone or password.',
            ])->onlyInput('login');
        }

        /** @var \App\Models\User $authenticatedUser */
        $authenticatedUser = Auth::guard('web')->user();

        if ($authenticatedUser->status === UserStatus::BLACKLISTED) {
            Auth::guard('web')->logout();
            RateLimiter::hit($throttleKey, $lockoutSeconds);

            return back()->withErrors([
                'login' => 'This account has been suspended or deactivated.',
            ])->onlyInput('login');
        }

        RateLimiter::clear($throttleKey);
        $request->session()->regenerate();

        // Customer login strictly operates on the web guard with customer privileges.
        // It strictly does not touch the admin guard.
        $intended = session()->get('url.intended');
        if ($intended && ! str_contains($intended, '/admin')) {
            return redirect()->intended(route('account.index'));
        }

        return redirect()->route('account.index');
    }

    /**
     * Request an OTP for customer login via WhatsApp & Email.
     */
    public function requestCustomerOtp(Request $request): JsonResponse
    {
        $rawLogin = (string) ($request->input('login') ?? $request->input('identifier') ?? $request->input('customer_identifier') ?? $request->input('phone') ?? $request->input('email') ?? '');
        if (! $request->has('login') && $rawLogin !== '') {
            $request->merge(['login' => $rawLogin]);
        }

        $validated = $request->validate([
            'login' => ['required', 'string'],
            'channel' => ['nullable', 'string', 'in:whatsapp,email'],
            'allow_guest' => ['nullable', 'boolean'],
        ]);

        $input = trim((string) $validated['login']);
        $cleanPhone = $this->normalizeIndianPhone($input);
        $isEmail = filter_var($input, FILTER_VALIDATE_EMAIL) !== false;
        $isPhone = $cleanPhone !== null;

        if (! $isEmail && ! $isPhone) {
            return response()->json([
                'success' => false,
                'message' => 'Please enter a valid 10-digit mobile number or email address.',
                'errors' => [
                    'login' => ['Please enter a valid 10-digit mobile number or email address.'],
                ],
            ], 422);
        }

        // Throttle OTP generation per identifier / IP
        $throttleKey = 'customer_otp_req:' . ($isPhone ? $cleanPhone : Str::lower($input));
        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);

            return response()->json([
                'success' => false,
                'message' => "Too many OTP requests. Please wait {$seconds} seconds before requesting another code.",
            ], 429);
        }

        // Never permit staff/admin accounts (even soft-deleted) to bypass password + 2FA via customer OTP.
        $existingAnyRole = $this->findUserByIdentifier($input, null, true);
        if ($existingAnyRole !== null && $existingAnyRole->role !== UserRole::CUSTOMER) {
            return response()->json([
                'success' => false,
                'message' => 'Staff and Admin accounts must sign in through the Staff Portal with password and 2FA.',
                'errors' => [
                    'login' => ['Staff and Admin accounts must sign in through the Staff Portal.'],
                ],
            ], 422);
        }

        $user = $this->findUserByIdentifier($input, UserRole::CUSTOMER);
        $allowGuest = (bool) ($validated['allow_guest'] ?? false);

        if (! $user && ! $allowGuest) {
            return response()->json([
                'success' => false,
                'not_found' => true,
                'message' => 'No customer account found with this mobile number or email. You can create an account in 30 seconds.',
                'errors' => [
                    'login' => ['No customer account found with this mobile number or email.'],
                ],
            ], 422);
        }

        if ($user && $user->status === UserStatus::BLACKLISTED) {
            return response()->json([
                'success' => false,
                'message' => 'This account has been suspended or deactivated.',
            ], 403);
        }

        RateLimiter::hit($throttleKey, 300);

        // Generate 6-digit OTP cached for 10 minutes
        $otp = (string) random_int(100000, 999999);
        $challengeId = (string) Str::uuid();
        $requestedChannel = $validated['channel'] ?? ($isPhone ? 'whatsapp' : 'email');

        Cache::put("login_otp_challenge:{$challengeId}", [
            'user_id' => $user?->id,
            'is_new_customer' => $user === null,
            'phone' => $isPhone ? $cleanPhone : null,
            'email' => $isEmail ? strtolower($input) : null,
            'otp' => $otp,
            'channel' => $requestedChannel,
        ], now()->addMinutes(10));
        Cache::forget("login_otp_attempts:challenge:{$challengeId}");

        if ($user) {
            Cache::put("login_otp:{$user->id}", $otp, now()->addMinutes(10));
            Cache::forget("login_otp_attempts:{$user->id}");
        }
        Log::info('Customer Login OTP generated', ['user_id' => $user?->id, 'is_new_customer' => $user === null]);

        try {
            if ($user) {
                $user->notify(new OtpNotification($otp));
            } elseif ($requestedChannel === 'whatsapp' && $isPhone) {
                Notification::route('whatsapp', $cleanPhone)->notify(new OtpNotification($otp));
            } elseif ($isEmail) {
                Notification::route('mail', strtolower($input))->notify(new OtpNotification($otp));
            }
        } catch (\Throwable $e) {
            Log::warning('Could not dispatch customer login OTP notification: ' . $e->getMessage());
        }

        $phone = $user?->phone ? $this->normalizeIndianPhone((string) $user->phone) : $cleanPhone;
        $maskedPhone = $phone && strlen($phone) >= 10
            ? '+91 ' . substr($phone, 0, 2) . '******' . substr($phone, -2)
            : null;

        $rawEmail = $user?->email ?? ($isEmail ? strtolower($input) : null);
        $effectiveEmail = (! empty($rawEmail) && ! str_ends_with($rawEmail, '@whizwheels.local')) ? $rawEmail : null;
        $maskedEmail = null;
        if ($effectiveEmail) {
            $parts = explode('@', $effectiveEmail);
            $maskedEmail = substr($parts[0], 0, 2) . '***@' . ($parts[1] ?? '');
        }

        $exposeDebugOtp = app()->environment('testing');

        $message = $requestedChannel === 'whatsapp'
            ? ($maskedPhone ? "Verification code sent to your WhatsApp ({$maskedPhone})." : 'Verification code sent to your WhatsApp.')
            : ($maskedEmail ? "Verification code sent to your Email ({$maskedEmail})." : 'Verification code sent to your Email.');

        return response()->json([
            'success' => true,
            'user_id' => $user?->id,
            'challenge_id' => $challengeId,
            'is_new_customer' => $user === null,
            'channel' => $requestedChannel,
            'masked_phone' => $maskedPhone,
            'masked_email' => $maskedEmail,
            'debug_otp' => $exposeDebugOtp ? $otp : null,
            'message' => $message,
        ]);
    }

    /**
     * Verify customer OTP and log them into the web guard.
     */
    public function verifyCustomerOtp(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'challenge_id' => ['nullable', 'string'],
            'user_id' => ['nullable', 'integer', 'exists:users,id'],
            'login' => ['nullable', 'string'],
            'identifier' => ['nullable', 'string'],
            'customer_identifier' => ['nullable', 'string'],
            'phone' => ['nullable', 'string'],
            'email' => ['nullable', 'string'],
            'name' => ['nullable', 'string', 'max:255'],
            'otp' => ['required', 'string', 'size:6'],
            'remember' => ['nullable', 'boolean'],
        ]);

        $otp = trim((string) $validated['otp']);
        $challengeId = isset($validated['challenge_id']) ? trim((string) $validated['challenge_id']) : '';
        $userId = isset($validated['user_id']) ? (int) $validated['user_id'] : null;

        // Resolve user_id from identifier fallback when neither challenge_id nor user_id is given
        if ($challengeId === '' && $userId === null) {
            $fallbackIdentifier = (string) ($validated['login'] ?? $validated['identifier'] ?? $validated['customer_identifier'] ?? $validated['phone'] ?? $validated['email'] ?? '');
            if ($fallbackIdentifier !== '') {
                $matched = $this->findUserByIdentifier($fallbackIdentifier, UserRole::CUSTOMER);
                $userId = $matched?->id;
            }
        }

        if ($challengeId === '' && $userId === null) {
            return response()->json([
                'success' => false,
                'message' => 'Your verification session expired. Please request a new code.',
                'errors' => ['otp' => ['Your verification session expired. Please request a new code.']],
            ], 422);
        }

        $isNewCustomer = false;
        $user = null;

        if ($challengeId !== '') {
            $attemptKey = "login_otp_attempts:challenge:{$challengeId}";
            $attempts = (int) Cache::get($attemptKey, 0);

            if ($attempts >= 5) {
                Cache::forget("login_otp_challenge:{$challengeId}");

                return response()->json([
                    'success' => false,
                    'message' => 'Too many invalid verification attempts. Please request a new code.',
                    'errors' => ['otp' => ['Too many invalid verification attempts. Please request a new code.']],
                ], 429);
            }

            $challenge = Cache::get("login_otp_challenge:{$challengeId}");
            $cachedOtp = is_array($challenge) ? ($challenge['otp'] ?? null) : null;

            if (! is_string($cachedOtp) || $cachedOtp === '' || ! hash_equals($cachedOtp, $otp)) {
                $nextAttempts = $attempts + 1;
                Cache::put($attemptKey, $nextAttempts, now()->addMinutes(10));
                if ($nextAttempts >= 5) {
                    Cache::forget("login_otp_challenge:{$challengeId}");
                }
                Log::warning('Customer Login OTP mismatch', ['challenge_id' => $challengeId]);

                return response()->json([
                    'success' => false,
                    'message' => 'Invalid or expired verification code. Please check your WhatsApp or Email, or click Resend Code.',
                    'errors' => ['otp' => ['Invalid or expired verification code.']],
                ], 422);
            }

            $consumed = Cache::pull("login_otp_challenge:{$challengeId}");
            Cache::forget($attemptKey);
            if (! is_array($consumed) || ! is_string($consumed['otp'] ?? null) || ! hash_equals((string) $consumed['otp'], $otp)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid or expired verification code.',
                    'errors' => ['otp' => ['Invalid or expired verification code.']],
                ], 422);
            }

            if (! empty($consumed['user_id'])) {
                $user = User::where('role', UserRole::CUSTOMER)->findOrFail((int) $consumed['user_id']);
                Cache::forget("login_otp:{$user->id}");
                Cache::forget("login_otp_attempts:{$user->id}");
            } else {
                $phone = $consumed['phone'] ?? null;
                $email = $consumed['email'] ?? null;
                $lookup = $phone ?: (string) $email;
                $user = $lookup !== '' ? $this->findUserByIdentifier($lookup, UserRole::CUSTOMER) : null;

                if (! $user) {
                    $isNewCustomer = true;
                    $guestName = trim((string) ($validated['name'] ?? ''));
                    if ($guestName === '') {
                        $guestName = $phone ? ('Rider ' . substr($phone, -4)) : 'WhizWheel Rider';
                    }

                    $user = User::create([
                        'name' => $guestName,
                        'phone' => $phone,
                        'email' => $email ?: ($phone . '@whizwheels.local'),
                        'password' => Hash::make(Str::random(32)),
                        'role' => UserRole::CUSTOMER,
                        'status' => UserStatus::ACTIVE,
                        'whatsapp_opt_in' => true,
                    ]);
                }
            }
        } else {
            $attemptKey = "login_otp_attempts:{$userId}";
            $attempts = (int) Cache::get($attemptKey, 0);

            if ($attempts >= 5) {
                Cache::forget("login_otp:{$userId}");

                return response()->json([
                    'success' => false,
                    'message' => 'Too many invalid verification attempts. Please request a new code.',
                    'errors' => [
                        'otp' => ['Too many invalid verification attempts. Please request a new code.'],
                    ],
                ], 429);
            }

            $cachedOtp = Cache::get("login_otp:{$userId}");

            if (! is_string($cachedOtp) || $cachedOtp === '' || ! hash_equals($cachedOtp, $otp)) {
                $nextAttempts = $attempts + 1;
                Cache::put($attemptKey, $nextAttempts, now()->addMinutes(10));
                if ($nextAttempts >= 5) {
                    Cache::forget("login_otp:{$userId}");
                }
                Log::warning('Customer Login OTP mismatch', ['user_id' => $userId]);

                return response()->json([
                    'success' => false,
                    'message' => 'Invalid or expired verification code. Please check your WhatsApp or Email, or click Resend Code.',
                    'errors' => [
                        'otp' => ['Invalid or expired verification code.'],
                    ],
                ], 422);
            }

            $consumed = Cache::pull("login_otp:{$userId}");
            Cache::forget($attemptKey);
            if (! is_string($consumed) || ! hash_equals($consumed, $otp)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid or expired verification code.',
                    'errors' => ['otp' => ['Invalid or expired verification code.']],
                ], 422);
            }

            $user = User::where('role', UserRole::CUSTOMER)->findOrFail($userId);
        }

        if ($user->status === UserStatus::BLACKLISTED) {
            return response()->json([
                'success' => false,
                'message' => 'This account has been suspended or deactivated.',
            ], 403);
        }

        if ($user->email_verified_at === null && ! empty($user->email) && ! str_ends_with((string) $user->email, '@whizwheels.local')) {
            $user->forceFill(['email_verified_at' => now()])->save();
        }

        if ($user->phone_verified_at === null) {
            $user->tokens()->delete();
            \Illuminate\Support\Facades\DB::table('sessions')->where('user_id', $user->id)->delete();
            $user->forceFill([
                'phone_verified_at' => now(),
                'password' => Hash::make(Str::random(40)),
                'whatsapp_opt_in' => (bool) ($request->boolean('whatsapp_opt_in', true)),
            ])->save();
        }

        Auth::guard('web')->login($user, (bool) ($validated['remember'] ?? false));
        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        $intended = $request->hasSession() ? session()->get('url.intended') : null;
        $redirectUrl = ($intended && ! str_contains($intended, '/admin')) ? $intended : route('account.index');

        return response()->json([
            'success' => true,
            'status' => 'authenticated',
            'is_new_customer' => $isNewCustomer,
            'redirect_url' => $redirectUrl,
            'csrf_token' => csrf_token(),
            'message' => 'Verified and signed in successfully.',
        ]);
    }

    /**
     * Display the Two-Factor Authentication challenge screen.
     */
    public function twoFactorChallenge(Request $request): Response|RedirectResponse
    {
        $userId = $request->session()->get('login.2fa.user_id');

        if (! $userId) {
            return redirect()->route('admin.login');
        }

        $user = User::find($userId);
        if (! $user) {
            $request->session()->forget(['login.2fa.user_id', 'login.2fa.remember']);
            return redirect()->route('admin.login');
        }

        return Inertia::render('Admin/TwoFactorChallenge', [
            'status' => session('status'),
            'userEmail' => $user->email,
        ]);
    }

    /**
     * Authenticate a Two-Factor Authentication challenge attempt.
     */
    public function twoFactorAuthenticate(Request $request, TwoFactorService $twoFactorService): RedirectResponse
    {
        $userId = $request->session()->get('login.2fa.user_id');
        $remember = (bool) $request->session()->get('login.2fa.remember', false);

        if (! $userId) {
            return redirect()->route('admin.login');
        }

        $user = User::find($userId);
        if (! $user) {
            $request->session()->forget(['login.2fa.user_id', 'login.2fa.remember']);
            return redirect()->route('admin.login');
        }

        $throttleKey = '2fa.account:' . $user->id;
        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            return back()->withErrors([
                'code' => "Too many invalid 2FA attempts. Please try again in {$seconds} seconds.",
            ]);
        }

        $validated = $request->validate([
            'code' => ['nullable', 'string'],
            'recovery_code' => ['nullable', 'string'],
        ]);

        $code = $validated['code'] ?? null;
        $recoveryCode = $validated['recovery_code'] ?? null;

        $valid = false;

        if (! empty($code) && ! empty($user->two_factor_secret)) {
            $valid = $twoFactorService->verify($user->two_factor_secret, (string) $code);
        } elseif (! empty($recoveryCode)) {
            $valid = $twoFactorService->verifyAndConsumeRecoveryCode($user, (string) $recoveryCode);
        }

        if (! $valid) {
            RateLimiter::hit($throttleKey, 300);
            return back()->withErrors([
                'code' => 'The provided two-factor authentication code or recovery code is invalid.',
            ]);
        }

        RateLimiter::clear($throttleKey);
        $guard = $request->session()->get('login.2fa.guard', 'admin');
        $request->session()->forget(['login.2fa.user_id', 'login.2fa.remember', 'login.2fa.setup_required', 'login.2fa.guard']);

        Auth::guard($guard)->login($user, $remember);
        $request->session()->put('admin.last_activity_time', time());
        $request->session()->regenerate();
        AdminQuickAuthController::queueStaffHintCookie($user);

        $intended = session()->get('url.intended');
        if ($intended && str_contains($intended, '/admin') && ! str_contains($intended, '/admin/login')) {
            return redirect()->intended(route('admin.dashboard'));
        }

        return redirect()->route('admin.dashboard');
    }

    /**
     * Display the Two-Factor Authentication setup screen.
     */
    public function twoFactorSetup(Request $request, TwoFactorService $twoFactorService): Response|RedirectResponse
    {
        $adminUser = Auth::guard('admin')->user();
        $user = ($adminUser !== null && $adminUser->isStaffOrAdmin()) ? $adminUser : null;

        if (! $user) {
            $userId = $request->session()->get('login.2fa.user_id');
            $setupRequired = (bool) $request->session()->get('login.2fa.setup_required', false);
            if ($userId) {
                $pendingUser = User::find($userId);
                if ($pendingUser && $pendingUser->hasTwoFactorEnabled()) {
                    // Never allow bypassing an active 2FA challenge by visiting /admin/2fa/setup
                    return redirect()->route('admin.2fa.challenge');
                }
                if ($pendingUser && $setupRequired && $pendingUser->isStaffOrAdmin()) {
                    $user = $pendingUser;
                }
            }
        }

        if (! $user) {
            return redirect()->route('admin.login');
        }

        // Never re-expose an already-confirmed TOTP secret key
        if ($user->hasTwoFactorEnabled()) {
            return Inertia::render('Admin/TwoFactorSetup', [
                'qrCode' => null,
                'secretKey' => null,
                'isRequired' => $user->requiresTwoFactor(),
                'isConfirmed' => true,
                'userRole' => $user->role instanceof UserRole ? $user->role->value : (string) $user->role,
            ]);
        }

        // Generate or retrieve unconfirmed secret key
        $secret = null;
        try {
            $secret = $user->two_factor_secret;
        } catch (\Throwable) {
            $secret = null;
        }
        if (empty($secret)) {
            $secret = $twoFactorService->generateSecretKey();
            $user->forceFill(['two_factor_secret' => $secret])->save();
        }

        $qrCode = $twoFactorService->getQrCodeDataUri($user->email, $secret);

        return Inertia::render('Admin/TwoFactorSetup', [
            'qrCode' => $qrCode,
            'secretKey' => $secret,
            'isRequired' => $user->requiresTwoFactor(),
            'isConfirmed' => false,
            'userRole' => $user->role instanceof UserRole ? $user->role->value : (string) $user->role,
        ]);
    }

    /**
     * Confirm and activate Two-Factor Authentication.
     */
    public function twoFactorConfirm(Request $request, TwoFactorService $twoFactorService): RedirectResponse
    {
        $adminUser = Auth::guard('admin')->user();
        $user = ($adminUser !== null && $adminUser->isStaffOrAdmin()) ? $adminUser : null;
        $isPendingSetup = false;

        if (! $user) {
            $userId = $request->session()->get('login.2fa.user_id');
            $setupRequired = (bool) $request->session()->get('login.2fa.setup_required', false);
            if ($userId) {
                $pendingUser = User::find($userId);
                if ($pendingUser && $pendingUser->hasTwoFactorEnabled()) {
                    return redirect()->route('admin.2fa.challenge');
                }
                if ($pendingUser && $setupRequired && $pendingUser->isStaffOrAdmin()) {
                    $user = $pendingUser;
                    $isPendingSetup = true;
                }
            }
        }

        if (! $user) {
            return redirect()->route('admin.login');
        }

        if ($user->hasTwoFactorEnabled()) {
            return redirect()->route('admin.dashboard');
        }

        $throttleKey = '2fa.account:' . $user->id;
        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);

            return back()->withErrors([
                'code' => "Too many invalid 2FA attempts. Please try again in {$seconds} seconds.",
            ]);
        }

        $validated = $request->validate([
            'code' => ['required', 'string'],
        ]);

        if (! $twoFactorService->verify((string) $user->two_factor_secret, $validated['code'])) {
            RateLimiter::hit($throttleKey, 300);

            return back()->withErrors([
                'code' => 'The provided two-factor authentication code is invalid. Please check your authenticator app and try again.',
            ]);
        }

        RateLimiter::clear($throttleKey);
        $recoveryCodes = $twoFactorService->generateRecoveryCodes();

        $user->forceFill([
            'two_factor_confirmed_at' => now(),
            'two_factor_recovery_codes' => $recoveryCodes,
        ])->save();

        if ($isPendingSetup && ! Auth::guard('admin')->check()) {
            $remember = (bool) $request->session()->get('login.2fa.remember', false);
            Auth::guard('admin')->login($user, $remember);
            $request->session()->forget(['login.2fa.user_id', 'login.2fa.remember', 'login.2fa.setup_required', 'login.2fa.guard']);
            $request->session()->put('admin.last_activity_time', time());
            $request->session()->regenerate();
            AdminQuickAuthController::queueStaffHintCookie($user);
        }

        $request->session()->put('admin.2fa.new_recovery_codes', $recoveryCodes);

        return redirect()->route('admin.2fa.recovery-codes')->with('success', 'Two-factor authentication has been successfully activated!');
    }

    /**
     * Display the Two-Factor Authentication recovery codes screen.
     */
    public function twoFactorRecoveryCodes(Request $request): Response|RedirectResponse
    {
        $user = Auth::guard('admin')->user();

        if (! $user || ! $user->isStaffOrAdmin()) {
            return redirect()->route('admin.login');
        }

        $codes = $request->session()->pull('admin.2fa.new_recovery_codes') ?? [];

        return Inertia::render('Admin/TwoFactorRecoveryCodes', [
            'recoveryCodes' => $codes,
        ]);
    }

    /**
     * Disable Two-Factor Authentication (Allowed for Staff, Forbidden for Super Admin & Store Manager).
     */
    public function twoFactorDisable(Request $request): RedirectResponse
    {
        $user = Auth::guard('admin')->user();

        if (! $user || ! $user->isStaffOrAdmin()) {
            return redirect()->route('admin.login');
        }

        if ($user->requiresTwoFactor()) {
            return back()->withErrors([
                'two_factor' => 'Two-factor authentication is mandatory for Super Admin and Store Manager roles and cannot be disabled.',
            ]);
        }

        $user->forceFill([
            'two_factor_secret' => null,
            'two_factor_recovery_codes' => null,
            'two_factor_confirmed_at' => null,
        ])->save();

        return back()->with('success', 'Two-factor authentication has been disabled.');
    }

    /**
     * Handle customer registration.
     */
    public function storeRegister(Request $request): RedirectResponse
    {
        $normalizedPhone = $this->normalizeIndianPhone((string) $request->input('phone', ''));
        if ($normalizedPhone !== null) {
            $request->merge(['phone' => $normalizedPhone]);
        }
        if ($request->has('email')) {
            $request->merge(['email' => strtolower(trim((string) $request->input('email')))]);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['required', 'string', 'max:20', 'unique:users,phone'],
            'password' => ['required', 'string', Password::min(12)->uncompromised()],
            'whatsapp_opt_in' => ['nullable', 'boolean'],
        ]);

        if ($normalizedPhone === null) {
            throw ValidationException::withMessages([
                'phone' => 'Please enter a valid 10-digit Indian mobile number.',
            ]);
        }

        $existingByPhone = $this->findUserByIdentifier($normalizedPhone);
        if ($existingByPhone !== null) {
            throw ValidationException::withMessages([
                'phone' => 'The phone has already been taken.',
            ]);
        }

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $normalizedPhone,
            'password' => Hash::make($validated['password']),
            'role' => UserRole::CUSTOMER,
            'status' => UserStatus::ACTIVE,
            'whatsapp_opt_in' => (bool) ($validated['whatsapp_opt_in'] ?? true),
        ]);

        Auth::guard('web')->login($user);
        $request->session()->regenerate();

        return redirect()->route('account.index')->with('success', 'Account created successfully! Welcome to GK WhizWheels.');
    }

    /**
     * Normalize Indian mobile numbers (+91, 91, 0, or 10-digit) to a 10-digit string.
     */
    private function normalizeIndianPhone(string $input): ?string
    {
        $digits = preg_replace('/[^0-9]/', '', $input) ?? '';
        if (strlen($digits) === 12 && str_starts_with($digits, '91')) {
            $digits = substr($digits, 2);
        } elseif (strlen($digits) === 11 && str_starts_with($digits, '0')) {
            $digits = substr($digits, 1);
        }

        return strlen($digits) === 10 ? $digits : null;
    }

    /**
     * Find a user by email or any Indian phone format (+91, 91, 0, 10-digit).
     */
    private function findUserByIdentifier(string $identifier, ?UserRole $role = null, bool $withTrashed = false): ?User
    {
        $input = trim($identifier);
        if ($input === '') {
            return null;
        }

        $cleanPhone = $this->normalizeIndianPhone($input);
        $isEmail = filter_var($input, FILTER_VALIDATE_EMAIL) !== false;

        $query = $withTrashed ? User::withTrashed() : User::query();
        if ($role !== null) {
            $query->where('role', $role);
        }

        return $query->where(function ($q) use ($isEmail, $input, $cleanPhone): void {
            if ($isEmail) {
                $q->whereRaw('LOWER(email) = ?', [strtolower($input)]);
            } else {
                $q->where('email', $input);
            }

            if ($cleanPhone !== null) {
                $q->orWhere('phone', $cleanPhone)
                    ->orWhere('phone', '91' . $cleanPhone)
                    ->orWhere('phone', '+91' . $cleanPhone)
                    ->orWhere('phone', '0' . $cleanPhone);
            } else {
                $q->orWhere('phone', $input);
            }
        })->first();
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request): mixed
    {
        $isAdminRoute = $request->is('admin/*') || $request->routeIs('admin.*') || $request->has('admin');

        if ($isAdminRoute) {
            Auth::guard('admin')->logout();
            $request->session()->forget([
                'admin.last_activity_time',
                'admin.active_store_id',
                'admin_2fa_verified',
                '2fa_verified_at',
                'admin_unlock_method',
            ]);
            // If the active web session is also staff/admin, clear it on admin logout
            if (Auth::guard('web')->check() && Auth::guard('web')->user()?->isStaffOrAdmin()) {
                Auth::guard('web')->logout();
            }
            $targetUrl = route('admin.login');
        } else {
            Auth::guard('web')->logout();
            $targetUrl = route('home');
        }

        // Invalidate session if no guards remain authenticated; otherwise preserve other active guard session
        if (! Auth::guard('admin')->check() && ! Auth::guard('web')->check()) {
            $request->session()->invalidate();
        }
        $request->session()->regenerateToken();

        if ($request->header('X-Inertia')) {
            return \Inertia\Inertia::location($targetUrl);
        }

        return redirect($targetUrl)->with('success', 'You have been logged out successfully.');
    }

    /**
     * Log out only the customer ('web') guard so any open admin/staff session stays intact,
     * preserve the validated relative checkout URL in url.intended, and redirect to /login.
     */
    public function switchCustomerAccount(Request $request): RedirectResponse
    {
        $rawIntended = trim((string) ($request->input('intended') ?? $request->input('redirect_to') ?? ''));
        $safeIntended = (
            $rawIntended !== ''
            && str_starts_with($rawIntended, '/')
            && ! str_starts_with($rawIntended, '//')
            && ! str_contains($rawIntended, '\\')
            && ! str_starts_with($rawIntended, '/admin')
        ) ? $rawIntended : null;

        Auth::guard('web')->logout();

        if (! Auth::guard('admin')->check()) {
            $request->session()->invalidate();
        }
        $request->session()->regenerateToken();

        if ($safeIntended !== null) {
            $request->session()->put('url.intended', $safeIntended);
        }

        return redirect()
            ->route('login')
            ->with('status', 'Signed out. Sign in with another account to continue your booking.');
    }
}
