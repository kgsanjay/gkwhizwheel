import React from 'react';
import LegalPageLayout, { LegalSection } from '@/Components/Legal/LegalPageLayout';

const SECTIONS = [
    { id: 'essential-cookies', label: '1. Essential Session & Security' },
    { id: 'pwa-cache', label: '2. PWA Offline Cache (sw.js)' },
    { id: 'local-storage', label: '3. Local Preferences' },
    { id: 'no-tracking', label: '4. Non-Tracking Stance' },
];

export default function CookiePolicy() {
    return (
        <LegalPageLayout
            title="Cookie & Local Storage Policy"
            seoTitle="Cookie & Local Storage Policy | G K Whizwheels Rental Bike"
            seoDescription="Plain-English explanation of essential session cookies, PWA offline cache (sw.js), and our zero third-party ad-tracking policy."
            eyebrow="Privacy-First Storage"
            subtitle="Plain-English summary of the essential cookies and browser storage G K Whizwheels Rental Bike uses to keep bookings secure and offline passes fast."
            currentPath="/cookie-policy"
            sections={SECTIONS}
        >
            <LegalSection id="essential-cookies" title="1. Essential Session & Security Cookies">
                <p>
                    We use strictly necessary first-party HTTP cookies to keep your booking session active, protect forms against
                    Cross-Site Request Forgery (<code>XSRF-TOKEN</code>), and authenticate your customer or staff session securely.
                    The site cannot process bookings or PhonePe checkouts without these essential cookies.
                </p>
            </LegalSection>

            <LegalSection id="pwa-cache" title="2. Progressive Web App (PWA) Offline Cache (sw.js)">
                <p>
                    Our Service Worker (<code>/sw.js</code>) caches static UI assets and your QR Ground Pass shell locally on your
                    device so your pass loads reliably even in low-connectivity coastal areas like beaches or backwaters.
                </p>
            </LegalSection>

            <LegalSection id="local-storage" title="3. Browser Local Storage Preferences">
                <p>
                    We store lightweight UI preferences in <code>localStorage</code>—such as your dark/light theme choice (
                    <code>whizwheel_color_mode</code>) and your cookie notice acknowledgement—so pages render without flicker.
                </p>
            </LegalSection>

            <LegalSection id="no-tracking" title="4. Zero Third-Party Ad-Tracking Stance">
                <p>
                    G K Whizwheels Rental Bike does <strong>not</strong> sell your browsing behaviour or run invasive third-party cross-site
                    advertising trackers. You can clear cookies or reset site storage anytime via your browser settings or our
                    footer <em>Cookie Settings</em> link.
                </p>
            </LegalSection>
        </LegalPageLayout>
    );
}
