import React from 'react';
import { Link } from '@inertiajs/react';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import PhoneIcon from '@mui/icons-material/Phone';
import StarIcon from '@mui/icons-material/Star';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import InstallAppPrompt from '@/Components/Common/InstallAppPrompt';

export default function FooterMobile({
    activeBranch = null,
    branches = [],
    primaryPhone = '',
    primaryWhatsappDigits = '',
}) {
    const branchList = Array.isArray(branches) && branches.length > 0 ? branches : (activeBranch ? [activeBranch] : []);
    const currentBranch = activeBranch || branchList[0] || {};
    const branchDisplayHub = `${(currentBranch.name || currentBranch.city || 'Our').replace(/\s*Hub$/i, '')} Hub`;
    const branchSlug = (currentBranch.slug || currentBranch.city || '').toLowerCase();
    const activeWhatsapp = (currentBranch.whatsapp_number || currentBranch.whatsapp || currentBranch.phone || primaryWhatsappDigits).replace(/\D/g, '');
    const activePhone = currentBranch.phone || primaryPhone;

    return (
        <footer className="block md:hidden deferred-section bg-slate-950 text-slate-300 border-t border-white/10 px-4 pt-6 pb-24">
            {/* Compact Pre-Footer Conversion Banner */}
            <div className="rounded-2xl border border-amber-500/25 bg-slate-900 p-4 mb-5">
                <p className="m-0 text-[11px] font-extrabold uppercase tracking-wider text-amber-400">
                    4.9 ★ Google Rated · Zero Deposit
                </p>
                <p className="m-0 mt-1 text-sm font-extrabold text-white">
                    Reserve your ride or activity in 30 seconds.
                </p>
                <div className="mt-3 flex flex-col gap-2">
                    <Link
                        href={`/${branchSlug}/services/bikes`}
                        className="w-full inline-flex items-center justify-center px-3.5 py-2.5 rounded-xl text-xs font-extrabold bg-amber-500 text-slate-950 no-underline"
                    >
                        Book in {branchDisplayHub} →
                    </Link>
                    <div className="grid grid-cols-2 gap-2">
                        <a
                            href={`https://wa.me/${activeWhatsapp}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white no-underline"
                        >
                            <WhatsAppIcon sx={{ fontSize: 15 }} />
                            <span>WhatsApp</span>
                        </a>
                        <a
                            href={`tel:${String(activePhone).replace(/\s+/g, '')}`}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white/10 text-white no-underline"
                        >
                            <PhoneIcon sx={{ fontSize: 15 }} />
                            <span>Call Desk</span>
                        </a>
                    </div>
                </div>
            </div>

            {/* Quick Links & Legal */}
            <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs text-slate-400 mb-4">
                <Link href="/about" className="text-slate-400 no-underline">About</Link>
                <Link href="/explore" className="text-slate-400 no-underline">Guides</Link>
                <Link href="/account" className="text-slate-400 no-underline">My Bookings</Link>
                <Link href="/contact" className="text-slate-400 no-underline">Contact</Link>
                <Link href="/terms-and-conditions" className="text-slate-400 no-underline">Terms &amp; Conditions</Link>
                <Link href="/privacy-policy" className="text-slate-400 no-underline">Privacy Policy</Link>
                <Link href="/refund-policy" className="text-slate-400 no-underline">Refund Policy</Link>
                <Link href="/rider-safety-kyc" className="text-slate-400 no-underline">Rider KYC &amp; Safety</Link>
                <Link href="/cookie-policy" className="text-slate-400 no-underline">Cookie Policy</Link>
                <button
                    type="button"
                    onClick={() => window.dispatchEvent(new CustomEvent('ww:open-cookie-settings'))}
                    className="text-left text-slate-400 bg-transparent border-0 p-0 cursor-pointer text-xs"
                >
                    Cookie Settings
                </button>
            </div>

            <div className="mb-4">
                <InstallAppPrompt variant="footer" />
            </div>

            <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] text-slate-400">
                <span>© {new Date().getFullYear()} G.K. WhizWheel</span>
                <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                    <VerifiedUserIcon sx={{ fontSize: 13 }} />
                    Secure UPI &amp; Cards
                </span>
            </div>
        </footer>
    );
}
