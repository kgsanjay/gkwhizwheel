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
            className={`${compactMobileFooter ? 'hidden md:block' : 'block'} deferred-section bg-[#0B3B36] text-emerald-50 rounded-t-[28px] w-full ${noFooterMargin ? 'mt-0' : 'mt-12'} pt-10 pb-24 md:pb-8`}
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Top Row: Brand Lockup & Quick Action Pills */}
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 pb-8">
                    <div className="flex items-start gap-3.5 max-w-xl">
                        <Link href="/" prefetch cacheFor="30s" aria-label="G.K. WhizWheel Home" className="shrink-0">
                            <img
                                src="/images/icons/icon-192x192.webp"
                                alt="G.K. WhizWheel"
                                className="w-11 h-11 rounded-full object-contain"
                            />
                        </Link>
                        <div>
                            <Link
                                href="/"
                                prefetch
                                cacheFor="30s"
                                className="text-xl font-bold text-white tracking-tight no-underline block"
                                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                            >
                                G.K. WhizWheel
                            </Link>
                            <p className="m-0 mt-1 text-sm text-emerald-100/80 leading-relaxed">
                                Self-drive scooters, AC cabs, riverfront homestays &amp; Sharavathi boating across Honnavar &amp; Murudeshwar.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <a
                            href={googleReviewsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/15 border border-white/10 rounded-full px-4 py-2 text-xs font-medium text-white no-underline transition"
                        >
                            <StarIcon sx={{ fontSize: 15, color: '#FBBF24' }} />
                            <span>★ 4.9 Google Rated</span>
                        </a>
                        <a
                            href={`https://wa.me/${activeWhatsapp}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/15 border border-white/10 rounded-full px-4 py-2 text-xs font-medium text-white no-underline transition"
                        >
                            <WhatsAppIcon sx={{ fontSize: 15, color: '#6EE7B7' }} />
                            <span>WhatsApp Hub</span>
                        </a>
                        <Link
                            href="/track-booking"
                            prefetch
                            cacheFor="30s"
                            className="inline-flex items-center gap-1.5 bg-white/10 hover:bg-white/15 border border-white/10 rounded-full px-4 py-2 text-xs font-medium text-white no-underline transition"
                        >
                            <ConfirmationNumberOutlinedIcon sx={{ fontSize: 15, color: '#FDE68A' }} />
                            <span>Track My Pass</span>
                        </Link>
                    </div>
                </div>

                {/* Middle Row: Horizontal Navigation & Legal Strip */}
                <div className="border-y border-white/10 py-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-5 gap-y-2">
                        {navLinks.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                prefetch
                                cacheFor="30s"
                                className="text-xs font-medium text-emerald-100/85 hover:text-white no-underline transition whitespace-nowrap"
                            >
                                {item.label}
                            </Link>
                        ))}
                    </nav>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        {legalLinks.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className="text-xs text-emerald-200/75 hover:text-white no-underline transition whitespace-nowrap"
                            >
                                {item.label}
                            </Link>
                        ))}
                        <button
                            type="button"
                            onClick={() => window.dispatchEvent(new CustomEvent('ww:open-cookie-settings'))}
                            className="text-xs text-emerald-200/75 hover:text-white bg-transparent border-0 p-0 cursor-pointer transition whitespace-nowrap"
                        >
                            Cookie Settings
                        </button>
                    </div>
                </div>

                {/* Bottom Row: Copyright & Payment Trust Line */}
                <div className="pt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-200/70 md:pr-16">
                    <span>© {currentYear} G.K. WhizWheel · Honnavar &amp; Murudeshwar, Karnataka</span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-emerald-100/85">
                        <VerifiedUserIcon sx={{ fontSize: 14, color: '#6EE7B7' }} />
                        <span>PhonePe UPI &amp; Cards Secured · GST SAC 997311</span>
                    </span>
                </div>
            </div>
        </footer>
    );
}
