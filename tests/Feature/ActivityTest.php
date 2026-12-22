<?php

use App\Models\Activity;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;
use Sqids\Sqids;

beforeEach(function () {
    config(['activities.admins' => ['001', '002']]);
    $this->owner = User::factory()->create(['employee_id' => '001']);
    $this->member = User::factory()->create(['employee_id' => '003', 'login' => 'member.test']);
    $this->settings = ['name' => 'New Year', 'starts_at' => now()->addHour()->getTimestampMs(), 'ends_at' => now()->addDay()->getTimestampMs(), 'codes' => ['003', '004'], 'miss' => 'Try again',
        'prizes' => [['id' => 0, 'name' => 'Gift', 'quantity' => '1']]];
    $this->actingAs($this->owner);
    $this->activity = new Activity(['starts_at' => now()->subHour()->getTimestampMs()] + $this->settings);
    $this->activity->creator_id = $this->owner->id;
    $this->activity->save();
});

test('creating an activity opens a private draft and saving validates the same record', function () {
    $response = $this->post(route('activities.store'));
    $draft = Activity::latest('id')->firstOrFail();
    $response->assertRedirect(route('activities.edit', $draft));
    $this->assertDatabaseHas('activities', ['id' => $draft->id, 'creator_id' => $this->owner->id, 'name' => null, 'starts_at' => null]);
    $this->get(route('activities.edit', $draft))->assertInertia(fn (Assert $page) => $page
        ->component('activity-form')->where('activity.sqid', $draft->sqid)->where('locked', false));
    $this->get(route('activities.show', $draft))->assertNotFound();
    $this->post(route('activities.draw', $draft), ['card' => 1])->assertForbidden();
    $this->actingAs($this->member)->get(route('activities.show', $draft))->assertForbidden();

    $this->actingAs($this->owner)->patch(route('activities.update', $draft))
        ->assertSessionHasErrors(['name', 'starts_at', 'ends_at', 'codes', 'prizes', 'miss']);
    $this->patch(route('activities.update', $draft), $this->settings)->assertRedirect(route('activities.show', $draft));
    expect($draft->refresh()->name)->toBe('New Year');
    $this->assertDatabaseCount('activities', 2);
});

test('activities use public links and reject numeric links', function () {
    $activity = $this->activity;
    $this->get(route('home'))->assertInertia(fn (Assert $page) => $page->where('activities.0.sqid', $activity->sqid));
    expect((new Sqids)->decode($activity->sqid))->toBe([$activity->id]);
    $url = '/a/'.$activity->sqid;
    $this->get($url)->assertOk();
    $this->get('/a/'.(new Sqids)->encode([$activity->id, 1]))->assertNotFound();
    $this->get('/a/'.$activity->id)->assertNotFound();
    $this->get('/activities/'.$activity->id)->assertNotFound();
});

test('only the admin owner manages the activity and deletion before drawing removes it', function () {
    $activity = $this->activity;
    $this->get(route('home'))->assertInertia(fn (Assert $page) => $page->where('activities.0.canEdit', true));
    $this->get(route('activities.edit', $activity))->assertInertia(fn (Assert $page) => $page
        ->component('activity-form')->where('activity.id', $activity->id)->where('locked', false));
    $this->actingAs($this->member)->get(route('home'))->assertInertia(fn (Assert $page) => $page->where('activities.0.canEdit', false));
    $other = User::factory()->create(['employee_id' => '002']);
    $this->actingAs($other)->get(route('home'))->assertInertia(fn (Assert $page) => $page->has('activities', 0));
    $this->get(route('activities.show', $activity))->assertForbidden();
    $this->delete(route('activities.destroy', $activity))->assertForbidden();
    $this->actingAs($this->member)->post(route('activities.store'), $this->settings)->assertForbidden();
    $this->patch(route('activities.update', $activity), $this->settings)->assertForbidden();
    $this->actingAs($this->owner)->patch(route('activities.update', $activity), ['name' => 'Updated'] + $this->settings)->assertRedirect()
        ->assertInertiaFlash('toast', ['type' => 'success', 'message' => 'บันทึกการแก้ไขกิจกรรมสำเร็จ', 'sound' => true]);
    expect($activity->refresh()->name)->toBe('Updated');
    $this->delete(route('activities.destroy', $activity))->assertRedirect();
    $this->assertDatabaseCount('activities', 0);
});

