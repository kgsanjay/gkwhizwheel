<?php

declare(strict_types=1);

namespace App\Support\Csp;

use Spatie\Csp\Directive;
use Spatie\Csp\Keyword;
use Spatie\Csp\Policy;
use Spatie\Csp\Preset;

class WhizWheelCspPreset implements Preset
{
    public function configure(Policy $policy): void
    {
        $policy
            // Baseline restrictions
            ->add(Directive::DEFAULT, Keyword::SELF)
            ->add(Directive::BASE, Keyword::SELF)
            ->add(Directive::OBJECT, Keyword::NONE)
            ->add(Directive::MEDIA, Keyword::SELF)
            ->add(Directive::FRAME_ANCESTORS, Keyword::SELF)

            // Scripts: self, strict nonce-based inline execution, and verified CDNs (Google, Cloudflare Turnstile & Insights)
            ->add(Directive::SCRIPT, [
                Keyword::SELF,
                'https://*.googleapis.com',
                'https://*.gstatic.com',
                'https://challenges.cloudflare.com',
                'https://static.cloudflareinsights.com',
                'https://www.googletagmanager.com',
                'https://www.google-analytics.com',
                'https://www.googleadservices.com',
                'https://googleads.g.doubleclick.net',
            ])
            ->addNonce(Directive::SCRIPT)

            // Styles: self, Google Fonts, and unsafe-inline for MUI / Emotion dynamic runtime CSS
            ->add(Directive::STYLE, [
                Keyword::SELF,
                Keyword::UNSAFE_INLINE,
                'https://fonts.googleapis.com',
            ])

            // Fonts: self, Google Fonts woff2 binaries, and data: URIs
            ->add(Directive::FONT, [
                Keyword::SELF,
                'https://fonts.gstatic.com',
                'data:',
            ])

            // Images: self, data:, blob:, Unsplash CDN, OpenStreetMap, and Google Maps tiles
            ->add(Directive::IMG, [
                Keyword::SELF,
                'data:',
                'blob:',
                'https://images.unsplash.com',
                'https://*.tile.openstreetmap.org',
                'https://tile.openstreetmap.org',
                'https://*.googleapis.com',
                'https://*.gstatic.com',
                'https://*.google.com',
                'https://*.googleusercontent.com',
                '*.google.com',
                'https://www.google-analytics.com',
                'https://www.googletagmanager.com',
                'https://www.googleadservices.com',
                'https://googleads.g.doubleclick.net',
            ])

            // Network connections: self, PhonePe APIs, map tiles, geocoder, and Cloudflare telemetry/Turnstile
            ->add(Directive::CONNECT, [
                Keyword::SELF,
                'https://api.phonepe.com',
                'https://mercury.phonepe.com',
                'https://mercury-tst.phonepe.com',
                'https://*.tile.openstreetmap.org',
                'https://*.googleapis.com',
                'https://*.google.com',
                'https://nominatim.openstreetmap.org',
                'https://challenges.cloudflare.com',
                'https://cloudflareinsights.com',
                'https://www.google-analytics.com',
                'https://*.google-analytics.com',
                'https://analytics.google.com',
                'https://www.googletagmanager.com',
                'https://www.googleadservices.com',
                'https://googleads.g.doubleclick.net',
            ])

            // Frames & iframes: self, PhonePe checkout, Google, and Cloudflare Turnstile CAPTCHA challenge
            ->add(Directive::FRAME, [
                Keyword::SELF,
                'https://mercury.phonepe.com',
                'https://mercury-tst.phonepe.com',
                'https://challenges.cloudflare.com',
                '*.google.com',
            ])

            // Form actions: self, PhonePe gateway
            ->add(Directive::FORM_ACTION, [
                Keyword::SELF,
                'https://mercury.phonepe.com',
                'https://mercury-tst.phonepe.com',
            ]);
    }
}
