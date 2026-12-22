import { Pencil } from 'lucide-react';
import RemoveActivityButton from '@/components/remove-activity-button';
import ActionLink from '@/components/action-link';
import { Head, router, usePage, usePoll } from '@inertiajs/react';
import { useState } from 'react';
import DrawBoard from '@/components/draw-board';
import Snowfall from '@/components/snowfall';
import type { Activity as DrawActivity, DrawResult } from '@/lib/draw';
import { edit, draw, exportHistory } from '@/routes/activities';

type Item = DrawActivity & {
    sqid: string;
    manage: boolean;
    cancelled: boolean;
    opened: number[];
    won: number;
    total: number;
};
export default function Activity({ activity }: { activity: Item }) {
    const { auth, errors } = usePage().props;
    const [pendingCard, setPendingCard] = useState<number | null>(null);
    usePoll(10000, { only: ['activity'] });
    return (
        <div lang="th" className="min-h-screen bg-[#073c32] p-4 text-white">
            <Head title={activity.name} />
            <nav className="mx-auto flex max-w-6xl justify-end gap-5">
                <Snowfall />
                {activity.manage && (
                    <>
                        <ActionLink icon={Pencil} href={edit(activity.sqid)}>
                            แก้ไขกิจกรรม
                        </ActionLink>
                        <RemoveActivityButton
                            activityId={activity.sqid}
                            hasDraws={activity.opened.length > 0}
                        />
                    </>
                )}
            </nav>
            {errors.card && <p role="alert">{errors.card}</p>}
            <DrawBoard
                activity={activity}
                employeeId={auth.user?.employee_id ?? ''}
                live={{
                    ...activity,
                    participantName: auth.user.name,
                    exportUrl: activity.manage ? exportHistory.url(activity.sqid) : undefined,
                    pendingCard,
                    draw: (card, reveal) => {
                        setPendingCard(card);
                        router.post(
                            draw.url(activity.sqid),
                            { card },
                            {
                                preserveScroll: true,
                                onSuccess: (page) => {
                                    const updated = page.props.activity as Item;
                                    const result = updated.results.find(
                                        (r: DrawResult) =>
                                            r.card === card &&
                                            r.code === auth.user?.employee_id,
                                    );
                                    if (result) reveal(result);
                                },
                                onFinish: () => setPendingCard(null),
                            },
                        );
                    },
                }}
            />
        </div>
    );
}
