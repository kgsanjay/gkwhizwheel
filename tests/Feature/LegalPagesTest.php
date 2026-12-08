<?php

declare(strict_types=1);

use Inertia\Testing\AssertableInertia as Assert;

test('all DPDP and rider legal pages render successfully with HTTP 200', function (string $uri, string $component): void {
    $this->get($uri)
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component($component));
})->with([
    'privacy policy' => ['/privacy-policy', 'Privacy'],
    'terms and conditions' => ['/terms-and-conditions', 'Terms'],
    'refund policy' => ['/refund-policy', 'Legal/RefundPolicy'],
    'rider safety and kyc' => ['/rider-safety-kyc', 'Legal/RiderSafetyKyc'],
    'cookie policy' => ['/cookie-policy', 'Legal/CookiePolicy'],
]);

test('sitemap.xml includes all 5 legal policy URLs', function (): void {
    $response = $this->get('/sitemap.xml');

    $response->assertOk();
    $response->assertSee('/privacy-policy', false);
    $response->assertSee('/terms-and-conditions', false);
    $response->assertSee('/refund-policy', false);
    $response->assertSee('/rider-safety-kyc', false);
    $response->assertSee('/cookie-policy', false);
});
