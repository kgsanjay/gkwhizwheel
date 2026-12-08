import React from 'react';
import { Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import PageHead from '@/Components/SEO/PageHead';
import { useColorMode } from '@/theme/ColorModeContext';
import PrintIcon from '@mui/icons-material/Print';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';

const LEGAL_NAV = [
    { href: '/privacy-policy', label: 'Privacy Policy (DPDP)' },
    { href: '/terms-and-conditions', label: 'Terms & Conditions' },
    { href: '/refund-policy', label: 'Cancellation & Refunds' },
    { href: '/rider-safety-kyc', label: 'Rider KYC & Safety' },
    { href: '/cookie-policy', label: 'Cookie Policy' },
];

export function LegalSection({ id, title, children }) {
    return (
        <section
            id={id}
            className="scroll-mt-24 rounded-2xl p-5 md:p-7 border border-slate-200 dark:border-white/10 bg-white dark:bg-[#131D2F] shadow-xs space-y-3"
        >
            <h2 className="m-0 text-lg md:text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
                {title}
            </h2>
            <div className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 space-y-2.5">
                {children}
            </div>
        </section>
    );
}

export default function LegalPageLayout({
    title,
    seoTitle,
    seoDescription,
    eyebrow = 'Legal & Compliance',
    subtitle,
    lastUpdated = 'December 2026',
    currentPath = '',
    sections = [],
    children,
}) {
    const { mode } = useColorMode();
    const isDark = mode === 'dark';

    return (
        <AppLayout>
            <PageHead
                title={seoTitle || `${title} | G.K. WhizWheel`}
                description={seoDescription || subtitle}
            />

            <div className={`min-h-screen py-8 md:py-12 px-4 sm:px-6 ${isDark ? 'bg-[#0B1120] text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
                <div className="max-w-6xl mx-auto">
                    {/* Header Card */}
                    <div className={`rounded-3xl p-6 md:p-8 mb-6 border ${isDark ? 'bg-[#131D2F] border-white/10' : 'bg-white border-slate-200 shadow-sm'}`}>
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/25">
                                <VerifiedUserIcon sx={{ fontSize: 14 }} />
                                {eyebrow}
                            </span>
                            <div className="flex items-center gap-2 print:hidden">
                                <span className={`px-3 py-1 rounded-full text-xs font-semibold tabular-nums ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
                                    Last Updated: {lastUpdated}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => window.print()}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition ${
                                        isDark
                                            ? 'bg-slate-800 border-white/15 text-slate-200 hover:bg-slate-700'
                                            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                                    }`}
                                >
                                    <PrintIcon sx={{ fontSize: 15 }} />
                                    <span>Print / PDF</span>
                                </button>
                            </div>
                        </div>

                        <h1 className="m-0 text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight">
                            {title}
                        </h1>
                        {subtitle && (
                            <p className={`m-0 mt-2.5 text-sm md:text-base max-w-3xl leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                {subtitle}
                            </p>
                        )}

                        {/* Mobile Section Jump Links */}
                        {sections.length > 0 && (
                            <div className="mt-4 lg:hidden flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 print:hidden">
                                {sections.map((sec) => (
                                    <a
                                        key={sec.id}
                                        href={`#${sec.id}`}
                                        className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold no-underline border ${
                                            isDark
                                                ? 'bg-slate-800/80 border-white/10 text-slate-200'
                                                : 'bg-slate-100 border-slate-200 text-slate-700'
                                        }`}
                                    >
                                        {sec.label}
                                    </a>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* 12-Col Body: Sticky TOC + Content */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        <aside className="hidden lg:block lg:col-span-3 sticky top-24 space-y-4 print:hidden">
                            {sections.length > 0 && (
                                <div className={`rounded-2xl p-4 border ${isDark ? 'bg-[#131D2F] border-white/10' : 'bg-white border-slate-200'}`}>
                                    <p className="m-0 mb-2.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                                        On This Page
                                    </p>
                                    <nav aria-label="Section table of contents" className="space-y-1">
                                        {sections.map((sec) => (
                                            <a
                                                key={sec.id}
                                                href={`#${sec.id}`}
                                                className={`block px-2.5 py-1.5 rounded-lg text-xs font-semibold no-underline transition ${
                                                    isDark
                                                        ? 'text-slate-300 hover:bg-white/5 hover:text-amber-300'
                                                        : 'text-slate-600 hover:bg-slate-100 hover:text-teal-700'
                                                }`}
                                            >
                                                {sec.label}
                                            </a>
                                        ))}
                                    </nav>
                                </div>
                            )}

                            <div className={`rounded-2xl p-4 border ${isDark ? 'bg-[#131D2F] border-white/10' : 'bg-white border-slate-200'}`}>
                                <p className="m-0 mb-2.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Legal &amp; Rider Policies
                                </p>
                                <nav aria-label="Legal documents" className="space-y-1">
                                    {LEGAL_NAV.map((item) => {
                                        const active = currentPath === item.href;
                                        return (
                                            <Link
                                                key={item.href}
                                                href={item.href}
                                                className={`block px-2.5 py-1.5 rounded-lg text-xs font-semibold no-underline transition ${
                                                    active
                                                        ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300 font-bold'
                                                        : isDark
                                                            ? 'text-slate-300 hover:bg-white/5'
                                                            : 'text-slate-600 hover:bg-slate-100'
                                                }`}
                                            >
                                                {item.label}
                                            </Link>
                                        );
                                    })}
                                </nav>
                            </div>
                        </aside>

                        <main className="lg:col-span-9 space-y-5">
                            {children}
                        </main>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
