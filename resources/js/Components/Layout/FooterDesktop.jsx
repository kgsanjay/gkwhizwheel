import React from 'react';
import { Link } from '@inertiajs/react';
import StarIcon from '@mui/icons-material/Star';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import PhoneIcon from '@mui/icons-material/Phone';
import DirectionsIcon from '@mui/icons-material/Directions';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import InstagramIcon from '@mui/icons-material/Instagram';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';

function formatIndianPhone(raw) {
    const digits = String(raw || '').replace(/\D/g, '');
    const ten = digits.length >= 10 ? digits.slice(-10) : digits;
    if (ten.length === 10) {
        return `+91 ${ten.slice(0, 5)} ${ten.slice(5)}`;
    }
    return raw || '';
}

function formatCleanAddress(branch) {
    const line = String(branch?.address_line || '').trim();
    const city = String(branch?.city || '').trim();
    const state = String(branch?.state || '').trim();
    const pincode = String(branch?.pincode || '').trim();

    const norm = (s) => s.toLowerCase().replace(/murdeshwar/g, 'murudeshwar');
    const parts = [line];
    if (city && !norm(line).includes(norm(city))) {
        parts.push(city);
    }
    if (state && !norm(line).includes(norm(state))) {
        parts.push(state);
    }
    const joined = parts.filter(Boolean).join(', ');
    if (pincode && !joined.includes(pincode)) {
        return `${joined} ${pincode}`;
    }
    return joined;
}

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
    const branchSlug = (currentBranch.slug || currentBranch.city || 'honnavar').toLowerCase();

    const serviceLinks = [
        { slug: 'bikes', label: 'Bike Rentals' },
        { slug: 'cabs', label: 'Cabs & Taxis' },
        { slug: 'homestays', label: 'Homestays' },
        { slug: 'boating', label: 'Backwater Boating' },
        { slug: 'guides', label: 'Local Guides' },
    ];

    const exploreLinks = [
        { label: 'Home', href: '/' },
        { label: 'About Us', href: '/about' },
        { label: 'Travel Guides', href: '/explore' },
        { label: 'My Pass / Track Booking', href: '/track-booking' },
        { label: 'Contact Us', href: '/contact' },
        { label: 'Staff OPS Portal', href: '/admin/login' },
    ];

    const legalLinks = [
        { label: 'Privacy', href: '/privacy-policy' },
        { label: 'Terms', href: '/terms-and-conditions' },
        { label: 'Refunds', href: '/refund-policy' },
        { label: 'Rider KYC', href: '/rider-safety-kyc' },
        { label: 'Cookies', href: '/cookie-policy' },
    ];

    const activeWhatsapp = (currentBranch.whatsapp_number || currentBranch.whatsapp || currentBranch.phone || primaryWhatsappDigits).replace(/\D/g, '');
    const activePhoneRaw = currentBranch.phone || primaryPhone;
    const activeMapsUrl = currentBranch.maps_url || currentBranch.google_maps_url || 'https://share.google/GoM4iOgiuUIa7ZfwV';
    const googleReviewsUrl = siteSettings.google_maps_reviews_url || 'https://share.google/GoM4iOgiuUIa7ZfwV';
    const instagramUrl = siteSettings.instagram_url || 'https://www.instagram.com/gkwhizwheel/';
    const currentYear = new Date().getFullYear();

    return (
        <footer
            className={`${compactMobileFooter ? 'hidden md:block' : 'block'} relative overflow-hidden deferred-section bg-[#090E1A] text-slate-300 border-t border-white/10 w-full ${noFooterMargin ? 'mt-0' : 'mt-12'} pt-12 pb-24 md:pb-0`}
        >
            {/* Subtle Coastal Teal / Amber Ambient Glow */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 left-1/4 w-[520px] h-[260px] rounded-full bg-teal-500/10 blur-[120px]"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 right-1/5 w-[420px] h-[220px] rounded-full bg-amber-500/10 blur-[120px]"
            />

            <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Elevated Pre-Footer Conversion Card */}
                <div className="mb-12 rounded-2xl bg-gradient-to-r from-slate-900/95 via-slate-900/90 to-slate-800/90 border border-white/10 backdrop-blur-md p-6 md:p-8 shadow-2xl flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                    <div className="space-y-2.5">
                        <p className="m-0 text-[11px] font-extrabold uppercase tracking-[0.16em] text-amber-400">
                            READY TO RIDE &amp; EXPLORE?
                        </p>
                        <h2
                            className="m-0 text-xl md:text-2xl font-extrabold text-white tracking-tight max-w-2xl"
                            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                        >
                            Planning a Coastal Karnataka Trip? Reserve your ride or activity in 30 seconds.
                        </h2>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-slate-300">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                            <span>Open 24/7 · Instant QR Pass · ₹0 Security Deposit</span>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                        <Link
                            href={`/${branchSlug}/services/bikes`}
                            prefetch
                            cacheFor="30s"
                            className="inline-flex items-center justify-center px-6 py-3 rounded-full text-sm font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 no-underline shadow-lg shadow-amber-500/20 active:scale-[0.97] transition-all whitespace-nowrap"
                        >
                            Book in {branchDisplayHub} →
                        </Link>
                        <a
                            href={`https://wa.me/${activeWhatsapp}?text=${encodeURIComponent(`Hi GK WhizWheel ${branchDisplayHub}, I would like to book a ride or coastal experience.`)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-sm font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 no-underline active:scale-[0.97] transition-all whitespace-nowrap"
                        >
                            <WhatsAppIcon sx={{ fontSize: 18 }} />
                            <span>Chat on WhatsApp</span>
                        </a>
                    </div>
                </div>

                {/* Balanced 12-Column Editorial Grid (4 : 2 : 2 : 4) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-10 border-b border-white/10">
                    {/* Col 1 (4 cols): Brand Identity & Verified Trust */}
                    <div className="lg:col-span-4 space-y-4">
                        <Link href="/" prefetch cacheFor="30s" aria-label="G.K. WhizWheel Home" className="inline-flex items-center gap-3 no-underline">
                            <img
                                src="/images/icons/icon-192x192.webp"
                                alt="G.K. WhizWheel"
                                className="w-9 h-9 rounded-full object-contain shrink-0"
                            />
                            <div className="flex flex-col leading-tight">
                                <span
                                    className="text-lg font-extrabold text-white tracking-tight"
                                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                                >
                                    G.K. WhizWheel
                                </span>
                                <span className="text-[11px] font-medium text-[#94A3B8]">
                                    Coastal Mobility &amp; Stays
                                </span>
                            </div>
                        </Link>
                        <p className="m-0 text-sm text-slate-400 leading-relaxed max-w-sm">
                            Coastal Karnataka&apos;s trusted mobility &amp; travel desk for self-drive scooters, AC cabs, Sharavathi backwater boating, Netrani scuba diving, and riverfront homestays.
                        </p>
                        <div>
                            <a
                                href={googleReviewsUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-sm text-amber-300 text-xs font-semibold no-underline hover:bg-white/10 transition"
                            >
                                <StarIcon sx={{ fontSize: 15, color: '#FBBF24' }} />
                                <span>★ 4.9 · Google Verified (250+ Reviews)</span>
                            </a>
                        </div>
                        <div className="flex items-center gap-2.5 pt-1">
                            <a
                                href={`https://wa.me/${activeWhatsapp}`}
                                target="_blank"
                                rel="noreferrer"
                                aria-label="WhatsApp"
                                className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 no-underline hover:bg-emerald-500/25 active:scale-[0.97] transition"
                            >
                                <WhatsAppIcon sx={{ fontSize: 20 }} />
                            </a>
                            <a
                                href={`tel:${String(activePhoneRaw).replace(/\s+/g, '')}`}
                                aria-label="Call Hub"
                                className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-white/5 text-slate-200 border border-white/10 no-underline hover:bg-white/15 active:scale-[0.97] transition"
                            >
                                <PhoneIcon sx={{ fontSize: 20 }} />
                            </a>
                            <a
                                href={instagramUrl}
                                target="_blank"
                                rel="noreferrer"
                                aria-label="Instagram"
                                className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-white/5 text-slate-200 border border-white/10 no-underline hover:bg-white/15 active:scale-[0.97] transition"
                            >
                                <InstagramIcon sx={{ fontSize: 20 }} />
                            </a>
                            <a
                                href={activeMapsUrl}
                                target="_blank"
                                rel="noreferrer"
                                aria-label="Google Maps"
                                className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-white/5 text-slate-200 border border-white/10 no-underline hover:bg-white/15 active:scale-[0.97] transition"
                            >
                                <LocationOnOutlinedIcon sx={{ fontSize: 20 }} />
                            </a>
                        </div>
                    </div>

                    {/* Col 2 & 3 (2 + 2 cols on desktop, 2-col grid on mobile) */}
                    <div className="lg:col-span-4 grid grid-cols-2 gap-8">
                        <div className="space-y-3.5">
                            <h3 className="m-0 text-xs font-extrabold uppercase tracking-[0.14em] text-white">
                                SERVICES
                            </h3>
                            <ul className="m-0 p-0 list-none space-y-2.5">
                                {serviceLinks.map((svc) => (
                                    <li key={svc.slug}>
                                        <Link
                                            href={`/${branchSlug}/services/${svc.slug}`}
                                            prefetch
                                            cacheFor="30s"
                                            className="inline-block text-sm text-slate-400 hover:text-white hover:translate-x-0.5 no-underline transition-all"
                                        >
                                            {svc.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="space-y-3.5">
                            <h3 className="m-0 text-xs font-extrabold uppercase tracking-[0.14em] text-white">
                                EXPLORE
                            </h3>
                            <ul className="m-0 p-0 list-none space-y-2.5">
                                {exploreLinks.map((item) => (
                                    <li key={item.href}>
                                        <Link
                                            href={item.href}
                                            prefetch
                                            cacheFor="30s"
                                            className="inline-block text-sm text-slate-400 hover:text-white hover:translate-x-0.5 no-underline transition-all"
                                        >
                                            {item.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>

                    {/* Col 4 (4 cols): Interactive Coastal Hub Cards */}
                    <div className="lg:col-span-4 space-y-3.5">
                        <h3 className="m-0 text-xs font-extrabold uppercase tracking-[0.14em] text-white">
                            OUR COASTAL HUBS
                        </h3>
                        <div className="space-y-3">
                            {branchList.map((b) => {
                                const hubName = `${(b.name || b.city || '').replace(/\s*Hub$/i, '')} Hub`;
                                const hubAddress = formatCleanAddress(b);
                                const hubPhoneRaw = b.phone || primaryPhone;
                                const hubPhoneFormatted = formatIndianPhone(hubPhoneRaw);
                                const hubMap = b.maps_url || b.google_maps_url
                                    || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${hubName} ${hubAddress}`)}`;

                                return (
                                    <div
                                        key={b.id || b.slug}
                                        className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 backdrop-blur-sm hover:border-white/20 transition"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-sm font-bold text-white">{hubName}</span>
                                            <a
                                                href={hubMap}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-400/25 text-[11px] font-semibold text-sky-300 no-underline hover:bg-sky-500/25 transition shrink-0"
                                            >
                                                <DirectionsIcon sx={{ fontSize: 13 }} />
                                                <span>Directions ↗</span>
                                            </a>
                                        </div>
                                        {hubAddress && (
                                            <p className="m-0 mt-1.5 text-xs text-slate-400 leading-relaxed">
                                                {hubAddress}
                                            </p>
                                        )}
                                        <a
                                            href={`tel:${String(hubPhoneRaw).replace(/\s+/g, '')}`}
                                            className="inline-flex items-center gap-1.5 mt-2 text-xs font-semibold text-emerald-400 no-underline hover:text-emerald-300 tabular-nums"
                                        >
                                            <PhoneIcon sx={{ fontSize: 13 }} />
                                            <span>{hubPhoneFormatted}</span>
                                        </a>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Single-Line Legal & Payment Sub-Footer Bar */}
                <div className="pt-5 pb-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400 md:pr-16">
                    <span className="text-slate-300 font-medium whitespace-nowrap">© {currentYear} G.K. WhizWheel</span>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        {legalLinks.map((item, idx) => (
                            <React.Fragment key={item.href}>
                                {idx > 0 && <span aria-hidden="true" className="text-slate-600">·</span>}
                                <Link
                                    href={item.href}
                                    className="text-slate-400 hover:text-white no-underline transition whitespace-nowrap"
                                >
                                    {item.label}
                                </Link>
                            </React.Fragment>
                        ))}
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <button
                            type="button"
                            onClick={() => window.dispatchEvent(new CustomEvent('ww:open-cookie-settings'))}
                            className="text-slate-400 hover:text-white bg-transparent border-0 p-0 cursor-pointer text-xs transition whitespace-nowrap"
                        >
                            Cookie Settings
                        </button>
                    </div>

                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-emerald-300 font-semibold text-[11px] shrink-0 whitespace-nowrap">
                        <VerifiedUserIcon sx={{ fontSize: 13 }} />
                        <span>UPI &amp; Card Secured · GST SAC 997311</span>
                    </div>
                </div>
            </div>

            {/* Subtle Architectural Wordmark Watermark (top 65% peeking at bottom edge) */}
            <div
                aria-hidden="true"
                className="pointer-events-none select-none w-full overflow-hidden text-center -mb-4"
            >
                <span
                    className="block text-[clamp(3.5rem,9.5vw,8.5rem)] font-extrabold tracking-tight leading-none text-white/[0.025] whitespace-nowrap"
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                >
                    G.K. WHIZWHEEL
                </span>
            </div>
        </footer>
    );
}
