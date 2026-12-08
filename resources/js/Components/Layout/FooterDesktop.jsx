import React from 'react';
import { Link } from '@inertiajs/react';
import StarIcon from '@mui/icons-material/Star';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import ConfirmationNumberOutlinedIcon from '@mui/icons-material/ConfirmationNumberOutlined';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';

export default function FooterDesktop({
    activeBranch = null,
    branches = [],
    primaryWhatsappDigits = '',
    siteSettings = {},
    compactMobileFooter = false,
    noFooterMargin = false,
}) {
    const branchList = Array.isArray(branches) && branches.length > 0 ? branches : (activeBranch ? [activeBranch] : []);
    const currentBranch = activeBranch || branchList[0] || {};
    const branchSlug = (currentBranch.slug || currentBranch.city || 'honnavar').toLowerCase();
    const activeWhatsapp = (currentBranch.whatsapp_number || currentBranch.whatsapp || currentBranch.phone || primaryWhatsappDigits).replace(/\D/g, '');
    const googleReviewsUrl = siteSettings.google_maps_reviews_url || 'https://share.google/GoM4iOgiuUIa7ZfwV';
    const currentYear = new Date().getFullYear();

    const navLinks = [
        { label: 'Home', href: '/' },
        { label: 'Bikes', href: `/${branchSlug}/services/bikes` },
        { label: 'Cabs & Taxis', href: `/${branchSlug}/services/cabs` },
        { label: 'Homestays', href: `/${branchSlug}/services/homestays` },
        { label: 'Backwater Boating', href: `/${branchSlug}/services/boating` },
        { label: 'Local Guides', href: `/${branchSlug}/services/guides` },
        { label: 'About', href: '/about' },
        { label: 'Contact', href: '/contact' },
        { label: 'Staff OPS', href: '/admin/login' },
    ];

    const legalLinks = [
        { label: 'Privacy (DPDP)', href: '/privacy-policy' },
        { label: 'Terms', href: '/terms-and-conditions' },
        { label: 'Refunds', href: '/refund-policy' },
        { label: 'Rider KYC', href: '/rider-safety-kyc' },
        { label: 'Cookies', href: '/cookie-policy' },
    ];

    return (
        <footer
            className={`${compactMobileFooter ? 'hidden md:block' : 'block'} deferred-section bg-[#071E22] text-slate-200 border-t border-teal-500/20 w-full ${noFooterMargin ? 'mt-0' : 'mt-12'} pt-9 pb-24 md:pb-8`}
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Row 1: Brand Logo & Quick Trust/Action Bar */}
                <div className="pb-7 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
                    <div className="space-y-2 max-w-xl">
                        <Link href="/" prefetch cacheFor="30s" aria-label="G.K. WhizWheel Home" className="inline-block no-underline">
                            <img
                                src="/images/whizwheel-logo.webp"
                                alt="G.K. WhizWheel"
                                className="h-11 md:h-12 w-auto object-contain block"
                            />
                        </Link>
                        <p className="m-0 text-sm text-slate-300/90 leading-relaxed">
                            Self-drive scooters, AC cabs, riverfront homestays &amp; Sharavathi boating in Honnavar &amp; Murudeshwar.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <a
                            href={googleReviewsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 rounded-full px-4 py-2 text-xs font-medium text-white no-underline transition"
                        >
                            <StarIcon sx={{ fontSize: 15, color: '#FACC15' }} />
                            <span>★ 4.9 Google Rated</span>
                        </a>
                        <Link
                            href="/track-booking"
                            prefetch
                            cacheFor="30s"
                            className="inline-flex items-center gap-1.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 rounded-full px-4 py-2 text-xs font-medium text-white no-underline transition"
                        >
                            <ConfirmationNumberOutlinedIcon sx={{ fontSize: 15, color: '#FACC15' }} />
                            <span>Track My Pass</span>
                        </Link>
                        <a
                            href={`https://wa.me/${activeWhatsapp}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 rounded-full px-4 py-2 text-xs font-medium text-white no-underline transition"
                        >
                            <WhatsAppIcon sx={{ fontSize: 15, color: '#14B8A6' }} />
                            <span>WhatsApp Hub</span>
                        </a>
                    </div>
                </div>

                {/* Row 2: Single-Line Navigation & Legal Links */}
                <div className="border-y border-white/10 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 text-xs">
                    <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-slate-300">
                        {navLinks.map((item, idx) => (
                            <React.Fragment key={item.href}>
                                {idx > 0 && <span aria-hidden="true" className="text-slate-600">·</span>}
                                <Link
                                    href={item.href}
                                    prefetch
                                    cacheFor="30s"
                                    className="text-slate-300 hover:text-[#14B8A6] no-underline transition whitespace-nowrap"
                                >
                                    {item.label}
                                </Link>
                            </React.Fragment>
                        ))}
                    </nav>

                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-slate-400">
                        {legalLinks.map((item, idx) => (
                            <React.Fragment key={item.href}>
                                {idx > 0 && <span aria-hidden="true" className="text-slate-600">·</span>}
                                <Link
                                    href={item.href}
                                    className="text-slate-400 hover:text-[#14B8A6] no-underline transition whitespace-nowrap"
                                >
                                    {item.label}
                                </Link>
                            </React.Fragment>
                        ))}
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <button
                            type="button"
                            onClick={() => window.dispatchEvent(new CustomEvent('ww:open-cookie-settings'))}
                            className="text-slate-400 hover:text-[#14B8A6] bg-transparent border-0 p-0 cursor-pointer text-xs transition whitespace-nowrap"
                        >
                            Cookie Settings
                        </button>
                    </div>
                </div>

                {/* Row 3: Crisp Copyright & Payment Line */}
                <div className="pt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400 md:pr-16">
                    <span>© {currentYear} G.K. WhizWheel · Honnavar &amp; Murudeshwar, Karnataka</span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-300">
                        <VerifiedUserIcon sx={{ fontSize: 14, color: '#14B8A6' }} />
                        <span>PhonePe UPI &amp; Cards Secured · GST SAC 997311</span>
                    </span>
                </div>
            </div>
        </footer>
    );
}
