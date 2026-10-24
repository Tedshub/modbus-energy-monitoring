<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('device_statuses', function (Blueprint $table) {
            $table->id();
            $table->boolean('is_online')->default(false);
            $table->string('device_name')->default('FORT FCN300-3E4Y');
            $table->timestamp('last_heartbeat_at')->nullable();
            $table->timestamp('last_sync_at')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamps();
        });

        // Seed initial single record (ID = 1)
        DB::table('device_statuses')->insert([
            'id' => 1,
            'is_online' => false,
            'device_name' => 'FORT FCN300-3E4Y',
            'last_heartbeat_at' => null,
            'last_sync_at' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('device_statuses');
    }
};
