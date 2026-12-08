import React from 'react';
import { Link } from '@inertiajs/react';
import InstallAppPrompt from '@/Components/Common/InstallAppPrompt';
import StarIcon from '@mui/icons-material/Star';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import PhoneIcon from '@mui/icons-material/Phone';
import DirectionsIcon from '@mui/icons-material/Directions';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';

export default function FooterDesktop({
    activeBranch = null,
    branches = [],
    primaryPhone = '',
    primaryWhatsappDigits = '',
    siteSettings = {},
    compactMobileFooter = false,
    noFooterMargin = false,
}) {
    const branchList = Array.isArray(branches) && branches.length > 0 ? branches : (activeBranch ? [activeBranch] : []);
    const currentBranch = activeBranch || branchList[0] || {};
    const branchLabel = currentBranch.city || currentBranch.name || 'Coastal Karnataka';
    const branchDisplayHub = `${(currentBranch.name || branchLabel).replace(/\s*Hub$/i, '')} Hub`;
    const branchSlug = (currentBranch.slug || currentBranch.city || '').toLowerCase();
    const enabledServices = Array.isArray(currentBranch.enabled_services) && currentBranch.enabled_services.length > 0
        ? currentBranch.enabled_services
        : [
            { slug: 'bikes', label: 'Bike Rentals' },
            { slug: 'cabs', label: 'Cabs & Taxis' },
            { slug: 'boating', label: 'Backwater Boating' },
        ];

    const activeWhatsapp = (currentBranch.whatsapp_number || currentBranch.whatsapp || currentBranch.phone || primaryWhatsappDigits).replace(/\D/g, '');
    const googleReviewsUrl = siteSettings.google_maps_reviews_url || 'https://share.google/GoM4iOgiuUIa7ZfwV';
    const currentYear = new Date().getFullYear();

    return (
        <footer
            className={`${compactMobileFooter ? 'hidden md:block' : 'block'} deferred-section bg-slate-950 text-slate-300 border-t border-white/10 w-full ${noFooterMargin ? 'mt-0' : 'mt-12'} pb-[calc(96px+env(safe-area-inset-bottom,16px))] md:pb-10 pt-10`}
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Top Pre-Footer Conversion Banner */}
                <div className="mb-10 rounded-2xl border border-amber-500/25 bg-gradient-to-r from-slate-900 via-slate-900/95 to-teal-950/60 p-5 md:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                        <p className="m-0 text-xs font-extrabold uppercase tracking-wider text-amber-400">
                            Ready to Ride &amp; Explore?
                        </p>
                        <p className="m-0 mt-1 text-base md:text-lg font-extrabold text-white">
                            Planning a Coastal Karnataka Trip? Reserve your ride or activity in 30 seconds.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                        <Link
                            href={`/${branchSlug}/services/bikes`}
                            className="inline-flex items-center px-5 py-2.5 rounded-xl text-xs font-extrabold bg-amber-500 text-slate-950 no-underline hover:bg-amber-400 transition whitespace-nowrap"
                        >
                            Book in {branchDisplayHub} →
                        </Link>
                        <a
                            href={`https://wa.me/${activeWhatsapp}?text=${encodeURIComponent(`Hi GK WhizWheel ${branchDisplayHub}, I would like to book a ride or coastal experience.`)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white no-underline hover:bg-emerald-500 transition whitespace-nowrap"
                        >
                            <WhatsAppIcon sx={{ fontSize: 16 }} />
                            <span>Chat on WhatsApp</span>
                        </a>
                    </div>
                </div>

                {/* Main 4-Column Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 pb-10 border-b border-white/10">
                    {/* Col 1: Brand & Trust */}
                    <div className="lg:col-span-4 space-y-4">
                        <Link href="/" aria-label="G.K. WhizWheel Home" className="inline-block no-underline">
                            <img
                                src="/images/whizwheel-logo.png"
                                alt="G.K. WhizWheel"
                                className="h-20 w-auto object-contain block"
                            />
                        </Link>
                        <p className="m-0 text-sm text-slate-400 leading-relaxed max-w-sm">
                            Coastal Karnataka’s trusted mobility &amp; travel desk for self-drive scooters, AC cabs, Sharavathi backwater boating, Netrani scuba diving, and riverfront homestays.
                        </p>
                        <a
                            href={googleReviewsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs font-bold no-underline hover:bg-amber-500/20 transition"
                        >
                            <StarIcon sx={{ fontSize: 15, color: '#F59E0B' }} />
                            <span>4.9 ★ Google Rated (250+ Reviews)</span>
                        </a>
                        <div className="flex items-center gap-2.5 pt-1">
                            <a
                                href={`https://wa.me/${activeWhatsapp}`}
                                target="_blank"
                                rel="noreferrer"
                                aria-label="WhatsApp"
                                className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 no-underline hover:bg-emerald-500/25 transition"
                            >
                                <WhatsAppIcon sx={{ fontSize: 18 }} />
                            </a>
                            <a
                                href={`tel:${(currentBranch.phone || primaryPhone).replace(/\s+/g, '')}`}
                                aria-label="Call Hub"
                                className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/5 text-slate-200 border border-white/10 no-underline hover:bg-white/10 transition"
                            >
                                <PhoneIcon sx={{ fontSize: 18 }} />
                            </a>
                        </div>
                    </div>

                    {/* Col 2: Services at Active Branch */}
                    <div className="lg:col-span-2 space-y-3">
                        <h3 className="m-0 text-xs font-extrabold uppercase tracking-wider text-white">
                            Services at {branchDisplayHub}
                        </h3>
                        <ul className="m-0 p-0 list-none space-y-2.5">
                            {enabledServices.map((svc) => (
                                <li key={svc.slug}>
                                    <Link
                                        href={`/${branchSlug}/services/${svc.slug}`}
                                        className="text-sm text-slate-400 hover:text-amber-400 no-underline transition"
                                    >
                                        {svc.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Col 3: Quick Links & Legal */}
                    <div className="lg:col-span-2 space-y-5">
                        <div className="space-y-3">
                            <h3 className="m-0 text-xs font-extrabold uppercase tracking-wider text-white">
                                Quick Links
                            </h3>
                            <ul className="m-0 p-0 list-none space-y-2">
                                {[
                                    { label: 'Home', href: '/' },
                                    { label: 'About Us', href: '/about' },
                                    { label: 'Travel Guides', href: '/explore' },
                                    { label: 'My Bookings', href: '/account' },
                                    { label: 'Contact Us', href: '/contact' },
                                    { label: 'Staff Portal', href: '/staff/login' },
                                ].map((item) => (
                                    <li key={item.href}>
                                        <Link
                                            href={item.href}
                                            className="text-sm text-slate-400 hover:text-amber-400 no-underline transition"
                                        >
                                            {item.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="space-y-2.5 pt-2 border-t border-white/10">
                            <h3 className="m-0 text-xs font-extrabold uppercase tracking-wider text-white">
                                Legal &amp; Rider Policies
                            </h3>
                            <ul className="m-0 p-0 list-none space-y-2">
                                {[
                                    { label: 'Privacy Policy (DPDP)', href: '/privacy-policy' },
                                    { label: 'Terms & Conditions', href: '/terms-and-conditions' },
                                    { label: 'Refund & Cancellation', href: '/refund-policy' },
                                    { label: 'Rider Safety & KYC', href: '/rider-safety-kyc' },
                                    { label: 'Cookie Policy', href: '/cookie-policy' },
                                ].map((item) => (
                                    <li key={item.href}>
                                        <Link
                                            href={item.href}
                                            className="text-xs text-slate-400 hover:text-amber-400 no-underline transition"
                                        >
                                            {item.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>

                    {/* Col 4: Our Hubs (Dynamic branches.map) */}
                    <div className="lg:col-span-4 space-y-3">
                        <h3 className="m-0 text-xs font-extrabold uppercase tracking-wider text-white">
                            Our Coastal Hubs
                        </h3>
                        <div className="space-y-2.5">
                            {branchList.map((b) => {
                                const hubName = `${(b.name || b.city || '').replace(/\s*Hub$/i, '')} Hub`;
                                const hubAddress = [b.address_line, b.city, b.pincode].filter(Boolean).join(', ');
                                const hubPhone = b.phone || primaryPhone;
                                const hubMap = b.google_maps_url
                                    || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${hubName} ${hubAddress}`)}`;
                                return (
                                    <div
                                        key={b.id || b.slug}
                                        className="p-3 rounded-xl bg-slate-900/90 border border-white/10"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-extrabold text-white">{hubName}</span>
                                            <a
                                                href={hubMap}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex items-center gap-0.5 text-[11px] font-bold text-sky-400 no-underline hover:underline"
                                            >
                                                <DirectionsIcon sx={{ fontSize: 13 }} />
                                                <span>Directions ↗</span>
                                            </a>
                                        </div>
                                        {hubAddress && (
                                            <p className="m-0 mt-1 text-[11px] text-slate-400 line-clamp-1">
                                                {hubAddress}
                                            </p>
                                        )}
                                        <a
                                            href={`tel:${String(hubPhone).replace(/\s+/g, '')}`}
                                            className="inline-flex items-center gap-1 mt-1.5 text-xs font-bold text-emerald-400 no-underline hover:underline"
                                        >
                                            <PhoneIcon sx={{ fontSize: 13 }} />
                                            <span>{hubPhone}</span>
                                        </a>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Bottom Legal & Payment Trust Bar */}
                <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-2">
                        <span>© {currentYear} G.K. WhizWheel. All rights reserved.</span>
                        <Link href="/terms-and-conditions" className="text-slate-400 hover:text-amber-400 no-underline">
                            Terms &amp; Conditions
                        </Link>
                        <Link href="/privacy-policy" className="text-slate-400 hover:text-amber-400 no-underline">
                            Privacy Policy
                        </Link>
                        <Link href="/refund-policy" className="text-slate-400 hover:text-amber-400 no-underline">
                            Refund Policy
                        </Link>
                        <Link href="/rider-safety-kyc" className="text-slate-400 hover:text-amber-400 no-underline">
                            Rider KYC &amp; Safety
                        </Link>
                        <Link href="/cookie-policy" className="text-slate-400 hover:text-amber-400 no-underline">
                            Cookie Policy
                        </Link>
                        <button
                            type="button"
                            onClick={() => window.dispatchEvent(new CustomEvent('ww:open-cookie-settings'))}
                            className="text-slate-400 hover:text-amber-400 bg-transparent border-0 p-0 cursor-pointer text-xs"
                        >
                            Cookie Settings
                        </button>
                        <InstallAppPrompt variant="footer" />
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-emerald-400 font-bold text-[11px]">
                        <VerifiedUserIcon sx={{ fontSize: 14 }} />
                        <span>100% Secure UPI &amp; Card Payments</span>
                    </div>
                </div>
            </div>
        </footer>
    );
}
