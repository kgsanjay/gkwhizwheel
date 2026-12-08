<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Enums\BikeDocumentType;
use App\Http\Requests\Admin\Concerns\ValidatesBikeModelAssignment;
use App\Enums\BikeStatus;
use App\Enums\FuelType;
use App\Enums\Transmission;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Enum;
use Illuminate\Validation\Rule;

class StoreBikeRequest extends FormRequest
{
    use ValidatesBikeModelAssignment;

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()?->can('create', \App\Models\Bike::class) ?? false;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $allowedStores = $this->user()?->getAuthorizedStoreIds();
        $storeRule = $allowedStores === null ? [] : [Rule::in($allowedStores)];

        return [
            'category_id' => ['required', 'integer', 'exists:bike_categories,id'],
            'bike_model_id' => ['nullable', 'integer', 'exists:bike_models,id'],
            'current_store_id' => ['required', 'integer', 'exists:stores,id', ...$storeRule],
            'home_store_id' => ['required', 'integer', 'exists:stores,id', ...$storeRule],
            'brand' => ['required', 'string', 'max:100'],
            'model_name' => ['required', 'string', 'max:100'],
            'registration_number' => ['required', 'string', 'max:30', 'unique:bikes,registration_number'],
            'fuel_type' => ['required', new Enum(FuelType::class)],
            'sac_code' => ['nullable', 'string', 'max:10'],
            'gst_rate' => ['nullable', 'numeric', 'in:5,18,40'],
            'transmission' => ['required', new Enum(Transmission::class)],
            'base_daily_rate_override' => ['nullable', 'numeric', 'min:0'],
            'deposit_amount_override' => ['nullable', 'numeric', 'min:0'],
            'odometer_reading' => ['nullable', 'integer', 'min:0'],
            'status' => ['nullable', new Enum(BikeStatus::class)],
            'next_service_due_date' => ['nullable', 'date'],
            'insurance_expiry' => ['nullable', 'date'],
            'puc_expiry' => ['nullable', 'date'],
            'last_service_km' => ['nullable', 'integer', 'min:0'],
            'next_service_km' => ['nullable', 'integer', 'min:0'],
            'primary_image' => ['nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'mimetypes:image/jpeg,image/png,image/webp', 'max:5120'],
            'images' => ['nullable', 'array'],
            'images.*' => ['file', 'image', 'mimes:jpg,jpeg,png,webp', 'mimetypes:image/jpeg,image/png,image/webp', 'max:5120'],
            'documents' => ['nullable', 'array'],
            'documents.*.document_type' => ['required_with:documents', new Enum(BikeDocumentType::class)],
            'documents.*.file' => ['required_with:documents', 'file', 'mimes:pdf,jpg,jpeg,png', 'mimetypes:application/pdf,image/jpeg,image/png', 'max:10240'],
            'documents.*.issue_date' => ['nullable', 'date'],
            'documents.*.expiry_date' => ['nullable', 'date'],
            'documents.*.verified' => ['nullable', 'boolean'],
        ];
    }

    public function after(): array
    {
        return [fn (\Illuminate\Validation\Validator $validator) => $this->validateBikeModelAssignment($validator)];
    }
}
