<?php

use App\Http\Controllers\ProfileController;
use App\Http\Controllers\RowDataController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('Welcome', [
        'canLogin' => Route::has('login'),
        'canRegister' => Route::has('register'),
        'laravelVersion' => Application::VERSION,
        'phpVersion' => PHP_VERSION,
    ]);
});

Route::get('/dashboard', function () {
    return Inertia::render('Dashboard');
})->middleware(['auth', 'verified'])->name('dashboard');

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
