<?php

use App\Http\Controllers\KwhMonthController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\RowDataController;
use App\Models\PowerMeterReading;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    $latestPanelA = PowerMeterReading::whereIn('device_name', ['Panel A', 'Panel LVMDP'])
        ->latest('recorded_at')
        ->latest('id')
        ->first(['port', 'slave_id']);

    $latestPanelB = PowerMeterReading::whereIn('device_name', ['Panel B', 'Panel Distribusi AC'])
        ->latest('recorded_at')
        ->latest('id')
        ->first(['port', 'slave_id']);

    return Inertia::render('Welcome', [
        'canLogin' => Route::has('login'),
        'canRegister' => Route::has('register'),
        'laravelVersion' => Application::VERSION,
        'phpVersion' => PHP_VERSION,
        'latestPanelPorts' => [
            'panel_a' => [
                'port' => $latestPanelA?->port ?: '—',
                'slave_id' => $latestPanelA?->slave_id ?? 1,
            ],
            'panel_b' => [
                'port' => $latestPanelB?->port ?: '—',
                'slave_id' => $latestPanelB?->slave_id ?? 1,
            ],
        ],
    ]);
});

Route::get('/dashboard', function () {
    return Inertia::render('Dashboard');
})->middleware(['auth', 'verified'])->name('dashboard');

Route::get('/kwh-month', [KwhMonthController::class, 'index'])
    ->middleware(['auth', 'verified'])
    ->name('kwh-month');

Route::get('/kwh-per-month', function () {
    return redirect()->route('kwh-month');
});

Route::get('/kwh', function () {
    return redirect()->route('kwh-month');
});

Route::get('/row-data', [RowDataController::class, 'index'])
    ->middleware(['auth', 'verified'])
    ->name('row-data');

Route::get('/row-data/export', [RowDataController::class, 'export'])
    ->middleware(['auth', 'verified'])
    ->name('row-data.export');

Route::get('/raw-data', function () {
    return redirect()->route('row-data');
});

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';
