import React from 'react';
import LegalPageLayout, { LegalSection } from '@/Components/Legal/LegalPageLayout';

const SECTIONS = [
    { id: 'kyc-checklist', label: '1. Hub KYC Document Checklist' },
    { id: 'hub-locations', label: '2. Honnavar & Murudeshwar Hubs' },
    { id: 'safety-rules', label: '3. NH-66 & Coastal Riding Rules' },
    { id: 'inspection', label: '4. Vehicle Inspection & Damage' },
];

export default function RiderSafetyKyc() {
    return (
        <LegalPageLayout
            title="Rider KYC Checklist & Safety Guidelines"
            seoTitle="Rider KYC Checklist & Safety | G K Whizwheels Rental Bike"
            seoDescription="Documents required at Sharavathi Circle (Honnavar) and G K Whizwheels Rental Bike Store (Murudeshwar), NH-66 coastal riding rules, and inspection policy."
            eyebrow="Zero-Hassle Pickup & Road Safety"
            subtitle="Everything to carry for a 2-minute QR Ground Pass handover and safe riding along Coastal Karnataka highways."
            currentPath="/rider-safety-kyc"
            sections={SECTIONS}
        >
            <LegalSection id="kyc-checklist" title="1. Mandatory KYC Checklist at Pickup">
                <ul className="list-disc pl-5 space-y-2">
                    <li>
                        <strong>Original Valid Driving Licence:</strong> Physical card or verified DigiLocker Driving Licence
                        matching the vehicle class (<code>MCWG</code> for motorcycles, <code>MCWOG</code>/<code>MCWG</code> for scooters).
                        International riders must carry a passport and valid International Driving Permit (IDP).
                    </li>
                    <li>
                        <strong>Government Photo ID Proof:</strong> Original Aadhaar Card, Voter ID, or Passport for identity
                        verification (no physical original is retained by us—only verified at pickup).
                    </li>
                    <li>
                        <strong>QR Ground Pass:</strong> Your booking QR code sent on WhatsApp or accessible under{' '}
                        <em>My Bookings</em> for instant scan-and-go handover.
                    </li>
                </ul>
            </LegalSection>

            <LegalSection id="hub-locations" title="2. Pickup & Verification Desks">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/70">
                        <p className="m-0 font-extrabold text-slate-900 dark:text-white">Honnavar Main Hub</p>
                        <p className="m-0 mt-1 text-xs text-slate-600 dark:text-slate-300">Sharavathi Circle, Honnavar, Karnataka</p>
                        <p className="m-0 mt-1 text-xs font-bold text-teal-700 dark:text-teal-300 tabular-nums">+91 86609 89586</p>
                    </div>
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/70">
                        <p className="m-0 font-extrabold text-slate-900 dark:text-white">Murudeshwar Main Hub</p>
                        <p className="m-0 mt-1 text-xs text-slate-600 dark:text-slate-300">G K Whizwheels Rental Bike Store, Murudeshwar, Karnataka</p>
                        <p className="m-0 mt-1 text-xs font-bold text-teal-700 dark:text-teal-300 tabular-nums">+91 78920 94155</p>
                    </div>
                </div>
            </LegalSection>

            <LegalSection id="safety-rules" title="3. NH-66 & Coastal Road Safety Rules">
                <ul className="list-disc pl-5 space-y-2">
                    <li>Always wear your <strong>ISI-certified helmet</strong> with the chin strap fastened (mandatory for both rider and pillion).</li>
                    <li>Maintain safe speeds on <strong>NH-66</strong> highway stretches, ghat curves, and narrow village/temple lanes near Murudeshwar and Gokarna.</li>
                    <li>Do not ride onto wet beach sand or salt-water shorelines—salt corrosion and sand bogging damage brakes and drivetrains.</li>
                    <li>Zero tolerance for riding under the influence of alcohol or exceeding two persons per two-wheeler.</li>
                </ul>
            </LegalSection>

            <LegalSection id="inspection" title="4. Transparent Vehicle Inspection & Damage Policy">
                <p>
                    At handover, our ground staff conducts a joint <strong>60-second walkaround check</strong> (brakes, tyres, lights,
                    fuel gauge, and existing body marks) recorded against your QR Ground Pass. Upon return, only new physical damage
                    beyond normal wear-and-tear is assessed transparently using standard OEM spare part price lists.
                </p>
            </LegalSection>
        </LegalPageLayout>
    );
}
