<?php

namespace App\Providers;

use App\Actions\Fortify\AuthenticateEmployee;
use App\Models\User;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Laravel\Fortify\Fortify;

class FortifyServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        Fortify::authenticateUsing(new AuthenticateEmployee);
        Fortify::loginView(fn () => Inertia::render('auth/login', [
            'forgotPasswordUrl' => config('services.simed.forgot_password_url'),
        ]));
        Fortify::confirmPasswordView(fn (Request $request) => $request->user()->employee_id === null
            ? Inertia::render('auth/confirm-password')
            : to_route('home'));
        Fortify::confirmPasswordsUsing(fn (User $user, ?string $password): bool => $user->employee_id === null
            && $user->password !== null
            && $password !== null
            && Hash::check($password, $user->password));

        Gate::define('manage-local-account', fn (User $user): bool => $user->employee_id === null);

        RateLimiter::for('login', function (Request $request) {
            $login = $request->input('login');
            $key = is_string($login) ? Str::lower($login) : '';

            return Limit::perMinute(5)->by($key.'|'.$request->ip())
                ->response(fn () => $request->expectsJson()
                    ? response()->json(['message' => 'Too many attempts.'], 429)
                    : back()->withErrors(['login' => 'ลองเข้าสู่ระบบหลายครั้งเกินไป กรุณารอ 1 นาที']));
        });
    }
}
