<?php

namespace App\Actions\Fortify;

use App\Models\User;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;

class AuthenticateEmployee
{
    public function __invoke(Request $request): User
    {
        $credentials = $request->validate([
            'login' => ['required', 'string', 'max:255'],
            'password' => ['required', 'string', 'max:4096'],
            'remember' => ['prohibited'],
        ]);

        $url = config('services.simed.authenticate_url');
        $token = config('services.simed.token');

        if (! is_string($url) || ! filter_var($url, FILTER_VALIDATE_URL) || ! str_starts_with($url, 'https://')
            || ! is_string($token) || blank($token)) {
            throw $this->unavailable();
        }

        try {
            $response = Http::withToken($token)->acceptJson()->withoutRedirecting()
                ->connectTimeout(3)->timeout(10)
                ->post($url, [
                    'login' => $credentials['login'],
                    'password' => $credentials['password'],
                ]);
        } catch (ConnectionException) {
            throw $this->unavailable();
        }

        if ($response->successful() && $response->json('ok') === true && $response->json('found') === false) {
            throw ValidationException::withMessages(['login' => 'ชื่อบัญชีหรือรหัสผ่านไม่ถูกต้อง']);
        }

        $code = $response->json('org_id');
        $name = $response->json('full_name');

        if (! $response->successful() || $response->json('ok') !== true || $response->json('found') !== true
            || ! is_string($code) || blank($code) || mb_strlen($code) > 255
            || ! is_string($name) || blank($name) || mb_strlen($name) > 255) {
            throw $this->unavailable();
        }

        $request->session()->forget('url.intended');

        $user = User::updateOrCreate(['employee_id' => trim($code)], [
            'name' => trim($name),
            'login' => mb_strtolower($credentials['login']),
        ]);
        if (! $user->canAccessActivities()) {
            auth()->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
            abort(403);
        }

        return $user;
    }

    private function unavailable(): ValidationException
    {
        return ValidationException::withMessages(['login' => 'ระบบตรวจสอบบัญชีไม่พร้อมใช้งาน กรุณาลองใหม่อีกครั้ง']);
    }
}
