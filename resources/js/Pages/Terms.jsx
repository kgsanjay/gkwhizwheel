import React from 'react';
import LegalPageLayout, { LegalSection } from '@/Components/Legal/LegalPageLayout';

const SECTIONS = [
    { id: 'two-wheelers', label: '1. Two-Wheeler Rentals' },
    { id: 'cabs', label: '2. Chauffeur Cabs & Taxis' },
    { id: 'homestays-activities', label: '3. Homestays & Activities' },
    { id: 'pricing-gst', label: '4. Pricing & SAC 997311 GST' },
    { id: 'liability', label: '5. Liability & Jurisdiction' },
];

export default function Terms() {
    return (
        <LegalPageLayout
            title="Terms & Conditions"
            seoTitle="Terms & Conditions | G K Whizwheels Rental Bike"
            seoDescription="Rental and booking terms for G K Whizwheels Rental Bike two-wheelers, chauffeur cabs, Honnavar homestays, Sharavathi boating, and Netrani scuba diving."
            eyebrow="Bikes, Cabs, Homestays & Activities"
            subtitle="Clear terms governing two-wheeler rentals, chauffeur-driven cabs, homestay stays, and coastal experiences across Honnavar and Murudeshwar."
            currentPath="/terms-and-conditions"
            sections={SECTIONS}
        >
            <LegalSection id="two-wheelers" title="1. Two-Wheeler Rentals (Bikes & Scooters)">
                <ul className="list-disc pl-5 space-y-2">
                    <li>
                        <strong>Minimum Age &amp; Valid Licence:</strong> Riders must be at least <strong>18+ years old</strong> and
                        present a valid, original Indian Driving Licence (<code>MCWG</code> for geared motorcycles / <code>MCWOG</code>{' '}
                        for gearless scooters) or a valid International Driving Permit (IDP) at pickup. Digital copies alone without
                        verified original/DigiLocker validation are not accepted.
                    </li>
                    <li>
                        <strong>Mandatory ISI Helmet:</strong> One complimentary ISI-certified helmet is provided per booking. Both
                        rider and pillion must wear helmets at all times under Indian Motor Vehicles Rules.
                    </li>
                    <li>
                        <strong>₹0 Security Deposit &amp; ₹100/hr Late Return Fee:</strong> Verified bookings enjoy a{' '}
                        <strong className="tabular-nums">₹0</strong> refundable security deposit. Overdue returns incur a{' '}
                        <strong className="tabular-nums">₹100 / hour</strong> late return fee unless extended in advance with hub approval.
                    </li>
                    <li>
                        <strong>Same-to-Same Fuel Policy:</strong> Vehicles are handed over with recorded fuel level and must be
                        returned with the same fuel level. Fuel shortages are billed at prevailing pump rates.
                    </li>
                    <li>
                        <strong>Traffic Challans &amp; Prohibited Use:</strong> Riders are solely responsible for all traffic
                        violations, speed-camera e-challans, and parking fines during the rental period. Commercial delivery use,
                        racing, stunts, off-road beach riding, and riding under the influence of alcohol/intoxicants are strictly prohibited.
                    </li>
                    <li>
                        <strong>Coastal Riding Boundaries:</strong> Unless pre-approved in writing by the branch manager, bikes
                        rented in Honnavar/Murudeshwar must remain within permitted Coastal Karnataka &amp; Uttara Kannada touring corridors.
                    </li>
                </ul>
            </LegalSection>

            <LegalSection id="cabs" title="2. Chauffeur Cabs & Station Taxis">
                <ul className="list-disc pl-5 space-y-2">
                    <li>
                        <strong>Tariff Calculation:</strong> Local point-to-point, railway/airport transfers, and outstation trips
                        are billed per the confirmed package or per-km tariff + minimum daily km allowance shown at booking.
                    </li>
                    <li>
                        <strong>Tolls, Parking &amp; Interstate Permits:</strong> Highway tolls, temple/beach parking fees, and
                        interstate entry taxes (if crossing into Goa/other states) are payable directly at actuals unless explicitly
                        bundled in your quote.
                    </li>
                    <li>
                        <strong>Driver Duty Rules:</strong> Chauffeurs adhere to safe highway speed limits and statutory rest hours.
                        Night-driving allowances apply where disclosed on outstation itineraries.
                    </li>
                </ul>
            </LegalSection>

            <LegalSection id="homestays-activities" title="3. Honnavar Homestays & Coastal Activities">
                <ul className="list-disc pl-5 space-y-2">
                    <li>
                        <strong>Homestay Check-In &amp; Check-Out:</strong> Standard check-in is <strong className="tabular-nums">12:00 PM</strong>{' '}
                        and check-out is <strong className="tabular-nums">11:00 AM</strong>. Valid Government Photo ID is mandatory
                        for every adult guest at check-in, and maximum room occupancy limits must be respected.
                    </li>
                    <li>
                        <strong>Sharavathi Backwater Boating (₹1,500/person):</strong> Life jackets are mandatory throughout the
                        cruise. Boarding is subject to river tide and local weather clearance.
                    </li>
                    <li>
                        <strong>Netrani Scuba Diving (₹3,500/person):</strong> Participants must complete the standard medical fitness
                        declaration and follow certified instructor briefings. All marine trips are strictly subject to{' '}
                        <strong>Indian Coast Guard &amp; weather safety clearance</strong>.
                    </li>
                </ul>
            </LegalSection>

            <LegalSection id="pricing-gst" title="4. Transparent Pricing & SAC 997311 Inclusive GST">
                <p>
                    All displayed vehicle and service tariffs are <strong>inclusive of GST</strong>—there are zero hidden tax
                    surcharges added at checkout. Under <strong>SAC 997311</strong>, G K Whizwheels Rental Bike automatically extracts and
                    records the applicable GST slab inside your round-figure tariff on every tax invoice:
                </p>
                <ul className="list-disc pl-5 space-y-1.5 tabular-nums">
                    <li><strong>18% GST:</strong> Petrol / CNG Motorcycles &amp; Scooters (up to 350cc)</li>
                    <li><strong>40% GST:</strong> Petrol Motorcycles (above 350cc)</li>
                    <li><strong>5% GST:</strong> Electric Bikes &amp; Scooters (EVs)</li>
                </ul>
            </LegalSection>

            <LegalSection id="liability" title="5. Liability & Governing Law">
                <p>
                    All bookings are governed by the laws of India, with exclusive jurisdiction vested in the competent courts of{' '}
                    <strong>Honnavar / Uttara Kannada, Karnataka</strong>.
                </p>
            </LegalSection>
        </LegalPageLayout>
    );
}
