<?php

namespace App\Policies;

use App\Models\Activity;
use App\Models\User;

class ActivityPolicy
{
    public function view(User $user, Activity $activity): bool
    {
        return $user->id === $activity->creator_id || in_array($user->employee_id, $activity->codes, true);
    }

    public function create(User $user): bool
    {
        return $user->isActivityAdmin();
    }

    public function manage(User $user, Activity $activity): bool
    {
        return $user->isActivityAdmin() && $activity->creator_id === $user->id && ! $activity->cancelled;
    }
}
