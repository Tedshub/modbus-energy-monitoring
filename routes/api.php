<?php

use App\Http\Controllers\Api\PowerMeterReadingController;
use Illuminate\Support\Facades\Route;

Route::prefix('power-meter-readings')->group(function () {
    Route::get('/', [PowerMeterReadingController::class, 'index'])->name('api.power-meter.index');
    Route::post('/', [PowerMeterReadingController::class, 'store'])->name('api.power-meter.store');
    Route::get('/latest', [PowerMeterReadingController::class, 'latest'])->name('api.power-meter.latest');
});