test('recorded draws restrict edits and cancellation preserves results and stops further draws', function () {
    $activity = $this->activity;
    $draw = route('activities.draw', $activity);
    $this->post($draw, ['card' => 1])->assertForbidden();
    $this->actingAs($this->member)->post($draw, ['card' => 1, 'code' => '004'])->assertRedirect();
    $this->post($draw, ['card' => 2])->assertSessionHasErrors('card');
    $next = User::factory()->create(['employee_id' => '004']);
    $this->actingAs($next)->get(route('activities.show', $activity))->assertInertia(fn (Assert $page) => $page
        ->has('activity.results', 1)
        ->where('activity.results.0.code', '003')
        ->where('activity.results.0.login', 'member.test')
        ->where('activity.results.0.card', 1)
        ->where('activity.results.0.label', $activity->draws()->sole()->label)
        ->where('activity.opened', [1])->where('activity.codes', ['004']));
    $this->post($draw, ['card' => 1])->assertSessionHasErrors('card');
    $this->actingAs($this->owner)->patch(route('activities.update', $activity), $this->settings)->assertSessionHasErrors(['codes', 'starts_at', 'ends_at', 'prizes']);
    $this->patch(route('activities.update', $activity), ['name' => 'Updated', 'miss' => 'Miss'])->assertRedirect();
    $this->delete(route('activities.destroy', $activity))->assertRedirect();
    expect($activity->refresh()->cancelled)->toBeTrue();
    $this->actingAs($next)->post($draw, ['card' => 2])->assertSessionHasErrors('card');
    $this->assertDatabaseCount('activity_draws', 1);
    $this->assertDatabaseHas('activity_draws', ['code' => '003', 'card' => 1]);
});

test('a participant who selects a taken card sees its number and can draw another card', function () {
    $draw = route('activities.draw', $this->activity);
    $next = User::factory()->create(['employee_id' => '004']);
    $this->actingAs($this->member)->post($draw, ['card' => 2])->assertSessionHasNoErrors();

    $this->actingAs($next)->post($draw, ['card' => 2])->assertSessionHasErrors([
        'card' => '⚠️ ฉลากหมายเลข 2 ถูกเปิดโดยผู้เข้าร่วมท่านอื่นแล้ว กรุณาเลือกหมายเลขใหม่ คุณยังคงมีสิทธิ์จับฉลาก',
    ]);
    $this->assertDatabaseCount('activity_draws', 1);

    $this->post($draw, ['card' => 1])->assertRedirect(route('activities.show', $this->activity));
    $this->assertDatabaseHas('activity_draws', ['activity_id' => $this->activity->id, 'code' => '004', 'card' => 1]);
});

test('the database rejects a second draw for the same employee or card in one activity', function (string $code, int $card) {
    $draw = [
        'activity_id' => $this->activity->id, 'code' => '003', 'card' => 1,
        'prizeId' => 0, 'label' => 'Gift', 'drawnAt' => 2000,
    ];
    $this->activity->draws()->insert($draw);

    expect(fn (): bool => $this->activity->draws()->insert(['code' => $code, 'card' => $card] + $draw))
        ->toThrow(UniqueConstraintViolationException::class);
})->with([
    'same employee, another card' => ['003', 2],
    'another employee, same card' => ['004', 1],
]);

test('the last participant cannot claim a prize that has already been awarded', function () {
    $this->activity->draws()->insert([
        'activity_id' => $this->activity->id, 'code' => '004', 'card' => 1,
        'prizeId' => 0, 'label' => 'Gift', 'drawnAt' => 2000,
    ]);

    $response = $this->actingAs($this->member)->post(route('activities.draw', $this->activity), [
        'card' => 2, 'prizeId' => 0, 'label' => 'Gift',
    ]);

    $response->assertRedirect(route('activities.show', $this->activity))->assertSessionHasNoErrors();
    $this->assertDatabaseHas('activity_draws', [
        'activity_id' => $this->activity->id, 'code' => '003', 'card' => 2,
        'prizeId' => null, 'label' => 'Try again',
    ]);
});

