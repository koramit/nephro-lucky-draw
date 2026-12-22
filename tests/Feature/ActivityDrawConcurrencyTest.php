<?php

use App\Http\Controllers\ActivityController;
use App\Models\Activity;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Concurrency;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

test('simultaneous draws record each employee and card once and award exactly the available prizes', function () {
    $database = tempnam(sys_get_temp_dir(), 'draw-');
    $original = DB::getDefaultConnection();
    $connection = ['database' => $database, 'url' => null] + config('database.connections.sqlite');
    config(['database.connections.draw_test' => $connection]);

    try {
        $this->artisan('migrate', ['--database' => 'draw_test', '--no-interaction' => true])->assertSuccessful();
        DB::setDefaultConnection('draw_test');
        $activity = new Activity([
            'name' => 'Draw',
            'starts_at' => 1000,
            'ends_at' => now()->addDay()->getTimestampMs(),
            'codes' => ['001', '002', '003', '004'],
            'prizes' => [
                ['id' => 0, 'name' => 'First', 'quantity' => '1'],
                ['id' => 7, 'name' => 'Second', 'quantity' => '2'],
            ],
            'miss' => 'Miss',
        ]);
        $activity->creator_id = User::factory()->create()->id;
        $activity->save();
        $activityId = $activity->id;

        $tasks = [];
        foreach ([['001', 1], ['002', 1], ['001', 2], ['002', 2], ['003', 3], ['003', 3], ['004', 4]] as [$code, $card]) {
            $tasks[] = concurrentDraw($database, $activityId, $code, $card);
        }

        $accepted = Concurrency::driver('process')->run($tasks);
        expect(array_filter($accepted))->toHaveCount(4);
        $draws = $activity->draws()->get();
        expect($draws->pluck('code')->sort()->values()->all())->toBe(['001', '002', '003', '004']);
        expect($draws->pluck('card')->sort()->values()->all())->toBe([1, 2, 3, 4]);
        expect($draws->sortBy('label')->pluck('prizeId')->all())->toBe([0, null, 7, 7]);
    } finally {
        DB::setDefaultConnection($original);
        DB::purge('draw_test');
        unlink($database);
    }
});

function concurrentDraw(string $database, int $activityId, string $code, int $card): Closure
{
    return static function () use ($database, $activityId, $code, $card): bool {
        config(['database.connections.draw_test' => ['database' => $database, 'url' => null] + config('database.connections.sqlite')]);
        DB::setDefaultConnection('draw_test');
        $request = Request::create('/', 'POST', ['card' => $card]);
        $request->setUserResolver(static fn (): User => new User(['employee_id' => $code]));

        try {
            app(ActivityController::class)->draw($request, Activity::findOrFail($activityId));

            return true;
        } catch (ValidationException $exception) {
            if (! isset($exception->errors()['card'])) {
                throw $exception;
            }

            return false;
        }
    };
}
