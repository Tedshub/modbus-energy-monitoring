<?php

use App\Http\Controllers\Api\DeviceStatusController;
use App\Http\Controllers\Api\PowerMeterReadingController;
use Illuminate\Support\Facades\Route;

Route::prefix('power-meter-readings')->group(function () {
    Route::get('/analytics', [PowerMeterReadingController::class, 'analytics'])->name('api.power-meter.analytics');
    Route::get('/', [PowerMeterReadingController::class, 'index'])->name('api.power-meter.index');
    Route::post('/', [PowerMeterReadingController::class, 'store'])->name('api.power-meter.store');
    Route::post('/sync', [PowerMeterReadingController::class, 'sync'])->name('api.power-meter.sync');
    Route::get('/latest', [PowerMeterReadingController::class, 'latest'])->name('api.power-meter.latest');
});

Route::prefix('device-status')->group(function () {
    Route::get('/', [DeviceStatusController::class, 'show'])->name('api.device-status.show');
    Route::post('/heartbeat', [DeviceStatusController::class, 'heartbeat'])->name('api.device-status.heartbeat');
    Route::post('/offline', [DeviceStatusController::class, 'offline'])->name('api.device-status.offline');
});
