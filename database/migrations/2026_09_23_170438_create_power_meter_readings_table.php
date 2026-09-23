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
        Schema::create('power_meter_readings', function (Blueprint $table) {
            $table->id();

            // Tegangan / Voltage (V)
            $table->double('v_r')->nullable();
            $table->double('v_s')->nullable();
            $table->double('v_t')->nullable();

            // Arus / Current (A)
            $table->double('a_r')->nullable();
            $table->double('a_s')->nullable();
            $table->double('a_t')->nullable();

            // Daya Aktif / Active Power (kW)
            $table->double('kw_r')->nullable();
            $table->double('kw_s')->nullable();
            $table->double('kw_t')->nullable();
            $table->double('kw_total')->nullable();

            // Daya Semu / Apparent Power (kVA)
            $table->double('kva_r')->nullable();
            $table->double('kva_s')->nullable();
            $table->double('kva_t')->nullable();
            $table->double('kva_total')->nullable();

            // Daya Reaktif / Reactive Power (kVAR)
            $table->double('kvar_r')->nullable();
            $table->double('kvar_s')->nullable();
            $table->double('kvar_t')->nullable();
            $table->double('kvar_total')->nullable();

            // Power Factor (Cos Phi)
            $table->double('pf_r')->nullable();
            $table->double('pf_s')->nullable();
            $table->double('pf_t')->nullable();
            $table->double('pf_total')->nullable();

            // Frekuensi / Frequency (Hz)
            $table->double('freq')->nullable();

            // Metadata & Device Info
            $table->string('device_name')->default('FORT FCN300-3E4Y');
            $table->unsignedInteger('slave_id')->default(1);
            $table->string('port')->nullable();
            $table->json('raw_data')->nullable();
            $table->timestamp('recorded_at')->nullable()->index();

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('power_meter_readings');
    }
};