test('login admits an invitee and a former creator but rejects an unrelated employee', function (string $code, bool $allowed) {
    config(['activities.admins' => [], 'services.simed.authenticate_url' => 'https://test.example/auth', 'services.simed.token' => 'test']);
    auth()->logout();
    Http::fake(['*' => Http::response(['ok' => true, 'found' => true, 'org_id' => $code, 'full_name' => 'Test User'])]);
    $response = $this->post(route('login.store'), ['login' => 'name', 'password' => 'password']);
    if ($allowed) {
        $response->assertRedirect(route('home'));
        $this->get(route('home'))->assertInertia(fn (Assert $page) => $page->has('activities', 1)->where('canCreate', false));
        $this->get(route('activities.edit', $this->activity))->assertForbidden();
    } else {
        $response->assertForbidden();
        $this->assertGuest();
    }
})->with([['001', true], ['004', true], ['1', false]]);

test('the start must be in the future', function (int $offset) {
    $this->freezeTime();
    $start = now()->getTimestampMs() + $offset;
    $this->patch(route('activities.update', $this->activity), ['starts_at' => $start] + $this->settings)
        ->assertSessionHasErrors(['starts_at' => 'วันและเวลาเริ่มกิจกรรมต้องอยู่ในอนาคต']);
})->with([-1, 0]);

test('the end must follow the start', function (int $offset) {
    $end = $this->settings['starts_at'] + $offset;
    $this->patch(route('activities.update', $this->activity), ['ends_at' => $end] + $this->settings)
        ->assertSessionHasErrors(['ends_at' => 'วันและเวลาสิ้นสุดกิจกรรมต้องอยู่หลังวันและเวลาเริ่มกิจกรรม']);
})->with([-1, 0]);

test('members can view the activity throughout but draw only within its scheduled hours', function (int $offset, bool $allowed) {
    $start = now()->addHour()->startOfHour();
    $end = $start->copy()->addHour();
    $this->patch(route('activities.update', $this->activity), [
        'starts_at' => $start->getTimestampMs(),
        'ends_at' => $end->getTimestampMs(),
    ] + $this->settings)->assertSessionHasNoErrors();

    $this->travelTo($start->copy()->addSeconds($offset));
    $this->actingAs($this->member)->get(route('home'))->assertInertia(fn (Assert $page) => $page
        ->where('activities.0.ends_at', $end->getTimestampMs()));
    $this->get(route('activities.show', $this->activity))->assertInertia(fn (Assert $page) => $page
        ->where('activity.endsAt', $end->getTimestampMs()));

    $response = $this->post(route('activities.draw', $this->activity), ['card' => 1]);
    if ($allowed) {
        $response->assertSessionHasNoErrors();
        $this->assertDatabaseCount('activity_draws', 1);
    } else {
        $response->assertSessionHasErrors('card');
        $this->assertDatabaseCount('activity_draws', 0);
    }
})->with([[-1, false], [0, true], [3599, true], [3600, false], [3601, false]]);

test('time and prize capacity are enforced on the server', function () {
    $this->patch(route('activities.update', $this->activity), ['codes' => ['1'], 'prizes' => [['id' => 0, 'name' => 'Gift', 'quantity' => 2]]] + $this->settings)->assertSessionHasErrors('prizes');
    $this->patch(route('activities.update', $this->activity), ['starts_at' => now()->addHour()->getTimestampMs()] + $this->settings)->assertRedirect();
    $this->actingAs($this->member)->post(route('activities.draw', $this->activity), ['card' => 1])->assertSessionHasErrors('card');
    $this->assertDatabaseCount('activity_draws', 0);
});

