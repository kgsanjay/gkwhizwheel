import React from 'react';
import { Link } from '@inertiajs/react';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import PhoneIcon from '@mui/icons-material/Phone';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';

export default function FooterMobile({
    activeBranch = null,
    branches = [],
    primaryPhone = '',
    primaryWhatsappDigits = '',
}) {
    const branchList = Array.isArray(branches) && branches.length > 0 ? branches : (activeBranch ? [activeBranch] : []);
    const currentBranch = activeBranch || branchList[0] || {};
    const branchSlug = (currentBranch.slug || currentBranch.city || 'honnavar').toLowerCase();
    const activeWhatsapp = (currentBranch.whatsapp_number || currentBranch.whatsapp || currentBranch.phone || primaryWhatsappDigits).replace(/\D/g, '');
    const activePhone = currentBranch.phone || primaryPhone;

    return (
        <footer className="block md:hidden deferred-section bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-t border-slate-200/80 dark:border-slate-800 px-4 pt-8 pb-28">
            <div className="border-b border-slate-200/80 dark:border-slate-800 pb-6 mb-6">
                <p
                    className="m-0 text-lg font-bold text-slate-900 dark:text-white tracking-tight"
                    style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                >
                    Ready to explore Honnavar &amp; Murudeshwar?
                </p>
                <p className="m-0 mt-1 text-xs text-slate-600 dark:text-slate-400">
                    Instant QR pass · ₹0 security deposit · 24/7 hub support
                </p>
                <div className="mt-4 flex flex-col gap-2">
                    <Link
                        href={`/${branchSlug}/services/bikes`}
                        prefetch
                        cacheFor="30s"
                        className="w-full inline-flex items-center justify-center px-4 py-2.5 rounded-full text-xs font-semibold bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 no-underline active:scale-[0.97] transition"
                    >
                        Book a Ride →
                    </Link>
                    <div className="grid grid-cols-2 gap-2">
                        <a
                            href={`https://wa.me/${activeWhatsapp}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 no-underline"
                        >
                            <WhatsAppIcon sx={{ fontSize: 15, color: '#059669' }} />
                            <span>WhatsApp Desk</span>
                        </a>
                        <a
                            href={`tel:${String(activePhone).replace(/\s+/g, '')}`}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 no-underline"
                        >
                            <PhoneIcon sx={{ fontSize: 15 }} />
                            <span>Call Desk</span>
                        </a>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs text-slate-600 dark:text-slate-400 mb-5">
                <Link href="/about" className="text-slate-600 dark:text-slate-400 no-underline">About Us</Link>
                <Link href="/explore" className="text-slate-600 dark:text-slate-400 no-underline">Travel Guides</Link>
                <Link href="/track-booking" className="text-slate-600 dark:text-slate-400 no-underline">My Pass</Link>
                <Link href="/contact" className="text-slate-600 dark:text-slate-400 no-underline">Contact Us</Link>
                <Link href="/privacy-policy" className="text-slate-600 dark:text-slate-400 no-underline">Privacy</Link>
                <Link href="/terms-and-conditions" className="text-slate-600 dark:text-slate-400 no-underline">Terms</Link>
                <Link href="/refund-policy" className="text-slate-600 dark:text-slate-400 no-underline">Refunds</Link>
                <Link href="/rider-safety-kyc" className="text-slate-600 dark:text-slate-400 no-underline">Rider KYC</Link>
                <Link href="/cookie-policy" className="text-slate-600 dark:text-slate-400 no-underline">Cookies</Link>
                <button
                    type="button"
                    onClick={() => window.dispatchEvent(new CustomEvent('ww:open-cookie-settings'))}
                    className="text-left text-slate-600 dark:text-slate-400 bg-transparent border-0 p-0 cursor-pointer text-xs"
                >
                    Cookie Settings
                </button>
            </div>

            <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span>© {new Date().getFullYear()} G.K. WhizWheel</span>
                <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 font-medium">
                    <VerifiedUserIcon sx={{ fontSize: 13, color: '#059669' }} />
                    UPI &amp; Card Secured · GST SAC 997311
                </span>
            </div>
        </footer>
    );
}
