import React from 'react';
import LegalPageLayout, { LegalSection } from '@/Components/Legal/LegalPageLayout';

const SECTIONS = [
    { id: 'fiduciary', label: '1. Data Fiduciary & Scope' },
    { id: 'collection', label: '2. Data Collected & Purpose' },
    { id: 'retention', label: '3. Retention & GPS Policy' },
    { id: 'processors', label: '4. Third-Party Processors' },
    { id: 'rights', label: '5. DPDP Data Principal Rights' },
    { id: 'grievance', label: '6. Grievance Officer' },
];

export default function Privacy() {
    return (
        <LegalPageLayout
            title="Privacy Policy & Customer Data Protection"
            seoTitle="Privacy Policy (DPDP Act 2023) | G K Whizwheels Rental Bike"
            seoDescription="DPDP Act 2023 & DPDP Rules 2025 compliant Privacy Policy for G K Whizwheels Rental Bike across Honnavar and Murudeshwar, Uttara Kannada, Karnataka."
            eyebrow="India DPDP Act 2023 Compliant"
            subtitle="How G K Whizwheels Rental Bike (Honnavar & Murudeshwar, Uttara Kannada, Karnataka) collects, processes, protects, and deletes your personal data."
            currentPath="/privacy-policy"
            sections={SECTIONS}
        >
            <LegalSection id="fiduciary" title="1. Data Fiduciary & Scope">
                <p>
                    <strong>G K Whizwheels Rental Bike</strong>, operating coastal mobility, homestay, and travel hubs in{' '}
                    <strong>Honnavar</strong> and <strong>Murudeshwar</strong> (Uttara Kannada District, Karnataka, India),
                    acts as the <strong>Data Fiduciary</strong> under the <em>Digital Personal Data Protection Act, 2023</em>{' '}
                    (DPDP Act) and <em>DPDP Rules, 2025</em> for personal data collected through{' '}
                    <code>whizwheels.in</code>, our Progressive Web App (PWA), and our branch pickup desks.
                </p>
                <p>
                    We collect only personal data that is strictly necessary to verify rider eligibility, issue QR Ground Passes,
                    process PhonePe advance payments, comply with Indian Motor Vehicles &amp; GST laws, and deliver your booked service.
                </p>
            </LegalSection>

            <LegalSection id="collection" title="2. Data Collected & Specific Purpose">
                <ul className="list-disc pl-5 space-y-2">
                    <li>
                        <strong>Mobile Number:</strong> Used for OTP authentication, booking confirmation, and WhatsApp QR Ground Pass
                        delivery (WhatsApp messages are sent only when you explicitly opt in and verify your phone number).
                    </li>
                    <li>
                        <strong>Full Name &amp; Contact Details:</strong> Printed on your booking pass, GST tax invoice (SAC 997311),
                        and used for branch coordination.
                    </li>
                    <li>
                        <strong>Driving Licence &amp; Government ID (KYC):</strong> Verified physically at hub handover and recorded
                        strictly to comply with the <em>Motor Vehicles Act, 1988</em> and Karnataka Rent-a-Motor-Cycle / homestay
                        guest register regulations.
                    </li>
                    <li>
                        <strong>GPS Pin / Custom Landmark Location:</strong> Optional coordinates or homestay/landmark text provided
                        when selecting <em>Other Location / Homestay / Hotel in Area</em> so our ground team can deliver or pick up
                        your vehicle accurately.
                    </li>
                    <li>
                        <strong>PhonePe Payment Reference:</strong> Transaction ID, payment status, and masked instrument metadata
                        returned by PhonePe to confirm your <code>₹100</code> online advance or balance settlement. We never store
                        full card numbers, CVVs, or UPI PINs.
                    </li>
                </ul>
            </LegalSection>

            <LegalSection id="retention" title="3. Data Retention Periods & GPS Non-Tracking">
                <ul className="list-disc pl-5 space-y-2">
                    <li>
                        <strong>Booking &amp; GST Tax Records:</strong> Retained for <strong>8 financial years</strong> as mandated
                        under Indian GST and Income Tax statutory record-keeping norms.
                    </li>
                    <li>
                        <strong>Temporary GPS Pickup Pins:</strong> Used solely to dispatch delivery/pickup staff for the active
                        booking. G K Whizwheels Rental Bike does <strong>not</strong> perform live background GPS tracking of your personal phone
                        post-handover.
                    </li>
                    <li>
                        <strong>KYC &amp; Account Records:</strong> Retained while your account is active or as required by local
                        police/RTO compliance rules; deleted or anonymized upon verified erasure request when no statutory hold applies.
                    </li>
                </ul>
            </LegalSection>

            <LegalSection id="processors" title="4. Third-Party Data Processors">
                <p>We share limited, purpose-bound data only with vetted service providers:</p>
                <ul className="list-disc pl-5 space-y-2">
                    <li>
                        <strong>PhonePe:</strong> Processes UPI, card, and net-banking advance payments securely over encrypted
                        gateways.
                    </li>
                    <li>
                        <strong>Meta WhatsApp Cloud API:</strong> Delivers booking confirmations, Google Maps hub links, QR Ground
                        Passes, and return receipts strictly to opted-in customers.
                    </li>
                    <li>
                        <strong>OpenStreetMap Nominatim:</strong> Receives anonymous latitude/longitude coordinates only when you tap{' '}
                        <em>Use Current Location</em> so the browser can display a readable nearby landmark name.
                    </li>
                </ul>
            </LegalSection>

            <LegalSection id="rights" title="5. Your Rights Under the India DPDP Act (Data Principal Rights)">
                <p>As a Data Principal in India, you have the following 5 statutory rights:</p>
                <ol className="list-decimal pl-5 space-y-2">
                    <li><strong>Right to Access Information:</strong> Request a summary of personal data processed about you and processing activities.</li>
                    <li><strong>Right to Correction &amp; Updating:</strong> Request correction of inaccurate or incomplete profile, phone, or KYC details.</li>
                    <li><strong>Right to Erasure:</strong> Request deletion of personal data that is no longer necessary for the purpose collected (subject to statutory GST/RTO retention).</li>
                    <li><strong>Right to Consent Withdrawal:</strong> Withdraw consent for WhatsApp alerts or optional communications at any time via account settings or our Grievance Officer.</li>
                    <li><strong>Right to Nominate:</strong> Nominate another individual to exercise your DPDP rights in the event of death or incapacity.</li>
                </ol>
            </LegalSection>

            <LegalSection id="grievance" title="6. Grievance Officer & Response Timeline">
                <p>
                    To exercise any DPDP right, withdraw consent, or report a privacy concern, contact our designated Grievance Officer:
                </p>
                <div className="rounded-xl p-4 bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 space-y-1.5 text-xs sm:text-sm">
                    <p className="m-0"><strong>Grievance Officer:</strong> Operations &amp; Compliance Desk, G K Whizwheels Rental Bike</p>
                    <p className="m-0"><strong>Hubs:</strong> Sharavathi Circle (Honnavar) &amp; G K Whizwheels Rental Bike Store (Murudeshwar), Uttara Kannada, Karnataka</p>
                    <p className="m-0"><strong>Website:</strong> <a href="https://whizwheels.in" className="text-teal-700 dark:text-teal-300 font-semibold">whizwheels.in</a> · <strong>Email:</strong> support@whizwheels.in</p>
                    <p className="m-0 tabular-nums"><strong>Phone / WhatsApp:</strong> +91 86609 89586 (Honnavar) · +91 78920 94155 (Murudeshwar)</p>
                    <p className="m-0"><strong>Response SLA:</strong> Acknowledgement within <strong>48 hours</strong>; full resolution within <strong>15 business days</strong>.</p>
                </div>
            </LegalSection>
        </LegalPageLayout>
    );
}