test('invalid prize fields return Thai errors for the affected row', function () {
    $this->patch(route('activities.update', $this->activity), ['prizes' => [
        ['id' => 0, 'name' => 'Gift', 'quantity' => 1],
        ['id' => 1, 'name' => '', 'quantity' => 0],
    ]] + $this->settings)->assertSessionHasErrors([
        'prizes.1.name' => 'กรุณาระบุชื่อรางวัล',
        'prizes.1.quantity' => 'จำนวนรางวัลต้องมีค่าอย่างน้อย 1',
    ]);
});

test('activities require at least one prize with a name and quantity', function (array $prizes, array $errors) {
    $input = ['prizes' => $prizes] + $this->settings;
    $this->patch(route('activities.update', $this->activity), $input)->assertSessionHasErrors($errors);
    $this->assertDatabaseCount('activities', 1);
    expect($this->activity->refresh()->prizes)->toEqual($this->settings['prizes']);
})->with([
    'empty list' => [[], ['prizes' => 'กรุณาเพิ่มรางวัลอย่างน้อย 1 รายการ']],
    'missing fields' => [[['id' => 0]], [
        'prizes.0.name' => 'กรุณาระบุชื่อรางวัล',
        'prizes.0.quantity' => 'กรุณาระบุจำนวนรางวัล',
    ]],
]);

test('the owner downloads only completed draws with employee names and saved labels in Excel', function () {
    $this->member->update(['name' => 'สมชาย & ใจดี']);
    User::factory()->create(['employee_id' => '004', 'name' => 'มาลี']);
    $this->activity->update(['name' => 'จับฉลากปีใหม่/2569', 'codes' => ['003', '004', '005']]);
    $this->activity->draws()->insert([
        ['activity_id' => $this->activity->id, 'code' => '003', 'card' => 2, 'label' => '=Gift <1>', 'prizeId' => 0, 'drawnAt' => 1704067200123],
        ['activity_id' => $this->activity->id, 'code' => '004', 'card' => 1, 'label' => 'ไว้ลองใหม่', 'prizeId' => null, 'drawnAt' => 1704067260000],
    ]);
    $other = $this->activity->replicate();
    $other->save();
    $other->draws()->insert(['activity_id' => $other->id, 'code' => '003', 'card' => 1, 'label' => 'Other', 'drawnAt' => 1704067200000]);

    $this->travelTo(now('UTC')->setDateTime(2026, 12, 22, 18, 30, 45));
    $response = $this->get(route('activities.exportHistory', $this->activity));
    $response->assertOk()->assertDownload();

    $path = $response->baseResponse->getFile()->getPathname();
    $zip = new ZipArchive;
    try {
        expect($response->headers->get('Content-Disposition'))
            ->toContain("filename*=utf-8''".rawurlencode('จับฉลากปีใหม่-2569_20261223_013045.xlsx'));
        expect($zip->open($path))->toBeTrue();
        $sheet = simplexml_load_string($zip->getFromName('xl/worksheets/sheet1.xml'));
        $zip->close();
        $rows = [];
        foreach ($sheet->sheetData->row as $row) {
            $values = [];
            foreach ($row->c as $cell) {
                $values[] = (string) ($cell->is->t ?? $cell->v);
            }
            $rows[] = $values;
        }
        expect($rows)->toBe([
            ['รหัสพนักงาน', 'ชื่อพนักงาน', 'หมายเลขฉลาก', 'ชื่อฉลาก', 'วันเวลาที่จับฉลาก'],
            ['003', 'สมชาย & ใจดี', '2', '=Gift <1>', '2024-01-01 07:00:00'],
            ['004', 'มาลี', '1', 'ไว้ลองใหม่', '2024-01-01 07:01:00'],
        ]);
    } finally {
        unlink($path);
    }
});

test('members and other admins cannot download draw history', function () {
    $url = route('activities.exportHistory', $this->activity);
    $this->actingAs($this->member)->get($url)->assertForbidden();
    $this->actingAs(User::factory()->create(['employee_id' => '002']))->get($url)->assertForbidden();
});
