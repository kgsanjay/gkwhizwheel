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
    const branchDisplayHub = `${(currentBranch.name || currentBranch.city || 'Our').replace(/\s*Hub$/i, '')} Hub`;
    const branchSlug = (currentBranch.slug || currentBranch.city || 'honnavar').toLowerCase();
    const activeWhatsapp = (currentBranch.whatsapp_number || currentBranch.whatsapp || currentBranch.phone || primaryWhatsappDigits).replace(/\D/g, '');
    const activePhone = currentBranch.phone || primaryPhone;

    return (
        <footer className="block md:hidden deferred-section bg-[#090E1A] text-slate-300 border-t border-white/10 px-4 pt-6 pb-28">
            <div className="rounded-2xl border border-white/10 bg-gradient-to-r from-slate-900/95 via-slate-900/90 to-slate-800/90 p-4 mb-5 shadow-xl">
                <p className="m-0 text-[11px] font-extrabold uppercase tracking-wider text-amber-400">
                    READY TO RIDE &amp; EXPLORE?
                </p>
                <p className="m-0 mt-1 text-sm font-extrabold text-white">
                    Reserve your ride or activity in 30 seconds.
                </p>
                <div className="mt-3 flex flex-col gap-2">
                    <Link
                        href={`/${branchSlug}/services/bikes`}
                        prefetch
                        cacheFor="30s"
                        className="w-full inline-flex items-center justify-center px-3.5 py-2.5 rounded-full text-xs font-semibold bg-amber-400 text-slate-950 no-underline active:scale-[0.97] transition"
                    >
                        Book in {branchDisplayHub} →
                    </Link>
                    <div className="grid grid-cols-2 gap-2">
                        <a
                            href={`https://wa.me/${activeWhatsapp}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 no-underline"
                        >
                            <WhatsAppIcon sx={{ fontSize: 15 }} />
                            <span>WhatsApp</span>
                        </a>
                        <a
                            href={`tel:${String(activePhone).replace(/\s+/g, '')}`}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold bg-white/10 text-white no-underline"
                        >
                            <PhoneIcon sx={{ fontSize: 15 }} />
                            <span>Call Desk</span>
                        </a>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-xs text-slate-400 mb-4">
                <Link href="/about" className="text-slate-400 no-underline">About</Link>
                <Link href="/explore" className="text-slate-400 no-underline">Travel Guides</Link>
                <Link href="/track-booking" className="text-slate-400 no-underline">My Pass</Link>
                <Link href="/contact" className="text-slate-400 no-underline">Contact</Link>
                <Link href="/privacy-policy" className="text-slate-400 no-underline">Privacy Policy (DPDP)</Link>
                <Link href="/terms-and-conditions" className="text-slate-400 no-underline">Terms &amp; Conditions</Link>
                <Link href="/refund-policy" className="text-slate-400 no-underline">Refund &amp; Cancellation</Link>
                <Link href="/rider-safety-kyc" className="text-slate-400 no-underline">Rider Safety &amp; KYC</Link>
                <Link href="/cookie-policy" className="text-slate-400 no-underline">Cookie Policy</Link>
                <button
                    type="button"
                    onClick={() => window.dispatchEvent(new CustomEvent('ww:open-cookie-settings'))}
                    className="text-left text-slate-400 bg-transparent border-0 p-0 cursor-pointer text-xs"
                >
                    Cookie Settings
                </button>
            </div>

            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <span>© {new Date().getFullYear()} G.K. WhizWheel</span>
                <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                    <VerifiedUserIcon sx={{ fontSize: 13 }} />
                    100% Secure UPI &amp; Cards · SAC 997311 GST
                </span>
            </div>
        </footer>
    );
}
