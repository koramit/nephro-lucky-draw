import DrawBrand from '@/components/draw-brand';
import {
    LogOut,
    Plus,
    Ticket,
    Pencil,
    ListChecks,
    Gamepad2,
} from 'lucide-react';
import ActionLink from '@/components/action-link';
import { Head, usePage } from '@inertiajs/react';
import Snowfall from '@/components/snowfall';
import { home, logout } from '@/routes';
import { edit, show, store } from '@/routes/activities';

type Item = {
    sqid: string;
    name: string | null;
    starts_at: number | null;
    ends_at: number | null;
    cancelled: boolean;
    canEdit: boolean;
};
export default function Activities({
    activities,
    canCreate,
}: {
    activities: Item[];
    canCreate: boolean;
}) {
    const { auth, demoEnabled } = usePage().props;
    return (
        <main
            lang="th"
            className="winter-background min-h-screen px-5 py-8 text-white"
        >
            <Head title="กิจกรรม" />
            <div className="mx-auto max-w-4xl">
                <nav className="flex flex-wrap items-center gap-4 border-b border-white/20 pb-5">
                    <div className="mr-auto">
                        <DrawBrand />
                    </div>
                    <Snowfall />
                    {auth.user?.name}
                    <ActionLink icon={LogOut} href={logout()}>
                        ออกจากระบบ
                    </ActionLink>
                </nav>
                <div className="my-8 flex items-center justify-between">
                    <h1 className="text-3xl font-bold">กิจกรรม</h1>
                    {canCreate && (
                        <ActionLink
                            className="rounded-lg bg-red-700 px-4 py-2 font-semibold"
                            icon={Plus}
                            href={store()}
                        >
                            สร้างกิจกรรม
                        </ActionLink>
                    )}
                </div>
                {activities.length === 0 && <p>ยังไม่มีกิจกรรมของคุณ</p>}
                <ul className="grid gap-3">
                    {activities.map((a) => (
                        <li
                            key={a.sqid}
                            className="flex flex-col gap-4 rounded-xl bg-amber-50 p-5 text-emerald-950 sm:flex-row sm:items-center"
                        >
                            <div className="min-w-0 flex-1 wrap-anywhere">
                                <strong>{a.name ?? 'กิจกรรมไม่มีชื่อ'}</strong>
                                <p>
                                    {a.starts_at === null
                                        ? 'ฉบับร่าง'
                                        : new Date(a.starts_at).toLocaleString(
                                              'th-TH',
                                          )}
                                    {a.ends_at !== null &&
                                        ' ถึง ' +
                                            new Date(a.ends_at).toLocaleString(
                                                'th-TH',
                                            )}
                                    {a.cancelled && ' · ยกเลิกแล้ว'}
                                </p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {a.starts_at !== null && (
                                    <ActionLink
                                        icon={a.cancelled ? ListChecks : Ticket}
                                        href={show(a.sqid)}
                                        className="rounded-lg bg-emerald-800 px-4 py-2 font-semibold text-white hover:bg-emerald-900"
                                    >
                                        {a.cancelled
                                            ? 'ดูผลกิจกรรม'
                                            : 'เข้าร่วมกิจกรรม'}
                                    </ActionLink>
                                )}
                                {a.canEdit && (
                                    <ActionLink
                                        icon={Pencil}
                                        href={edit(a.sqid)}
                                        aria-label={`แก้ไขกิจกรรม ${a.name ?? 'กิจกรรมไม่มีชื่อ'}`}
                                        className="rounded-lg border border-emerald-800 px-4 py-2 font-semibold hover:bg-emerald-100"
                                    >
                                        แก้ไขกิจกรรม
                                    </ActionLink>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
                {demoEnabled && (
                    <ActionLink
                        icon={Gamepad2}
                        className="mt-8 underline"
                        href={home.url({ query: { demo: 1 } })}
                    >
                        ลองจับฉลากตัวอย่าง
                    </ActionLink>
                )}
            </div>
        </main>
    );
}
