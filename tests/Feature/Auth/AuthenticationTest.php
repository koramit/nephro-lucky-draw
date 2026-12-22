<?php

use App\Models\User;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Fortify\Features;

beforeEach(function () {
    config([
        'services.simed.authenticate_url' => 'https://portal.example.test/authenticate',
        'services.simed.token' => 'test-token',
        'activities.admins' => ['001'],
    ]);
});

test('login screen receives the configured forgot password URL', function (?string $url) {
    config(['services.simed.forgot_password_url' => $url]);

    $this->get(route('login'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('auth/login')
        ->where('forgotPasswordUrl', $url));
})->with([null, 'https://portal.example.test/forgot-password']);

test('employees sign in with portal credentials and the employee code, name and login are saved', function () {
    config(['inertia.ssr.enabled' => false]);
    Http::preventStrayRequests();
    Http::fake(['https://portal.example.test/authenticate' => Http::response([
        'ok' => true, 'found' => true, 'org_id' => '001', 'full_name' => 'ชื่อ ทดสอบ', 'email' => 'example@example.com',
    ])]);

    $this->withSession(['url.intended' => route('dashboard')])->post(route('login.store'), [
        'login' => 'Staff.test', 'password' => ' secret ', 'employee_id' => '999',
    ])->assertRedirect(route('home'));

    Http::assertSent(fn (Request $request) => $request->method() === 'POST'
        && $request->hasHeader('Authorization', 'Bearer test-token')
        && $request->data() === ['login' => 'Staff.test', 'password' => ' secret ']);
    $employee = User::sole();
    $this->assertAuthenticatedAs($employee);
    expect($employee->employee_id)->toBe('001')
        ->and($employee->login)->toBe('Staff.test')
        ->and($employee->name)->toBe('ชื่อ ทดสอบ')
        ->and($employee->password)->toBeNull()
        ->and($employee->email)->toBeNull();

    $this->get(route('home'))->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('activities')->where('canCreate', true)->where('auth.user.employee_id', '001'));
    $this->patch(route('profile.update'), ['name' => 'Changed'])->assertForbidden();
});

test('a returning employee keeps the same record and receives the current name', function () {
    $employee = User::factory()->create(['employee_id' => '001']);
    Http::fake(['*' => Http::response(['ok' => true, 'found' => true, 'org_id' => '001', 'full_name' => 'New Name'])]);

    $this->post(route('login.store'), ['login' => 'staff', 'password' => 'secret'])->assertRedirect(route('home'));

    $this->assertAuthenticatedAs($employee);
    expect(User::sole()->name)->toBe('New Name');
});

test('registration is unavailable', function () {
    $this->get('/register')->assertNotFound();
    $this->post('/register')->assertNotFound();
});

test('users with two factor enabled are redirected to two factor challenge', function () {
    $this->skipUnlessFortifyHas(Features::twoFactorAuthentication());

    Features::twoFactorAuthentication([
        'confirm' => true,
        'confirmPassword' => true,
    ]);

    $user = User::factory()->withTwoFactor()->create();

    $response = $this->post(route('login'), [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $response->assertRedirect(route('two-factor.login'));
    $response->assertSessionHas('login.id', $user->id);
    $this->assertGuest();
});

test('users can not authenticate with invalid password', function () {
    Http::fake(['*' => Http::response(['ok' => true, 'found' => false, 'UserInfo' => null])]);

    $this->post(route('login.store'), ['login' => 'staff', 'password' => 'wrong-password'])
        ->assertSessionHasErrors(['login' => 'ชื่อบัญชีหรือรหัสผ่านไม่ถูกต้อง']);

    $this->assertGuest();
    $this->assertDatabaseCount('users', 0);
});

test('unavailable or incomplete portal responses cannot start a session', function (?array $body, int $status) {
    Http::fake(['*' => $body === null ? Http::failedConnection() : Http::response($body, $status)]);

    $this->post(route('login.store'), ['login' => 'staff', 'password' => 'secret'])
        ->assertSessionHasErrors(['login' => 'ระบบตรวจสอบบัญชีไม่พร้อมใช้งาน กรุณาลองใหม่อีกครั้ง']);

    $this->assertGuest();
    $this->assertDatabaseCount('users', 0);
})->with([
    'connection error' => [null, 0],
    'rejected bearer token' => [[], 401],
    'server error' => [[], 503],
    'missing code' => [['ok' => true, 'found' => true, 'full_name' => 'Test'], 200],
    'blank name' => [['ok' => true, 'found' => true, 'org_id' => '001', 'full_name' => ' '], 200],
    'failed request' => [['ok' => false, 'found' => true, 'org_id' => '001', 'full_name' => 'Test'], 200],
]);

test('missing credentials are rejected before calling the portal', function () {
    Http::fake();
    $this->post(route('login.store'))->assertSessionHasErrors(['login' => 'กรุณาระบุชื่อบัญชี', 'password' => 'กรุณาระบุรหัสผ่าน']);
    Http::assertNothingSent();
});

test('users can logout', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->post(route('logout'));

    $response->assertRedirect(route('home'));

    $this->assertGuest();
});

test('users are rate limited', function () {
    Http::fake(['*' => Http::response(['ok' => true, 'found' => false])]);
    $credentials = ['login' => 'staff', 'password' => 'wrong-password'];

    for ($attempt = 0; $attempt < 5; $attempt++) {
        $this->post(route('login.store'), $credentials)->assertSessionHasErrors('login');
    }

    $this->postJson(route('login.store'), $credentials)->assertTooManyRequests();
    Http::assertSentCount(5);
});

test('credentials stay local when the portal configuration is missing or insecure', function (string $key, ?string $value) {
    config(["services.simed.{$key}" => $value]);
    Http::fake();

    $this->post(route('login.store'), ['login' => 'staff', 'password' => 'secret'])
        ->assertSessionHasErrors(['login' => 'ระบบตรวจสอบบัญชีไม่พร้อมใช้งาน กรุณาลองใหม่อีกครั้ง']);

    $this->assertGuest();
    Http::assertNothingSent();
})->with([
    'missing URL' => ['authenticate_url', null],
    'insecure URL' => ['authenticate_url', 'http://portal.example.test/authenticate'],
    'empty token' => ['token', ''],
]);
