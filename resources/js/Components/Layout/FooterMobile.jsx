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
        <footer className="block md:hidden deferred-section bg-[#0B3B36] text-emerald-50 rounded-t-[28px] mt-10 px-4 pt-8 pb-28">
            <div className="flex items-start gap-3 pb-5">
                <img
                    src="/images/icons/icon-192x192.webp"
                    alt="G.K. WhizWheel"
                    className="w-11 h-11 rounded-full object-contain shrink-0"
                />
                <div>
                    <p
                        className="m-0 text-lg font-bold text-white tracking-tight"
                        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                    >
                        G.K. WhizWheel
                    </p>
                    <p className="m-0 mt-1 text-xs text-emerald-100/80 leading-relaxed">
                        Self-drive scooters, AC cabs, riverfront homestays &amp; Sharavathi boating across Honnavar &amp; Murudeshwar.
                    </p>
                </div>
            </div>

            <div className="flex flex-wrap gap-2 pb-5">
                <a
                    href="https://share.google/GoM4iOgiuUIa7ZfwV"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 bg-white/10 border border-white/10 rounded-full px-3.5 py-1.5 text-xs font-medium text-white no-underline"
                >
                    <StarIcon sx={{ fontSize: 14, color: '#FBBF24' }} />
                    <span>★ 4.9 Google Rated</span>
                </a>
                <a
                    href={`https://wa.me/${activeWhatsapp}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 bg-white/10 border border-white/10 rounded-full px-3.5 py-1.5 text-xs font-medium text-white no-underline"
                >
                    <WhatsAppIcon sx={{ fontSize: 14, color: '#6EE7B7' }} />
                    <span>WhatsApp Hub</span>
                </a>
                <Link
                    href="/track-booking"
                    prefetch
                    cacheFor="30s"
                    className="inline-flex items-center gap-1.5 bg-white/10 border border-white/10 rounded-full px-3.5 py-1.5 text-xs font-medium text-white no-underline"
                >
                    <ConfirmationNumberOutlinedIcon sx={{ fontSize: 14, color: '#FDE68A' }} />
                    <span>Track My Pass</span>
                </Link>
            </div>

            <div className="border-y border-white/10 py-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-emerald-100/85">
                <Link href="/" className="text-emerald-100/85 no-underline">Home</Link>
                <Link href={`/${branchSlug}/services/bikes`} className="text-emerald-100/85 no-underline">Bikes</Link>
                <Link href={`/${branchSlug}/services/cabs`} className="text-emerald-100/85 no-underline">Cabs</Link>
                <Link href={`/${branchSlug}/services/homestays`} className="text-emerald-100/85 no-underline">Homestays</Link>
                <Link href={`/${branchSlug}/services/boating`} className="text-emerald-100/85 no-underline">Boating</Link>
                <Link href="/about" className="text-emerald-100/85 no-underline">About</Link>
                <Link href="/contact" className="text-emerald-100/85 no-underline">Contact</Link>
                <Link href="/privacy-policy" className="text-emerald-200/75 no-underline">Privacy (DPDP)</Link>
                <Link href="/terms-and-conditions" className="text-emerald-200/75 no-underline">Terms</Link>
                <Link href="/refund-policy" className="text-emerald-200/75 no-underline">Refunds</Link>
                <Link href="/rider-safety-kyc" className="text-emerald-200/75 no-underline">Rider KYC</Link>
                <Link href="/cookie-policy" className="text-emerald-200/75 no-underline">Cookies</Link>
            </div>

            <div className="pt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-200/70">
                <span>© {new Date().getFullYear()} G.K. WhizWheel · Honnavar &amp; Murudeshwar</span>
                <span className="inline-flex items-center gap-1 text-emerald-100/85 font-medium">
                    <VerifiedUserIcon sx={{ fontSize: 13, color: '#6EE7B7' }} />
                    PhonePe UPI &amp; Cards Secured · GST SAC 997311
                </span>
            </div>
        </footer>
    );
}
