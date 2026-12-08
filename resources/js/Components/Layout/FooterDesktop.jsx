import React from 'react';
import { Link } from '@inertiajs/react';
import StarIcon from '@mui/icons-material/Star';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import PhoneIcon from '@mui/icons-material/Phone';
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
    const branchSlug = (currentBranch.slug || currentBranch.city || 'honnavar').toLowerCase();

    const serviceLinks = [
        { slug: 'bikes', label: 'Bike Rentals' },
        { slug: 'cabs', label: 'Cabs & Taxis' },
        { slug: 'homestays', label: 'Homestays' },
        { slug: 'boating', label: 'Backwater Boating' },
        { slug: 'guides', label: 'Local Guides' },
    ];

    const companyLinks = [
        { label: 'About Us', href: '/about' },
        { label: 'Travel Guides', href: '/explore' },
        { label: 'My Pass / Track Booking', href: '/track-booking' },
        { label: 'Contact Us', href: '/contact' },
        { label: 'Staff Portal', href: '/admin/login' },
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
            className={`${compactMobileFooter ? 'hidden md:block' : 'block'} deferred-section bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-t border-slate-200/80 dark:border-slate-800 w-full ${noFooterMargin ? 'mt-0' : 'mt-12'} pt-12 pb-24 md:pb-8`}
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Minimalist Split Pre-Footer Strip */}
                <div className="border-b border-slate-200/80 dark:border-slate-800 pb-10 mb-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                    <div className="space-y-1.5">
                        <h2
                            className="m-0 text-2xl md:text-3xl font-bold text-slate-900 dark:text-white tracking-tight"
                            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                        >
                            Ready to explore Honnavar &amp; Murudeshwar?
                        </h2>
                        <p className="m-0 text-sm text-slate-600 dark:text-slate-400">
                            Instant QR pass · ₹0 security deposit · 24/7 hub support
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                        <Link
                            href={`/${branchSlug}/services/bikes`}
                            prefetch
                            cacheFor="30s"
                            className="inline-flex items-center justify-center bg-slate-900 hover:bg-slate-800 dark:bg-amber-400 dark:hover:bg-amber-300 dark:text-slate-950 text-white px-6 py-3 rounded-full text-sm font-semibold no-underline active:scale-[0.97] transition whitespace-nowrap"
                        >
                            Book a Ride →
                        </Link>
                        <a
                            href={`https://wa.me/${activeWhatsapp}?text=${encodeURIComponent('Hi GK WhizWheel, I would like to book a ride or coastal experience.')}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center justify-center gap-2 bg-white hover:bg-emerald-50 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-white dark:border-slate-700 text-slate-900 border border-slate-200 px-6 py-3 rounded-full text-sm font-semibold no-underline active:scale-[0.97] transition whitespace-nowrap"
                        >
                            <WhatsAppIcon sx={{ fontSize: 17, color: '#059669' }} />
                            <span>WhatsApp Desk</span>
                        </a>
                    </div>
                </div>

                {/* Clean 4-Column Editorial Layout (Zero Nested Card Boxes) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-10">
                    {/* Col 1 (4 cols): Brand & Rating */}
                    <div className="lg:col-span-4 space-y-4">
                        <Link href="/" prefetch cacheFor="30s" aria-label="G.K. WhizWheel Home" className="inline-flex items-center gap-3 no-underline">
                            <img
                                src="/images/icons/icon-192x192.webp"
                                alt="G.K. WhizWheel"
                                className="w-9 h-9 rounded-full object-contain shrink-0"
                            />
                            <span
                                className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight"
                                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                            >
                                G.K. WhizWheel
                            </span>
                        </Link>
                        <p className="m-0 text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-sm">
                            Coastal Karnataka&apos;s trusted mobility &amp; travel desk for self-drive scooters, AC cabs, Sharavathi backwater boating, Netrani scuba diving, and riverfront homestays.
                        </p>
                        <div>
                            <a
                                href={googleReviewsUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 no-underline hover:text-slate-900 dark:hover:text-white transition"
                            >
                                <StarIcon sx={{ fontSize: 15, color: '#D97706' }} />
                                <span>★ 4.9 Google Verified (250+ reviews)</span>
                            </a>
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                            <a
                                href={`https://wa.me/${activeWhatsapp}`}
                                target="_blank"
                                rel="noreferrer"
                                aria-label="WhatsApp"
                                className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 no-underline hover:border-slate-300 hover:text-slate-900 transition"
                            >
                                <WhatsAppIcon sx={{ fontSize: 18 }} />
                            </a>
                            <a
                                href={`tel:${String(activePhoneRaw).replace(/\s+/g, '')}`}
                                aria-label="Call Hub"
                                className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 no-underline hover:border-slate-300 hover:text-slate-900 transition"
                            >
                                <PhoneIcon sx={{ fontSize: 18 }} />
                            </a>
                            <a
                                href={instagramUrl}
                                target="_blank"
                                rel="noreferrer"
                                aria-label="Instagram"
                                className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 no-underline hover:border-slate-300 hover:text-slate-900 transition"
                            >
                                <InstagramIcon sx={{ fontSize: 18 }} />
                            </a>
                            <a
                                href={activeMapsUrl}
                                target="_blank"
                                rel="noreferrer"
                                aria-label="Google Maps"
                                className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 no-underline hover:border-slate-300 hover:text-slate-900 transition"
                            >
                                <LocationOnOutlinedIcon sx={{ fontSize: 18 }} />
                            </a>
                        </div>
                    </div>

                    {/* Col 2 & 3: Services & Company/Pass */}
                    <div className="lg:col-span-4 grid grid-cols-2 gap-8">
                        <div className="space-y-3.5">
                            <h3 className="m-0 text-xs font-bold uppercase tracking-[0.12em] text-slate-900 dark:text-white">
                                Services
                            </h3>
                            <ul className="m-0 p-0 list-none space-y-2.5">
                                {serviceLinks.map((svc) => (
                                    <li key={svc.slug}>
                                        <Link
                                            href={`/${branchSlug}/services/${svc.slug}`}
                                            prefetch
                                            cacheFor="30s"
                                            className="text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white no-underline transition-colors"
                                        >
                                            {svc.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="space-y-3.5">
                            <h3 className="m-0 text-xs font-bold uppercase tracking-[0.12em] text-slate-900 dark:text-white">
                                Company &amp; Pass
                            </h3>
                            <ul className="m-0 p-0 list-none space-y-2.5">
                                {companyLinks.map((item) => (
                                    <li key={item.href}>
                                        <Link
                                            href={item.href}
                                            prefetch
                                            cacheFor="30s"
                                            className="text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white no-underline transition-colors"
                                        >
                                            {item.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>

                    {/* Col 4 (4 cols): Coastal Hubs (Clean Typography, Hairline Divider) */}
                    <div className="lg:col-span-4 space-y-3.5">
                        <h3 className="m-0 text-xs font-bold uppercase tracking-[0.12em] text-slate-900 dark:text-white">
                            Coastal Hubs
                        </h3>
                        <div className="divide-y divide-slate-200/70 dark:divide-slate-800">
                            {branchList.map((b, idx) => {
                                const hubName = `${(b.name || b.city || '').replace(/\s*Hub$/i, '')} Hub`;
                                const hubAddress = formatCleanAddress(b);
                                const hubPhoneRaw = b.phone || primaryPhone;
                                const hubPhoneFormatted = formatIndianPhone(hubPhoneRaw);
                                const hubMap = b.maps_url || b.google_maps_url
                                    || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${hubName} ${hubAddress}`)}`;

                                return (
                                    <div key={b.id || b.slug} className={idx === 0 ? 'pb-3.5' : 'pt-3.5'}>
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-sm font-bold text-slate-900 dark:text-white">{hubName}</span>
                                            <a
                                                href={hubMap}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-xs font-semibold text-amber-700 hover:text-amber-800 dark:text-amber-400 no-underline whitespace-nowrap"
                                            >
                                                Directions ↗
                                            </a>
                                        </div>
                                        {hubAddress && (
                                            <p className="m-0 mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                                {hubAddress}
                                            </p>
                                        )}
                                        <a
                                            href={`tel:${String(hubPhoneRaw).replace(/\s+/g, '')}`}
                                            className="inline-block mt-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:text-slate-950 no-underline tabular-nums"
                                        >
                                            {hubPhoneFormatted}
                                        </a>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Ultra-Clean Single-Line Sub-Footer */}
                <div className="border-t border-slate-200/80 dark:border-slate-800 pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400 md:pr-16">
                    <span className="font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        © {currentYear} G.K. WhizWheel
                    </span>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        {legalLinks.map((item, idx) => (
                            <React.Fragment key={item.href}>
                                {idx > 0 && <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>}
                                <Link
                                    href={item.href}
                                    className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white no-underline transition-colors whitespace-nowrap"
                                >
                                    {item.label}
                                </Link>
                            </React.Fragment>
                        ))}
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                        <button
                            type="button"
                            onClick={() => window.dispatchEvent(new CustomEvent('ww:open-cookie-settings'))}
                            className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-transparent border-0 p-0 cursor-pointer text-xs transition-colors whitespace-nowrap"
                        >
                            Cookie Settings
                        </button>
                    </div>

                    <div className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium whitespace-nowrap">
                        <VerifiedUserIcon sx={{ fontSize: 14, color: '#059669' }} />
                        <span>UPI &amp; Card Secured · GST SAC 997311</span>
                    </div>
                </div>
            </div>
        </footer>
    );
}
