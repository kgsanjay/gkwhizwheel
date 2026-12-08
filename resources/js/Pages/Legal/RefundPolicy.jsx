import React from 'react';
import LegalPageLayout, { LegalSection } from '@/Components/Legal/LegalPageLayout';

const SECTIONS = [
    { id: 'advance', label: '1. ₹100 Online Advance' },
    { id: 'reschedule', label: '2. Free Rescheduling' },
    { id: 'weather-fleet', label: '3. Weather & Fleet Guarantee' },
    { id: 'noshow', label: '4. No-Show & Late Cancellation' },
    { id: 'timeline', label: '5. 5–7 Day Refund Timeline' },
];

export default function RefundPolicy() {
    return (
        <LegalPageLayout
            title="Cancellation, Rescheduling & Refund Policy"
            seoTitle="Cancellation & Refund Policy | G K Whizwheels Rental Bike"
            seoDescription="Refund rules for the ₹100 online advance, free rescheduling, Coast Guard weather cancellations, and 5–7 business day PhonePe refunds."
            eyebrow="Fair & Transparent Refunds"
            subtitle="Clear rules for ₹100 online advance reservations, rescheduling, weather-related boating/scuba cancellations, and PhonePe refund timelines."
            currentPath="/refund-policy"
            sections={SECTIONS}
        >
            <LegalSection id="advance" title="1. ₹100 Online Advance Reservation Policy">
                <p>
                    Bike and scooter reservations are locked online with a flat <strong className="tabular-nums">₹100</strong>{' '}
                    advance payment via PhonePe, with the remaining rental balance payable at counter pickup. This advance is
                    adjusted 100% against your total booking tariff.
                </p>
            </LegalSection>

            <LegalSection id="reschedule" title="2. Free Rescheduling Notice Window">
                <p>
                    Need to adjust your arrival train or bus timing? You can reschedule your pickup date or time{' '}
                    <strong>free of charge</strong> up to <strong className="tabular-nums">6 hours</strong> before your scheduled
                    pickup slot, subject to vehicle/service availability at your chosen hub (Honnavar or Murudeshwar).
                </p>
            </LegalSection>

            <LegalSection id="weather-fleet" title="3. 100% Refund on Weather Advisories & Fleet Unavailability">
                <ul className="list-disc pl-5 space-y-2">
                    <li>
                        <strong>Coast Guard / Bad Weather Cancellation:</strong> If <strong>Sharavathi Backwater Boating</strong> or{' '}
                        <strong>Netrani Scuba Diving</strong> is cancelled due to an Indian Coast Guard advisory, rough seas, or
                        adverse weather, you receive an immediate choice of free rescheduling or a <strong>100% full refund</strong>.
                    </li>
                    <li>
                        <strong>Fleet Unavailability:</strong> In the rare event an assigned vehicle becomes unavailable due to a
                        prior mechanical issue and no equivalent upgrade is available, <strong>100% of your paid advance</strong> is refunded.
                    </li>
                </ul>
            </LegalSection>

            <LegalSection id="noshow" title="4. No-Show & Late Cancellation Terms">
                <ul className="list-disc pl-5 space-y-2">
                    <li>
                        <strong>Customer Cancellation (&ge; 6 hours before pickup):</strong> Eligible for a full refund of the{' '}
                        <span className="tabular-nums">₹100</span> advance or free date credit.
                    </li>
                    <li>
                        <strong>No-Show / Failure to Carry Valid KYC:</strong> If you do not arrive within 2 hours of your scheduled
                        pickup time without notice, or fail to present a valid original Driving Licence / Govt ID at pickup, the{' '}
                        <span className="tabular-nums">₹100</span> reservation lock fee is non-refundable to cover held inventory.
                    </li>
                </ul>
            </LegalSection>

            <LegalSection id="timeline" title="5. Refund Processing Timeline (5–7 Business Days)">
                <p>
                    Approved refunds are initiated immediately from our branch operations desk and credited back automatically to
                    your <strong>original PhonePe UPI ID, bank account, or card source</strong> within{' '}
                    <strong className="tabular-nums">5–7 business days</strong>, depending on your issuing bank&apos;s settlement cycle.
                </p>
            </LegalSection>
        </LegalPageLayout>
    );
}
