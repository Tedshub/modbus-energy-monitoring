<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Menambahkan unique composite index pada kolom (device_name, slave_id, recorded_at).
 *
 * Tujuan: Mencegah duplikasi data saat batch sync dilakukan berulang kali,
 * misalnya ketika sinkronisasi offline gagal di tengah jalan dan dicoba ulang,
 * atau saat terjadi race condition antara send_reading() dan auto-sync.
 *
 * Dengan constraint ini, backend akan menolak insert jika kombinasi
 * (device_name + slave_id + recorded_at) sudah ada di database,
 * sehingga data offline yang sudah pernah ter-sync tidak akan ter-duplikasi.
 */
return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('power_meter_readings', function (Blueprint $table) {
            // Unique index pada kombinasi device + slave + waktu pembacaan.
            // Pastikan tidak ada baris duplikat dengan waktu & perangkat yang sama.
            $table->unique(['device_name', 'slave_id', 'recorded_at'], 'uq_device_slave_recorded_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('power_meter_readings', function (Blueprint $table) {
            $table->dropUnique('uq_device_slave_recorded_at');
        });
    }
};