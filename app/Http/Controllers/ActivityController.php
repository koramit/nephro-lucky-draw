<?php

namespace App\Http\Controllers;

use App\Actions\ExportDrawHistory;
use App\Models\Activity;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class ActivityController extends Controller
{
    public function edit(Activity $activity): Response
    {
        Gate::authorize('manage', $activity);

        return Inertia::render('activity-form', ['activity' => $activity, 'locked' => $activity->draws()->exists()]);
    }

    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('create', Activity::class);
        $activity = new Activity(['codes' => [], 'prizes' => []]);
        $activity->creator_id = $request->user()->id;
        $activity->save();

        return to_route('activities.edit', $activity);
    }

    /** @return array{name: string, miss: string, starts_at?: int, ends_at?: int, codes?: list<string>, prizes?: list<array{id: int, name: string, quantity: int|string}>} */
    private function settings(Request $request, bool $locked): array
    {
        $rules = ['name' => 'required|string|max:255', 'miss' => 'required|string|max:255'];
        if ($locked) {
            $data = $request->validate($rules + ['codes' => 'missing', 'prizes' => 'missing', 'starts_at' => 'missing', 'ends_at' => 'missing']);

            return ['name' => $data['name'], 'miss' => $data['miss']];
        }
        $data = $request->validate($rules + [
            'starts_at' => 'required|integer|max:253402300799999|min:'.(now()->getTimestampMs() + 1),
            'ends_at' => 'required|integer|min:0|max:253402300799999|gt:starts_at',
            'codes' => 'required|array|list|min:1', 'codes.*' => 'required|string|max:255|distinct:strict',
            'prizes' => 'required|array|list|min:1', 'prizes.*' => 'required|array:name,quantity,id',
            'prizes.*.id' => 'required|integer|min:0|max:2147483647|distinct',
            'prizes.*.name' => 'required|string|max:255', 'prizes.*.quantity' => 'required|integer|min:1',
        ]);
        if (array_sum(array_column($data['prizes'], 'quantity')) > count($data['codes'])) {
            throw ValidationException::withMessages(['prizes' => 'จำนวนฉลากรางวัลมากกว่าจำนวนผู้มีสิทธิ์']);
        }

        return [
            'name' => $data['name'],
            'miss' => $data['miss'],
            'starts_at' => (int) $data['starts_at'],
            'ends_at' => (int) $data['ends_at'],
            'codes' => array_values($data['codes']),
            'prizes' => array_map(fn (array $prize): array => [
                'id' => (int) $prize['id'],
                'quantity' => (string) (int) $prize['quantity'],
                'name' => $prize['name'],
            ], array_values($data['prizes'])),
        ];
    }

    public function show(Request $request, Activity $activity): Response
    {
        Gate::authorize('view', $activity);
        abort_if($activity->starts_at === null, 404);
        $user = $request->user();
        $draws = $activity->draws()
            ->leftJoin('users', 'users.employee_id', '=', 'activity_draws.code')
            ->orderBy('activity_draws.id')
            ->get(['code', 'users.login', 'card', 'drawnAt', 'label', 'prizeId']);

        return Inertia::render('activity', ['activity' => [
            'sqid' => $activity->sqid, 'name' => $activity->name, 'startsAt' => $activity->starts_at, 'endsAt' => $activity->ends_at,
            'codes' => in_array($user->employee_id, $activity->codes, true) ? [$user->employee_id] : [],
            'total' => count($activity->codes), 'prizes' => $activity->prizes, 'miss' => $activity->miss,
            'results' => $draws,
            'opened' => $draws->pluck('card'), 'won' => $draws->whereNotNull('prizeId')->count(),
            'cancelled' => $activity->cancelled, 'manage' => $user->can('manage', $activity),
        ]]);
    }

    public function exportHistory(Activity $activity, ExportDrawHistory $export): BinaryFileResponse
    {
        Gate::authorize('manage', $activity);

        $timestamp = now('Asia/Bangkok')->format('Ymd_His');
        $name = preg_replace('~[<>:"/\\\\|?*\x00-\x1f]+~u', '-', $activity->name ?? '');
        $name = trim(mb_strcut($name ?? '', 0, 230, 'UTF-8'), ' .');
        if ($name === '') {
            $name = 'draw-history';
        }

        return response()->download($export->handle($activity), null, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Cache-Control' => 'private, no-store',
        ])->setContentDisposition('attachment', "{$name}_{$timestamp}.xlsx", "draw-history_{$timestamp}.xlsx")
            ->deleteFileAfterSend();
    }

    public function update(Request $request, Activity $activity): RedirectResponse
    {
        DB::transaction(function () use ($activity, $request) {
            $current = Activity::lockForUpdate()->findOrFail($activity->id);
            Gate::authorize('manage', $current);
            $current->update($this->settings($request, $current->draws()->exists()));
        }, 5);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'บันทึกการแก้ไขกิจกรรมสำเร็จ', 'sound' => true]);

        return to_route('activities.show', $activity);
    }

    public function destroy(Activity $activity): RedirectResponse
    {
        DB::transaction(function () use ($activity) {
            $current = Activity::lockForUpdate()->findOrFail($activity->id);
            Gate::authorize('manage', $current);
            if ($current->draws()->exists()) {
                $current->cancelled = true;
                $current->save();
            } else {
                $current->delete();
            }
        }, 5);

        return to_route('home');
    }

    public function draw(Request $request, Activity $activity): RedirectResponse
    {
        DB::transaction(function () use ($activity, $request) {
            $current = Activity::lockForUpdate()->findOrFail($activity->id);
            $code = $request->user()->employee_id;
            abort_unless(in_array($code, $current->codes, true), 403);
            $total = count($current->codes);
            $card = (int) $request->validate(['card' => ['required', 'integer', 'between:1,'.$total]])['card'];
            $draws = $current->draws()->get();
            $drawnAt = now()->getTimestampMs();
            if ($current->cancelled || $drawnAt < $current->starts_at || $drawnAt >= $current->ends_at || $draws->contains(fn (\stdClass $draw): bool => $draw->code === $code)) {
                throw ValidationException::withMessages(['card' => 'ไม่สามารถเปิดฉลากใบนี้ได้ กรุณาตรวจสอบสถานะกิจกรรม']);
            }
            if ($draws->contains('card', $card)) {
                throw ValidationException::withMessages([
                    'card' => "⚠️ ฉลากหมายเลข {$card} ถูกเปิดโดยผู้เข้าร่วมท่านอื่นแล้ว กรุณาเลือกหมายเลขใหม่ คุณยังคงมีสิทธิ์จับฉลาก",
                ]);
            }
            $index = random_int(0, $total - $draws->count() - 1);
            $label = $current->miss;
            $prizeId = null;
            $awarded = $draws->whereNotNull('prizeId')->countBy('prizeId');
            foreach ($current->prizes as $prize) {
                $index -= (int) $prize['quantity'] - $awarded->get($prize['id'], 0);
                if ($index < 0) {
                    $label = $prize['name'];
                    $prizeId = (int) $prize['id'];
                    break;
                }
            }
            $current->draws()->insert(compact('code', 'card', 'label', 'prizeId') + ['activity_id' => $current->id, 'drawnAt' => $drawnAt]);
        }, 5);

        return to_route('activities.show', $activity);
    }
}
