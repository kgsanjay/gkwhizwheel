<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('booking_items', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('booking_id')->constrained('bookings')->cascadeOnDelete();
            $table->foreignId('bike_id')->constrained('bikes')->cascadeOnDelete();
            $table->foreignId('bike_model_id')->nullable()->constrained('bike_models')->nullOnDelete();
            $table->decimal('base_amount', 10, 2)->default(0);
            $table->decimal('pricing_adjustments_amount', 10, 2)->default(0);
            $table->decimal('one_way_fee_amount', 10, 2)->default(0);
            $table->decimal('discount_amount', 10, 2)->default(0);
            $table->decimal('total_amount', 10, 2)->default(0);
            $table->json('price_breakdown_json')->nullable();
            $table->unsignedInteger('odometer_handover')->nullable();
            $table->unsignedInteger('odometer_return')->nullable();
            $table->timestamp('physical_dl_verified_at')->nullable();
            $table->timestamps();

            $table->unique(['booking_id', 'bike_id']);
            $table->index('bike_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('booking_items');
    }
};
