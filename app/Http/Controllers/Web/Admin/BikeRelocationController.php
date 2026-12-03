<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web\Admin;

use App\Enums\BikeStatus;
use App\Enums\BookingStatus;
use App\Enums\StoreStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Bike;
use App\Models\BikeRelocationTask;
use App\Models\Store;
use App\Services\BikeLocationSchedule;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class BikeRelocationController extends Controller
{
    public function index(Request $request): JsonResponse|Response
    {
        $user = $request->user();
        abort_unless(in_array($user?->role, [UserRole::SUPER_ADMIN, UserRole::STORE_MANAGER, UserRole::STAFF], true), 403);

        $query = BikeRelocationTask::query()->with(['bike', 'affectedBooking'])
            ->whereIn('status', ['open', 'in_transit']);
        if ($user->role !== UserRole::SUPER_ADMIN) {
            $accessibleStores = $user->accessibleStoreIds();
            $query->where(function ($q) use ($accessibleStores) {
                $q->whereIn('required_store_id', $accessibleStores)
                  ->orWhereIn('from_store_id', $accessibleStores);
            });
        }
        if ($request->filled('store_id')) {
            $requestedStore = $request->integer('store_id');
            if ($user->role !== UserRole::SUPER_ADMIN) {
                abort_unless(in_array($requestedStore, $user->accessibleStoreIds(), true), 403);
            }
            $query->where(function ($q) use ($requestedStore) {
                $q->where('required_store_id', $requestedStore)
                  ->orWhere('from_store_id', $requestedStore);
            });
        }

        $tasks = $query->orderBy('id')->paginate(20);
        $items = $tasks->getCollection()->map(fn (BikeRelocationTask $task): array => [
            'id' => $task->id,
            'status' => $task->status,
            'bike_id' => $task->bike_id,
            'bike_registration' => $task->bike?->registration_number,
            'affected_booking_id' => $task->affected_booking_id,
            'affected_booking_reference' => $task->affectedBooking?->booking_reference,
            'from_store_id' => $task->from_store_id,
            'required_store_id' => $task->required_store_id,
            'pickup_date' => $task->affectedBooking?->start_date?->toDateString(),
        ])->all();

        if (! $request->expectsJson()) {
            return Inertia::render('Admin/Relocations/Index', $this->getIndexProps($request));
        }

        return response()->json([
            'success' => true,
            'data' => $items,
            'meta' => ['total' => $tasks->total(), 'current_page' => $tasks->currentPage()],
        ]);
    }

    public function getIndexProps(Request $request): array
    {
        $user = $request->user();
        abort_unless(in_array($user?->role, [UserRole::SUPER_ADMIN, UserRole::STORE_MANAGER, UserRole::STAFF], true), 403);

        $query = BikeRelocationTask::query()->with(['bike', 'affectedBooking'])
            ->whereIn('status', ['open', 'in_transit']);
        if ($user->role !== UserRole::SUPER_ADMIN) {
            $accessibleStores = $user->accessibleStoreIds();
            $query->where(function ($q) use ($accessibleStores) {
                $q->whereIn('required_store_id', $accessibleStores)
                  ->orWhereIn('from_store_id', $accessibleStores);
            });
        }
        if ($request->filled('store_id')) {
            $requestedStore = $request->integer('store_id');
            if ($user->role !== UserRole::SUPER_ADMIN) {
                abort_unless(in_array($requestedStore, $user->accessibleStoreIds(), true), 403);
            }
            $query->where(function ($q) use ($requestedStore) {
                $q->where('required_store_id', $requestedStore)
                  ->orWhere('from_store_id', $requestedStore);
            });
        }

        $tasks = $query->orderBy('id')->paginate(20);
        $items = $tasks->getCollection()->map(fn (BikeRelocationTask $task): array => [
            'id' => $task->id,
            'status' => $task->status,
            'bike_id' => $task->bike_id,
            'bike_registration' => $task->bike?->registration_number,
            'affected_booking_id' => $task->affected_booking_id,
            'affected_booking_reference' => $task->affectedBooking?->booking_reference,
            'from_store_id' => $task->from_store_id,
            'required_store_id' => $task->required_store_id,
            'pickup_date' => $task->affectedBooking?->start_date?->toDateString(),
        ])->all();

        $stores = Store::where('status', StoreStatus::ACTIVE)
            ->when(
                $user->role !== UserRole::SUPER_ADMIN,
                fn ($query) => $query->whereIn('id', $user->accessibleStoreIds())
            )
            ->orderBy('name')->get(['id', 'name', 'city']);

        return [
            'tasks' => [
                'data' => $items,
                'current_page' => $tasks->currentPage(),
                'last_page' => $tasks->lastPage(),
                'total' => $tasks->total(),
            ],
            'stores' => $stores,
            'filters' => ['store_id' => $request->query('store_id')],
            'can_confirm' => $user->role === UserRole::SUPER_ADMIN,
        ];
    }

    /**
     * Superadmin confirms physical receipt AFTER staff actually transfers the bike.
     * Never update a customer's booking or auto-claim a transfer has occurred.
     */
    public function confirmReceipt(int $id, Request $request, BikeLocationSchedule $schedule): JsonResponse|RedirectResponse
    {
        abort_unless($request->user()?->role === UserRole::SUPER_ADMIN, 403);
        $validated = $request->validate([
            'physical_receipt_confirmed' => ['required', 'accepted'],
            'destination_store_id' => ['required', 'integer', 'exists:stores,id'],
        ]);

        return DB::transaction(function () use ($id, $request, $validated, $schedule): JsonResponse|RedirectResponse {
            $task = BikeRelocationTask::whereKey($id)->lockForUpdate()->firstOrFail();
            if ($task->status !== 'open') {
                throw ValidationException::withMessages(['task' => 'This relocation has already been resolved.']);
            }

            $bike = Bike::whereKey($task->bike_id)->lockForUpdate()->firstOrFail();
            $destinationId = (int) $validated['destination_store_id'];
            if ($destinationId !== (int) $task->required_store_id
                || (int) $bike->current_store_id !== (int) $task->from_store_id
                || $bike->status !== BikeStatus::AVAILABLE) {
                throw ValidationException::withMessages([
                    'destination_store_id' => 'The bike location, status or destination no longer matches this task.',
                ]);
            }

            $destination = Store::findOrFail($destinationId);
            if ($destination->status !== StoreStatus::ACTIVE) {
                throw ValidationException::withMessages(['destination_store_id' => 'The receiving branch must be active.']);
            }

            $affected = $task->affectedBooking;
            if ($affected === null || $affected->bike_id !== $bike->id
                || $affected->status !== BookingStatus::CONFIRMED
                || $affected->start_date->toDateString() < now()->toDateString()) {
                throw ValidationException::withMessages(['task' => 'The affected reservation must be a future confirmed booking.']);
            }

            $oldStoreId = (int) $bike->current_store_id;
            $bike->update(['current_store_id' => $destinationId]);

            // Reject the purported transfer if another earlier reservation still
            // cannot be fulfilled. The transaction rolls back the bike's location.
            if ($schedule->firstUnfulfillableReservation($bike) !== null) {
                throw ValidationException::withMessages([
                    'task' => 'The transfer would leave another upcoming reservation unfulfillable.',
                ]);
            }

            $task->update(['status' => 'resolved']);
            ActivityLog::create([
                'user_id' => $request->user()->id,
                'store_id' => $destinationId,
                'action' => 'bike_relocation_receipt_confirmed',
                'subject_type' => BikeRelocationTask::class,
                'subject_id' => (string) $task->id,
                'old_values' => ['current_store_id' => $oldStoreId, 'status' => 'open'],
                'new_values' => [
                    'current_store_id' => $destinationId,
                    'status' => 'resolved',
                    'bike_id' => $bike->id,
                    'affected_booking_id' => $task->affected_booking_id,
                ],
            ]);

            if (! $request->expectsJson()) {
                return redirect()->route('admin.relocations.index')
                    ->with('success', 'Bike receipt confirmed and relocation task resolved.');
            }

            return response()->json([
                'success' => true,
                'data' => [
                    'task_id' => $task->id,
                    'status' => $task->status,
                    'bike_id' => $bike->id,
                    'current_store_id' => $bike->current_store_id,
                ],
            ]);
        });
    }
    /**
     * Close a no-longer-actionable alert without changing physical bike location.
     * Only a superadmin may dismiss and only after its associated pickup is
     * cancelled, expired, a no-show, returned or completed.
     */
    public function dismiss(int $id, Request $request): JsonResponse|RedirectResponse
    {
        abort_unless($request->user()?->role === UserRole::SUPER_ADMIN, 403);
        $validated = $request->validate([
            'reason' => ['required', 'string', 'min:10', 'max:500'],
        ]);

        return DB::transaction(function () use ($id, $request, $validated): JsonResponse|RedirectResponse {
            $task = BikeRelocationTask::whereKey($id)->lockForUpdate()->firstOrFail();
            if ($task->status !== 'open') {
                throw ValidationException::withMessages(['task' => 'This relocation is no longer open.']);
            }

            $affected = $task->affectedBooking;
            $inactiveStatuses = [
                BookingStatus::CANCELLED,
                BookingStatus::EXPIRED,
                BookingStatus::NO_SHOW,
                BookingStatus::RETURNED,
                BookingStatus::COMPLETED,
            ];
            if ($affected !== null && ! in_array($affected->status, $inactiveStatuses, true)) {
                throw ValidationException::withMessages([
                    'task' => 'This reservation is still active. Confirm receipt or arrange a relocation instead.',
                ]);
            }

            $task->update(['status' => 'dismissed']);
            ActivityLog::create([
                'user_id' => $request->user()->id,
                'store_id' => $task->required_store_id,
                'action' => 'bike_relocation_dismissed',
                'subject_type' => BikeRelocationTask::class,
                'subject_id' => (string) $task->id,
                'old_values' => ['status' => 'open'],
                'new_values' => [
                    'status' => 'dismissed',
                    'reason' => $validated['reason'],
                    'affected_booking_id' => $task->affected_booking_id,
                ],
            ]);

            if (! $request->expectsJson()) {
                return redirect()->route('admin.relocations.index')
                    ->with('success', 'Obsolete relocation alert dismissed.');
            }

            return response()->json([
                'success' => true,
                'data' => ['task_id' => $task->id, 'status' => 'dismissed'],
            ]);
        });
    }

    /**
     * Floor Manager/Staff updates relocation task status (in_transit or completed/resolved).
     */
    public function updateStatus(int $id, Request $request): JsonResponse|RedirectResponse
    {
        $user = $request->user();
        abort_unless($user && in_array($user->role, [UserRole::SUPER_ADMIN, UserRole::STORE_MANAGER, UserRole::STAFF], true), 403);

        $validated = $request->validate([
            'status' => ['required', 'string', 'in:in_transit,completed,resolved'],
        ]);

        $targetStatus = $validated['status'];
        if ($targetStatus === 'completed') {
            $targetStatus = 'resolved';
        }

        if ($targetStatus === 'resolved' && $user->role !== UserRole::SUPER_ADMIN) {
            abort(403, 'Only SuperAdmin can confirm receipt and relocate a bike to the destination branch.');
        }

        return DB::transaction(function () use ($id, $user, $targetStatus, $request): JsonResponse|RedirectResponse {
            $task = BikeRelocationTask::whereKey($id)->lockForUpdate()->firstOrFail();

            if (! in_array($task->status, ['open', 'in_transit'], true)) {
                throw ValidationException::withMessages(['task' => 'This relocation task has already been concluded.']);
            }

            if ($user->role !== UserRole::SUPER_ADMIN) {
                $accessible = $user->accessibleStoreIds();
                if (! in_array((int) $task->from_store_id, $accessible, true) && ! in_array((int) $task->required_store_id, $accessible, true)) {
                    abort(403, 'Unauthorized store relocation task.');
                }
            }

            $oldStatus = $task->status;
            $task->update(['status' => $targetStatus]);

            if ($targetStatus === 'resolved') {
                $bike = Bike::whereKey($task->bike_id)->lockForUpdate()->first();
                if ($bike) {
                    $bike->update(['current_store_id' => $task->required_store_id]);
                }
            }

            ActivityLog::create([
                'user_id' => $user->id,
                'store_id' => $task->required_store_id,
                'action' => 'bike_relocation_status_updated',
                'subject_type' => BikeRelocationTask::class,
                'subject_id' => (string) $task->id,
                'old_values' => ['status' => $oldStatus],
                'new_values' => ['status' => $targetStatus, 'bike_id' => $task->bike_id],
            ]);

            if (! $request->expectsJson()) {
                return redirect()->route('admin.relocations.index')
                    ->with('success', "Relocation task updated to {$targetStatus}.");
            }

            return response()->json([
                'success' => true,
                'data' => [
                    'task_id' => $task->id,
                    'status' => $task->status,
                    'bike_id' => $task->bike_id,
                ],
            ]);
        });
    }
}
