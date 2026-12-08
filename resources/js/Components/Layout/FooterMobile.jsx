import React from 'react';
import { Link } from '@inertiajs/react';
import StarIcon from '@mui/icons-material/Star';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import ConfirmationNumberOutlinedIcon from '@mui/icons-material/ConfirmationNumberOutlined';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';

export default function FooterMobile({
    activeBranch = null,
    branches = [],
    primaryWhatsappDigits = '',
}) {
    const branchList = Array.isArray(branches) && branches.length > 0 ? branches : (activeBranch ? [activeBranch] : []);
    const currentBranch = activeBranch || branchList[0] || {};
    const branchSlug = (currentBranch.slug || currentBranch.city || 'honnavar').toLowerCase();
    const activeWhatsapp = (currentBranch.whatsapp_number || currentBranch.whatsapp || currentBranch.phone || primaryWhatsappDigits).replace(/\D/g, '');

    return (
        <footer className="block md:hidden deferred-section bg-[#071E22] text-slate-200 border-t border-teal-500/20 mt-10 px-4 pt-8 pb-28">
            <div className="pb-5 space-y-2.5">
                <Link href="/" prefetch cacheFor="30s" aria-label="G.K. WhizWheel Home" className="inline-block no-underline">
                    <img
                        src="/images/whizwheel-logo.webp"
                        alt="G.K. WhizWheel"
                        className="h-11 w-auto object-contain block"
                    />
                </Link>
                <p className="m-0 text-xs text-slate-300/90 leading-relaxed">
                    Self-drive scooters, AC cabs, riverfront homestays &amp; Sharavathi boating in Honnavar &amp; Murudeshwar.
                </p>
            </div>

            <div className="flex flex-wrap gap-2 pb-5">
                <a
                    href="https://share.google/GoM4iOgiuUIa7ZfwV"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 bg-white/[0.06] border border-white/10 rounded-full px-3.5 py-1.5 text-xs font-medium text-white no-underline"
                >
                    <StarIcon sx={{ fontSize: 14, color: '#FACC15' }} />
                    <span>★ 4.9 Google Rated</span>
                </a>
                <Link
                    href="/track-booking"
                    prefetch
                    cacheFor="30s"
                    className="inline-flex items-center gap-1.5 bg-white/[0.06] border border-white/10 rounded-full px-3.5 py-1.5 text-xs font-medium text-white no-underline"
                >
                    <ConfirmationNumberOutlinedIcon sx={{ fontSize: 14, color: '#FACC15' }} />
                    <span>Track My Pass</span>
                </Link>
                <a
                    href={`https://wa.me/${activeWhatsapp}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 bg-white/[0.06] border border-white/10 rounded-full px-3.5 py-1.5 text-xs font-medium text-white no-underline"
                >
                    <WhatsAppIcon sx={{ fontSize: 14, color: '#14B8A6' }} />
                    <span>WhatsApp Hub</span>
                </a>
            </div>

            <div className="border-y border-white/10 py-4 flex flex-wrap gap-x-3.5 gap-y-2 text-xs text-slate-300">
                <Link href="/" className="text-slate-300 hover:text-[#14B8A6] no-underline">Home</Link>
                <Link href={`/${branchSlug}/services/bikes`} className="text-slate-300 hover:text-[#14B8A6] no-underline">Bikes</Link>
                <Link href={`/${branchSlug}/services/cabs`} className="text-slate-300 hover:text-[#14B8A6] no-underline">Cabs &amp; Taxis</Link>
                <Link href={`/${branchSlug}/services/homestays`} className="text-slate-300 hover:text-[#14B8A6] no-underline">Homestays</Link>
                <Link href={`/${branchSlug}/services/boating`} className="text-slate-300 hover:text-[#14B8A6] no-underline">Boating</Link>
                <Link href={`/${branchSlug}/services/guides`} className="text-slate-300 hover:text-[#14B8A6] no-underline">Local Guides</Link>
                <Link href="/about" className="text-slate-300 hover:text-[#14B8A6] no-underline">About</Link>
                <Link href="/contact" className="text-slate-300 hover:text-[#14B8A6] no-underline">Contact</Link>
                <Link href="/privacy-policy" className="text-slate-400 hover:text-[#14B8A6] no-underline">Privacy (DPDP)</Link>
                <Link href="/terms-and-conditions" className="text-slate-400 hover:text-[#14B8A6] no-underline">Terms</Link>
                <Link href="/refund-policy" className="text-slate-400 hover:text-[#14B8A6] no-underline">Refunds</Link>
                <Link href="/rider-safety-kyc" className="text-slate-400 hover:text-[#14B8A6] no-underline">Rider KYC</Link>
                <Link href="/cookie-policy" className="text-slate-400 hover:text-[#14B8A6] no-underline">Cookies</Link>
            </div>

            <div className="pt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <span>© {new Date().getFullYear()} G.K. WhizWheel · Honnavar &amp; Murudeshwar</span>
                <span className="inline-flex items-center gap-1 text-slate-300 font-medium">
                    <VerifiedUserIcon sx={{ fontSize: 13, color: '#14B8A6' }} />
                    PhonePe UPI &amp; Cards Secured · GST SAC 997311
                </span>
            </div>
        </footer>
    );
}
