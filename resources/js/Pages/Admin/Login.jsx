import React, { useState, useEffect } from 'react';
import { Head, useForm, Link, router } from '@inertiajs/react';
import { useColorMode } from '../../theme/ColorModeContext';
import { isPlatformBiometricAvailable, unlockWithStaffBiometric } from '../../utils/webauthn';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import LockPersonIcon from '@mui/icons-material/LockPerson';
import FingerprintIcon from '@mui/icons-material/Fingerprint';
import BackspaceOutlinedIcon from '@mui/icons-material/BackspaceOutlined';

export default function AdminLogin({ status = null, quickUnlock = null }) {
    const { mode, toggleColorMode } = useColorMode();
    const isDark = mode === 'dark';
    const [showPassword, setShowPassword] = useState(false);
    const [usePasswordFallback, setUsePasswordFallback] = useState(!quickUnlock);
    const [pin, setPin] = useState('');
    const [quickError, setQuickError] = useState('');
    const [quickLoading, setQuickLoading] = useState(false);
    const [biometricReady, setBiometricReady] = useState(false);

    useEffect(() => {
        if (!quickUnlock?.has_biometric) return;
        isPlatformBiometricAvailable().then(setBiometricReady).catch(() => setBiometricReady(false));
    }, [quickUnlock?.has_biometric]);

    const { data, setData, post, processing, errors } = useForm({
        login: '',
        password: '',
        remember: false,
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/admin/login');
    };

    const submitMpin = async (digits) => {
        setQuickError('');
        setQuickLoading(true);
        try {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
            const res = await fetch('/admin/quick-auth/mpin-login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': csrf,
                    Accept: 'application/json',
                },
                credentials: 'same-origin',
                body: JSON.stringify({ mpin: digits }),
            });
            const payload = await res.json();
            if (!res.ok) {
                setPin('');
                setQuickError(payload.message || 'Incorrect 4-digit MPIN.');
                return;
            }
            window.location.href = payload.redirect || '/admin/dashboard';
        } catch {
            setPin('');
            setQuickError('Network error. Please try again.');
        } finally {
            setQuickLoading(false);
        }
    };

    const handleDigitPress = (digit) => {
        if (quickLoading || pin.length >= 4) return;
        const next = `${pin}${digit}`;
        setPin(next);
        setQuickError('');
        if (next.length === 4) {
            submitMpin(next);
        }
    };

    const handleBiometricUnlock = async () => {
        setQuickError('');
        setQuickLoading(true);
        try {
            const payload = await unlockWithStaffBiometric();
            window.location.href = payload.redirect || '/admin/dashboard';
        } catch (err) {
            setQuickError(err?.message || 'Biometric unlock failed. Use your 4-digit MPIN.');
        } finally {
            setQuickLoading(false);
        }
    };

    const [deviceForgotten, setDeviceForgotten] = useState(false);

    const handleSwitchAccount = () => {
        setQuickError('');
        setPin('');
        setUsePasswordFallback(true);
    };

    const handleForgetDevice = async () => {
        try {
            const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
            await fetch('/admin/quick-auth/forget-device', {
                method: 'POST',
                headers: { 'X-CSRF-TOKEN': csrf, Accept: 'application/json' },
                credentials: 'same-origin',
            });
        } catch {
            // ignore network errors on cookie clear
        }
        setDeviceForgotten(true);
        setUsePasswordFallback(true);
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center py-8 px-4 sm:px-6 bg-slate-50 text-slate-900 dark:bg-[#070D19] dark:text-slate-100 relative overflow-x-hidden">
            <Head title="Staff & Admin Portal Login - G.K. WhizWheel Console" />

            {/* Subtle Radial Backdrop */}
            <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 -z-10"
                style={{
                    background: isDark
                        ? 'radial-gradient(circle at 50% 10%, rgba(245, 158, 11, 0.12) 0%, rgba(11, 19, 43, 0.95) 55%, #070D19 100%)'
                        : 'radial-gradient(circle at 50% 10%, rgba(245, 158, 11, 0.08) 0%, #FFFFFF 65%, #F1F5F9 100%)',
                }}
            />

            {/* Top Navigation Bar */}
            <div className="w-full max-w-[440px] flex items-center justify-between mb-5">
                <Link
                    href="/"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white/90 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 shadow-xs hover:border-amber-500 hover:text-amber-600 dark:hover:text-amber-400 transition"
                >
                    <ArrowBackIcon sx={{ fontSize: 16 }} />
                    <span>Back to Homepage</span>
                </Link>

                <button
                    type="button"
                    onClick={toggleColorMode}
                    aria-label={isDark ? 'Switch to Light mode' : 'Switch to Dark mode'}
                    title={isDark ? 'Switch to Light mode' : 'Switch to Dark mode'}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/90 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-amber-400 shadow-xs hover:border-amber-500 transition"
                >
                    {isDark ? <LightModeIcon sx={{ fontSize: 18 }} /> : <DarkModeIcon sx={{ fontSize: 18 }} />}
                </button>
            </div>

            {/* Admin Login Card */}
            <div className="max-w-[440px] w-full rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 backdrop-blur-xl p-6 sm:p-8">
                {/* Brand Header */}
                <div className="text-center mb-6">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 mb-3">
                        <LockPersonIcon sx={{ fontSize: 24 }} />
                    </div>

                    <div className="flex items-center justify-center gap-2 mb-1.5">
                        <Link
                            href="/"
                            className="text-2xl sm:text-[1.75rem] font-black tracking-tight text-slate-900 dark:text-white hover:opacity-90 transition"
                        >
                            G.K. <span className="text-amber-500">WhizWheel</span>
                        </Link>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold tracking-wider uppercase bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">
                            OPS CONSOLE
                        </span>
                    </div>

                    <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                        Operations &amp; Management Console
                    </h1>
                    <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 mt-1">
                        Authorized Staff, Store Managers &amp; HQ Administrators
                    </p>
                </div>

                {/* Status / Lockout / Validation Alerts */}
                {status && (
                    <div
                        role="status"
                        className="mb-4 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/50 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:text-emerald-200"
                    >
                        {status}
                    </div>
                )}

                {errors.login && (
                    <div
                        role="alert"
                        className="mb-4 rounded-xl border border-red-200 dark:border-red-800/60 bg-red-50 dark:bg-red-950/50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:text-red-200"
                    >
                        {errors.login}
                    </div>
                )}

                {quickError && (
                    <div
                        role="alert"
                        className="mb-4 rounded-xl border border-red-200 dark:border-red-800/60 bg-red-50 dark:bg-red-950/50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:text-red-200"
                    >
                        {quickError}
                    </div>
                )}

                {quickUnlock && !deviceForgotten && !usePasswordFallback ? (
                    <div className="space-y-4">
                        {/* Remembered Staff Identity */}
                        <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80">
                            <div className="w-11 h-11 rounded-full bg-amber-500 text-slate-950 font-black text-base flex items-center justify-center shrink-0">
                                {(quickUnlock.name || 'S').charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">{quickUnlock.name}</p>
                                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                                    {quickUnlock.role_label}
                                </p>
                            </div>
                        </div>

                        {/* Biometric Face ID / Fingerprint CTA */}
                        {quickUnlock.has_biometric && biometricReady && (
                            <button
                                type="button"
                                disabled={quickLoading}
                                onClick={handleBiometricUnlock}
                                className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-blue-600/25 transition cursor-pointer disabled:opacity-60"
                            >
                                <FingerprintIcon sx={{ fontSize: 22 }} />
                                <span>Unlock with Fingerprint / Face ID</span>
                            </button>
                        )}

                        {/* 4-Digit MPIN Keypad */}
                        {quickUnlock.has_mpin && (
                            <div className="pt-1">
                                <p className="text-center text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
                                    Enter 4-Digit Quick MPIN
                                </p>
                                <div className="flex items-center justify-center gap-3.5 mb-4">
                                    {[0, 1, 2, 3].map((idx) => (
                                        <span
                                            key={idx}
                                            className={`w-4 h-4 rounded-full border-2 transition-all ${
                                                pin.length > idx
                                                    ? 'bg-amber-500 border-amber-500 scale-110'
                                                    : 'border-slate-300 dark:border-slate-600 bg-transparent'
                                            }`}
                                        />
                                    ))}
                                </div>

                                <div className="grid grid-cols-3 gap-2.5 max-w-[280px] mx-auto">
                                    {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                                        <button
                                            key={d}
                                            type="button"
                                            disabled={quickLoading}
                                            onClick={() => handleDigitPress(d)}
                                            className="h-12 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 text-lg font-extrabold text-slate-900 dark:text-white transition cursor-pointer disabled:opacity-50"
                                        >
                                            {d}
                                        </button>
                                    ))}
                                    <button
                                        type="button"
                                        disabled={quickLoading || pin.length === 0}
                                        onClick={() => setPin('')}
                                        className="h-12 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition cursor-pointer disabled:opacity-40"
                                    >
                                        Clear
                                    </button>
                                    <button
                                        type="button"
                                        disabled={quickLoading}
                                        onClick={() => handleDigitPress('0')}
                                        className="h-12 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 text-lg font-extrabold text-slate-900 dark:text-white transition cursor-pointer disabled:opacity-50"
                                    >
                                        0
                                    </button>
                                    <button
                                        type="button"
                                        aria-label="Backspace"
                                        disabled={quickLoading || pin.length === 0}
                                        onClick={() => setPin((p) => p.slice(0, -1))}
                                        className="h-12 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 flex items-center justify-center transition cursor-pointer disabled:opacity-40"
                                    >
                                        <BackspaceOutlinedIcon sx={{ fontSize: 20 }} />
                                    </button>
                                </div>
                            </div>
                        )}

                        <div className="pt-2 flex flex-col items-center gap-1.5 text-center">
                            <button
                                type="button"
                                onClick={handleSwitchAccount}
                                className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                            >
                                Switch Account / Enter Phone or Email
                            </button>
                            <button
                                type="button"
                                onClick={handleForgetDevice}
                                className="text-[11px] font-medium text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition cursor-pointer"
                            >
                                Remove saved device enrollment
                            </button>
                        </div>
                    </div>
                ) : (
                /* Login Form */
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                    <div>
                        <label
                            htmlFor="login"
                            className="block text-xs font-semibold tracking-wide text-slate-700 dark:text-slate-300 mb-1.5"
                        >
                            Email or Mobile Number
                        </label>
                        <div
                            className={`flex items-center gap-2.5 px-3.5 h-11 rounded-xl border bg-white dark:bg-slate-900/90 focus-within:border-amber-500 focus-within:ring-2 focus-within:ring-amber-500/20 transition ${
                                errors.login
                                    ? 'border-red-500 dark:border-red-500'
                                    : 'border-slate-300 dark:border-slate-700'
                            }`}
                        >
                            <EmailOutlinedIcon
                                sx={{ fontSize: 18 }}
                                className="text-slate-400 dark:text-slate-500 shrink-0"
                            />
                            <input
                                id="login"
                                name="login"
                                type="text"
                                required
                                autoFocus
                                autoComplete="username"
                                placeholder="Enter your registered email or phone"
                                value={data.login}
                                onChange={(e) => setData('login', e.target.value)}
                                className="flex-1 min-w-0 h-full bg-transparent border-0 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-0"
                            />
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="password"
                            className="block text-xs font-semibold tracking-wide text-slate-700 dark:text-slate-300 mb-1.5"
                        >
                            Password
                        </label>
                        <div
                            className={`flex items-center gap-2.5 px-3.5 h-11 rounded-xl border bg-white dark:bg-slate-900/90 focus-within:border-amber-500 focus-within:ring-2 focus-within:ring-amber-500/20 transition ${
                                errors.password
                                    ? 'border-red-500 dark:border-red-500'
                                    : 'border-slate-300 dark:border-slate-700'
                            }`}
                        >
                            <LockOutlinedIcon
                                sx={{ fontSize: 18 }}
                                className="text-slate-400 dark:text-slate-500 shrink-0"
                            />
                            <input
                                id="password"
                                name="password"
                                type={showPassword ? 'text' : 'password'}
                                required
                                autoComplete="current-password"
                                placeholder="••••••••••••"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                className="flex-1 min-w-0 h-full bg-transparent border-0 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-0"
                            />
                            <button
                                type="button"
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                onClick={() => setShowPassword((prev) => !prev)}
                                className="inline-flex items-center justify-center p-1 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition shrink-0"
                            >
                                {showPassword ? (
                                    <VisibilityOffOutlinedIcon sx={{ fontSize: 18 }} />
                                ) : (
                                    <VisibilityOutlinedIcon sx={{ fontSize: 18 }} />
                                )}
                            </button>
                        </div>
                        {errors.password && (
                            <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                                {errors.password}
                            </p>
                        )}
                    </div>

                    <div className="flex items-center justify-between pt-0.5">
                        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={data.remember}
                                onChange={(e) => setData('remember', e.target.checked)}
                                className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-amber-500 focus:ring-amber-500/30 accent-amber-500"
                            />
                            <span className="text-xs sm:text-[13px] font-medium text-slate-700 dark:text-slate-300">
                                Remember workstation
                            </span>
                        </label>
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full h-11 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 disabled:cursor-not-allowed text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-amber-500/20 transition"
                    >
                        {processing ? (
                            <>
                                <span
                                    aria-hidden="true"
                                    className="w-4 h-4 rounded-full border-2 border-slate-950/30 border-t-slate-950 animate-spin"
                                />
                                <span>Signing in...</span>
                            </>
                        ) : (
                            <>
                                <ShieldOutlinedIcon sx={{ fontSize: 18 }} />
                                <span>Sign In to Console</span>
                            </>
                        )}
                    </button>

                    {quickUnlock && !deviceForgotten && (
                        <div className="pt-1 text-center">
                            <button
                                type="button"
                                onClick={() => {
                                    setQuickError('');
                                    setUsePasswordFallback(false);
                                }}
                                className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                            >
                                ← Back to Quick Unlock ({quickUnlock.name})
                            </button>
                        </div>
                    )}
                </form>
                )}

                {/* Security Audit Notice */}
                <div className="mt-6 p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/60 text-center">
                    <div className="flex items-center justify-center gap-1.5 mb-1">
                        <ShieldOutlinedIcon sx={{ fontSize: 14 }} className="text-slate-600 dark:text-slate-300" />
                        <span className="text-[11px] font-bold tracking-wider uppercase text-slate-700 dark:text-slate-300">
                            Secure Operational Environment
                        </span>
                    </div>
                    <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                        Access is restricted to authorized personnel. All sign-in attempts, administrative actions, and IP addresses are audited for security.
                    </p>
                </div>

                {/* Customer Sign In Link */}
                <div className="text-center mt-5">
                    <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-400">
                        Looking for customer rentals?{' '}
                        <Link
                            href="/login"
                            className="font-bold text-amber-600 dark:text-amber-400 hover:underline"
                        >
                            Customer Sign In →
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
