<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class CachePublicResponse
{
    /**
     * Add short edge/browser cache headers for anonymous GET requests to public catalog pages.
     */
    public function handle(Request $request, Closure $next): Response
    {
        /** @var Response $response */
        $response = $next($request);

        if (
            ! $request->isMethod('GET')
            || $request->header('X-Inertia')
            || Auth::guard('web')->check()
            || Auth::guard('admin')->check()
            || $response->getStatusCode() !== 200
        ) {
            return $response;
        }

        $isPublicCatalog = $request->is('/')
            || $request->is('bikes*')
            || $request->is('services*')
            || $request->is('explore*')
            || $request->is('honnavar*')
            || $request->is('murudeshwar*');

        if ($isPublicCatalog) {
            $response->headers->set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
        }

        return $response;
    }
}
