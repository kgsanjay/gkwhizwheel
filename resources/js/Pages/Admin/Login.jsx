import React, { useState } from 'react';
import { Head, useForm, Link } from '@inertiajs/react';
import { useColorMode } from '../../theme/ColorModeContext';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import LockPersonIcon from '@mui/icons-material/LockPerson';

export default function AdminLogin({ status = null }) {
    const { mode, toggleColorMode } = useColorMode();
    const isDark = mode === 'dark';
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        login: '',
        password: '',
        remember: false,
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/admin/login');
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

                {/* Login Form */}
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
                </form>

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
