<?php

namespace App\Http\Controllers;

use App\Models\Activity;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function __invoke(Request $request): Response|RedirectResponse
    {
        $demo = ! app()->isProduction() && $request->query('demo') === '1';

        if (! $demo && blank($request->user()?->employee_id)) {
            return to_route($request->user() ? 'dashboard' : 'login');
        }

        if ($demo) {
            return Inertia::render('welcome', ['demo' => true]);
        }
        $user = $request->user();
        $activities = Activity::visibleTo($user)->latest('id')->get(['id', 'name', 'starts_at', 'ends_at', 'cancelled', 'creator_id']);
        if (! $user->isActivityAdmin() && $activities->isEmpty()) {
            auth()->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
            abort(403);
        }

        return Inertia::render('activities', [
            'activities' => $activities->map(fn (Activity $activity): array => [
                ...$activity->only(['sqid', 'name', 'starts_at', 'ends_at', 'cancelled']),
                'canEdit' => $user->can('manage', $activity),
            ]),
            'canCreate' => $user->isActivityAdmin(),
        ]);
    }
}
