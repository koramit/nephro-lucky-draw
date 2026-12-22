<?php

use App\Http\Controllers\ActivityController;
use App\Http\Controllers\HomeController;
use Illuminate\Support\Facades\Route;

Route::get('/', HomeController::class)->name('home');

Route::middleware(['auth', 'can:manage-local-account', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');
});

Route::middleware(['auth', 'can:manage-local-account'])->group(__DIR__.'/settings.php');

Route::middleware('auth')->controller(ActivityController::class)->prefix('a')->name('activities.')->group(function () {
    Route::post('/', 'store')->name('store');
    Route::get('{activity}', 'show')->name('show');
    Route::get('{activity}/history.xlsx', 'exportHistory')->name('exportHistory');
    Route::get('{activity}/edit', 'edit')->name('edit');
    Route::patch('{activity}', 'update')->name('update');
    Route::delete('{activity}', 'destroy')->name('destroy');
    Route::post('{activity}/draw', 'draw')->name('draw');
});
