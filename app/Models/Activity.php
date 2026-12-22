<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\RouteKey;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Query\Builder as QueryBuilder;
use Illuminate\Support\Facades\DB;
use Sqids\Sqids;

/**
 * @property int $creator_id
 * @property list<string> $codes
 * @property list<array{id: int, name: string, quantity: int|string}> $prizes
 */
#[RouteKey('sqid')]
class Activity extends Model
{
    protected $fillable = ['name', 'codes', 'prizes', 'miss', 'starts_at', 'ends_at'];

    protected $appends = ['sqid'];

    /** @return Attribute<string, never> */
    protected function sqid(): Attribute
    {
        return Attribute::get(fn (): string => app(Sqids::class)->encode([$this->getKey()]));
    }

    public function resolveRouteBinding(mixed $value, mixed $field = null): ?self
    {
        if ($field !== null && $field !== 'sqid') {
            return parent::resolveRouteBinding($value, $field);
        }

        if (! is_string($value) || strlen($value) > 12) {
            return null;
        }

        $sqids = app(Sqids::class);
        $ids = $sqids->decode($value);
        if (count($ids) !== 1 || $ids[0] < 1 || $sqids->encode($ids) !== $value) {
            return null;
        }

        return static::find($ids[0]);
    }

    protected function casts(): array
    {
        return ['codes' => 'array', 'prizes' => 'array', 'starts_at' => 'integer', 'ends_at' => 'integer', 'cancelled' => 'boolean', 'creator_id' => 'integer'];
    }

    /** @return Builder<static> */
    public static function visibleTo(User $user): Builder
    {
        return static::query()->where(function (Builder $query) use ($user) {
            $query->where('creator_id', $user->id);
            if (filled($user->employee_id)) {
                $query->orWhereJsonContains('codes', $user->employee_id);
            }
        });
    }

    public function draws(): QueryBuilder
    {
        return DB::table('activity_draws')->where('activity_id', $this->id);
    }
}
