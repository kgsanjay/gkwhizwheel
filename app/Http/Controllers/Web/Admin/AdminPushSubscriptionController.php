<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web\Admin;

use App\Http\Controllers\Controller;
use App\Models\StaffPushSubscription;
use App\Models\User;
use App\Services\StaffWebPushService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AdminPushSubscriptionController extends Controller
{
    public function subscribe(Request $request): JsonResponse
    {
        /** @var User|null $user */
        $user = Auth::guard('admin')->user();
        if (! $user || ! $user->isStaffOrAdmin()) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $validated = $request->validate([
            'endpoint' => ['required', 'url', 'max:2048'],
            'keys.p256dh' => ['required', 'string', 'max:512'],
            'keys.auth' => ['required', 'string', 'max:512'],
        ]);

        $branchId = $user->isSuperAdmin()
            ? ($request->session()->get('admin.active_store_id') ?: null)
            : $user->stores()->value('stores.id');

        $endpointHash = hash('sha256', $validated['endpoint']);

        $subscription = StaffPushSubscription::updateOrCreate(
            ['endpoint_hash' => $endpointHash],
            [
                'user_id' => $user->id,
                'branch_id' => is_numeric($branchId) ? (int) $branchId : null,
                'endpoint' => $validated['endpoint'],
                'public_key' => $validated['keys']['p256dh'],
                'auth_token' => $validated['keys']['auth'],
                'user_agent' => substr((string) $request->userAgent(), 0, 255) ?: null,
            ]
        );

        return response()->json([
            'ok' => true,
            'id' => $subscription->id,
        ]);
    }

    public function unsubscribe(Request $request): JsonResponse
    {
        /** @var User|null $user */
        $user = Auth::guard('admin')->user();
        if (! $user || ! $user->isStaffOrAdmin()) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $validated = $request->validate([
            'endpoint' => ['nullable', 'string', 'max:2048'],
        ]);

        $query = StaffPushSubscription::query()->where('user_id', $user->id);
        if (! empty($validated['endpoint'])) {
            $query->where('endpoint_hash', hash('sha256', $validated['endpoint']));
        }
        $query->delete();

        return response()->json(['ok' => true]);
    }

    public function test(Request $request, StaffWebPushService $pushService): JsonResponse
    {
        /** @var User|null $user */
        $user = Auth::guard('admin')->user();
        if (! $user || ! $user->isStaffOrAdmin()) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $sent = $pushService->sendToUser($user, [
            'title' => 'WhizWheel Live Push Alerts Active',
            'body' => 'You will receive instant alerts for new bookings and overdue rentals.',
            'url' => '/admin/bookings',
            'tag' => 'whizwheel-test-push',
        ]);

        return response()->json([
            'ok' => true,
            'sent' => $sent,
        ]);
    }
}
