<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1\Customer;

use App\Enums\KycDocumentType;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Customer\UploadKycDocumentRequest;
use App\Http\Resources\KycDocumentResource;
use App\Models\KycDocument;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

class CustomerKycController extends Controller
{
    /**
     * List all KYC documents belonging to the authenticated customer.
     */
    public function index(Request $request): JsonResponse
    {
        $documents = $request->user()->kycDocuments()->latest()->get();

        return response()->json([
            'success' => true,
            'data' => KycDocumentResource::collection($documents),
            'message' => '',
        ]);
    }

    /**
     * Download a customer KYC document after verifying ownership or admin/staff role.
     */
    public function download(int $id, Request $request): Response
    {
        $user = $request->user();
        $document = KycDocument::findOrFail($id);

        $isOwner = $user !== null && (int) $document->user_id === (int) $user->id;
        $isStaffOrAdmin = $user !== null && $user->role === UserRole::SUPER_ADMIN;
        if ($user !== null && in_array($user->role, [UserRole::STORE_MANAGER, UserRole::STAFF], true)) {
            $storeIds = $user->getAuthorizedStoreIds();
            $isStaffOrAdmin = $storeIds !== null && \App\Models\Booking::query()
                ->where('user_id', $document->user_id)
                ->where(function ($query) use ($storeIds): void {
                    $query->whereIn('pickup_store_id', $storeIds)
                        ->orWhereIn('return_store_id', $storeIds);
                })->exists();
        }

        if (! $isOwner && ! $isStaffOrAdmin) {
            abort(403, 'Unauthorized access to KYC document.');
        }

        if ($document->file_path && Storage::disk('local')->exists($document->file_path)) {
            return Storage::disk('local')->download($document->file_path);
        }

        if ($document->file_path && Storage::exists($document->file_path)) {
            return Storage::download($document->file_path);
        }

        abort(404, 'KYC document file not found.');
    }

    /**
     * Online KYC uploads are disabled; physical DL verification happens at hub handover.
     */
    public function store(Request $request): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => 'Online KYC uploads are no longer required. Please bring your original Driving Licence for physical verification at pickup.',
        ], 410);
    }
}
