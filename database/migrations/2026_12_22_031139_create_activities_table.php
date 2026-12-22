<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('activities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('creator_id')->constrained('users')->restrictOnDelete();
            $table->string('name')->nullable();
            $table->unsignedBigInteger('starts_at')->nullable();
            $table->unsignedBigInteger('ends_at')->nullable();
            $table->json('codes');
            $table->json('prizes');
            $table->string('miss')->nullable();
            $table->boolean('cancelled')->default(false);
            $table->timestamps();
        });
        Schema::create('activity_draws', function (Blueprint $table) {
            $table->id();
            $table->foreignId('activity_id')->constrained()->cascadeOnDelete();
            $table->string('code');
            $table->unsignedInteger('card');
            $table->unsignedInteger('prizeId')->nullable();
            $table->string('label');
            $table->unsignedBigInteger('drawnAt');
            $table->unique(['activity_id', 'code']);
            $table->unique(['activity_id', 'card']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('activity_draws');
        Schema::dropIfExists('activities');
    }
};
