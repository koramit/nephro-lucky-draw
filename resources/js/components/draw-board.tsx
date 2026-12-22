import ActionLink from '@/components/action-link';
import { Spinner } from '@/components/ui/spinner';
import { home } from '@/routes';
import {
    ArrowLeft,
    ArrowRight,
    Cookie,
    FileSpreadsheet,
    ListChecks,
    X,
    Gift,
    Ticket,
    Trophy,
    Volume2,
    VolumeX,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import PrizeConfetti from '@/components/prize-confetti';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogTitle,
    DialogDescription,
    DialogClose,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
    drawError,
    drawTimeError,
    openCard,
    participantCode,
    ticketCount,
    type Activity,
    type DrawResult,
} from '@/lib/draw';

import { playPrizeSound } from '@/lib/prize-sound';

const drawTime = new Intl.DateTimeFormat('th-TH', {
    dateStyle: 'medium',
    timeStyle: 'medium',
});

function demoLogin(code: string) {
    return `demo.${code}`;
}

export default function DrawBoard({
    activity,
    employeeId,
    onDraw,
    live,
}: {
    activity: Activity;
    employeeId: string;
    live?: {
        participantName: string;
        exportUrl?: string;
        total: number;
        opened: number[];
        won: number;
        cancelled: boolean;
        pendingCard: number | null;
        draw: (card: number, reveal: (result: DrawResult) => void) => void;
    };
    onDraw?: (result: DrawResult) => void;
}) {
    const [soundEnabled, setSoundEnabled] = useState(true);
    const sound = useRef<AudioContext | null>(null);
    useEffect(
        () => () => {
            void sound.current?.close();
        },
        [],
    );
    const [revealed, setRevealed] = useState<DrawResult | null>(null);
    const [now, setNow] = useState(Date.now);
    const { codes, results, startsAt, endsAt } = activity;
    const timingError = drawTimeError(activity, now);
    useEffect(() => {
        const next = now < startsAt ? startsAt : endsAt;
        if (next === null || now >= next) return;

        const timer = window.setTimeout(
            () => setNow(Date.now()),
            Math.min(next - Date.now(), 2_147_483_647),
        );
        return () => window.clearTimeout(timer);
    }, [now, startsAt, endsAt]);

    const code = participantCode(activity, employeeId);
    const total = live?.total ?? codes.length;
    const error = live?.cancelled
        ? 'ยกเลิกกิจกรรมแล้ว'
        : live
          ? (timingError ??
            (!codes.includes(code)
                ? 'ไม่มีสิทธิ์จับฉลาก'
                : results.some((r) => r.code === code)
                  ? 'คุณจับฉลากแล้ว'
                  : null))
          : drawError(activity, code, now);
    const cards = new Map(results.map((result) => [result.card, result]));
    const left = total - (live?.opened.length ?? results.length);
    const prizesLeft =
        ticketCount(activity.prizes) -
        (live?.won ??
            results.filter((result) => result.prizeId !== null).length);
    function reveal(card: number) {
        if (revealed) {
            return;
        }
        if (live) {
            live.draw(card, displayResult);
            return;
        }
        const result = openCard(activity, code, card, Date.now());
        if (result) {
            onDraw?.(result);
            displayResult(result);
        }
    }
    function participantLabel(result: DrawResult) {
        return live ? (result.login ?? '—') : demoLogin(result.code);
    }

    function displayResult(result: DrawResult) {
        setRevealed(result);
        if (result.prizeId !== null && soundEnabled) {
            sound.current = playPrizeSound();
        }
    }

    return (
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8">
            <div className="flex items-center justify-between">
                <ActionLink icon={ArrowLeft} href={home()}>
                    กิจกรรมทั้งหมด
                </ActionLink>
                <Button
                    variant="ghost"
                    aria-pressed={soundEnabled}
                    aria-label="เสียงฉลอง"
                    onClick={() => setSoundEnabled(!soundEnabled)}
                >
                    {soundEnabled ? <Volume2 /> : <VolumeX />}
                    {soundEnabled ? 'ปิดเสียง' : 'เปิดเสียง'}
                </Button>
            </div>
            <div className="relative my-4 flex min-h-20 flex-col justify-center px-12 text-center sm:min-h-32 sm:px-28">
                <img
                    alt=""
                    src="/snowman.svg"
                    className="pointer-events-none absolute bottom-0 left-0 w-11 sm:w-24"
                />
                <img
                    alt=""
                    src="/christmas-tree.svg"
                    className="pointer-events-none absolute right-0 bottom-0 w-11 sm:w-24"
                />
                <h1 className="text-3xl font-bold wrap-anywhere">
                    {activity.name}
                </h1>
                <p className="mt-2 text-emerald-50/85">
                    เริ่ม{' '}
                    {new Date(startsAt).toLocaleString('th-TH', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                    })}{' '}
                    น.
                    {endsAt !== null && (
                        <>
                            {' '}
                            สิ้นสุด{' '}
                            {new Date(endsAt).toLocaleString('th-TH', {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                            })}{' '}
                            น.
                        </>
                    )}{' '}
                    ·{' '}
                    {activity.demo
                        ? 'กิจกรรมตัวอย่าง · รีเฟรชเพื่อเริ่มใหม่'
                        : live?.cancelled
                          ? 'ยกเลิกกิจกรรมแล้ว'
                          : 'กิจกรรมจับฉลาก'}
                </p>
            </div>
            <section className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-[#fffdf8] p-5 text-emerald-950 shadow-lg dark:bg-[#092f28] dark:text-emerald-50">
                {!left ? (
                    <h2 className="text-lg font-bold">จับฉลากครบทุกคนแล้ว</h2>
                ) : timingError ? (
                    <p>{error}</p>
                ) : (
                    <div className="w-full sm:max-w-sm">
                        <label className="font-semibold" htmlFor="participant">
                            ชื่อผู้จับฉลาก
                        </label>
                        <Input
                            id="participant"
                            autoComplete="off"
                            className="my-2 h-11"
                            readOnly
                            value={
                                live ? live.participantName : demoLogin(code)
                            }
                        />
                        <p
                            aria-live="polite"
                            className={
                                code && error
                                    ? 'text-red-600 dark:text-red-300'
                                    : ''
                            }
                        >
                            {error ?? 'เลือกเปิดฉลากได้ 1 ใบ'}
                        </p>
                    </div>
                )}
                <div className="flex flex-wrap gap-6">
                    <div>
                        <Ticket className="mb-2 text-emerald-600" />
                        ฉลากคงเหลือ{' '}
                        <strong>
                            {left} / {total} ใบ
                        </strong>
                    </div>
                    <div>
                        <Gift className="mb-2 text-red-500" />
                        รางวัลคงเหลือ <strong>{prizesLeft} ใบ</strong>
                    </div>
                </div>
            </section>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8">
                {Array.from({ length: total }, (_, i) => {
                    const card = i + 1;
                    const result = cards.get(card);
                    return result ? (
                        <div
                            key={card}
                            className={
                                'flex min-h-36 flex-col items-center justify-center gap-2 rounded-xl border p-2 text-center wrap-anywhere ' +
                                (result.prizeId === null
                                    ? 'border-gray-200 bg-gray-100 text-gray-800'
                                    : 'border-amber-300 bg-amber-100 text-amber-950')
                            }
                        >
                            <span className="text-xs">ใบที่ {card}</span>
                            {result.prizeId !== null && <Trophy size={20} />}
                            <strong>{result.label}</strong>
                            <span>{participantLabel(result)}</span>
                        </div>
                    ) : (
                        <button
                            key={card}
                            type="button"
                            aria-label={'เปิดฉลากใบที่ ' + card}
                            disabled={
                                !!error ||
                                !!revealed ||
                                live?.pendingCard != null ||
                                live?.opened.includes(card)
                            }
                            onClick={() => reveal(card)}
                            className="min-h-36 rounded-xl bg-linear-to-br from-[#dc2541] to-[#910e29] p-1.5 text-amber-100 shadow-md ring-1 ring-amber-200/70 even:from-[#14855d] even:to-[#04503d] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-amber-200 enabled:cursor-pointer enabled:hover:-translate-y-1 enabled:hover:shadow-lg motion-safe:transition"
                        >
                            <span className="flex h-full min-h-32 flex-col items-center justify-center gap-3 rounded-lg border border-amber-100/60 bg-[repeating-linear-gradient(45deg,transparent_0_6px,#ffffff0a_6px_8px)]">
                                {live?.pendingCard === card ? (
                                    <Spinner className="size-10" />
                                ) : (
                                    <Cookie
                                        className="size-10"
                                        strokeWidth={1.5}
                                    />
                                )}
                                <span className="text-lg font-bold tabular-nums">
                                    {live?.opened.includes(card)
                                        ? 'เปิดแล้ว'
                                        : String(card).padStart(2, '0')}
                                </span>
                            </span>
                        </button>
                    );
                })}
            </div>
            {results.length > 0 && (
                <section>
                    <div className="mt-10 mb-4 flex items-center justify-between gap-2">
                        <h2 className="font-bold sm:text-xl">
                            ประวัติการจับฉลาก ({results.length})
                        </h2>
                        {live?.exportUrl && (
                            <Button asChild size="sm" variant="secondary">
                                <a href={live.exportUrl} download>
                                    <FileSpreadsheet aria-hidden="true" />
                                    Export Excel
                                </a>
                            </Button>
                        )}
                    </div>
                    <ol className="divide-y rounded-xl bg-[#fffdf8] px-4 text-emerald-950 dark:bg-[#092f28] dark:text-emerald-50">
                        {results.map((result) => (
                            <li
                                key={result.card}
                                className="grid grid-cols-[auto_1fr_1fr] items-center gap-x-4 gap-y-1 py-4 wrap-anywhere sm:grid-cols-[auto_1fr_2fr_auto]"
                            >
                                <span>ใบที่ {result.card}</span>
                                <span>{participantLabel(result)}</span>
                                <strong>{result.label}</strong>
                                <time
                                    dateTime={new Date(
                                        result.drawnAt,
                                    ).toISOString()}
                                    className="col-span-full text-xs text-emerald-800 tabular-nums sm:col-span-1 sm:text-sm dark:text-emerald-200"
                                >
                                    {drawTime.format(result.drawnAt)} น.
                                </time>
                            </li>
                        ))}
                    </ol>
                </section>
            )}
            <Dialog
                open={!!revealed}
                onOpenChange={(open) => {
                    if (!open) {
                        void sound.current?.close();
                        sound.current = null;
                        setRevealed(null);
                    }
                }}
            >
                {revealed && (
                    <DialogContent
                        lang="th"
                        className="max-h-[90vh] overflow-y-auto border-t-4 border-t-emerald-700 text-center wrap-anywhere sm:max-w-sm"
                    >
                        {revealed.prizeId !== null ? (
                            <>
                                <PrizeConfetti />
                                <Trophy className="mx-auto size-14 text-amber-500 motion-safe:animate-in motion-safe:duration-500 motion-safe:zoom-in-50" />
                            </>
                        ) : (
                            <Cookie className="mx-auto size-14 text-stone-400 motion-safe:animate-[spin_4s_linear_infinite]" />
                        )}
                        <DialogTitle>{revealed.label}</DialogTitle>
                        <DialogDescription>
                            {participantLabel(revealed)} · ฉลากใบที่{' '}
                            {revealed.card}
                        </DialogDescription>
                        <DialogClose asChild>
                            <Button className="bg-[#c81835] text-white hover:bg-[#aa102b]">
                                {!left ? (
                                    <ListChecks />
                                ) : activity.demo ? (
                                    <ArrowRight />
                                ) : (
                                    <X />
                                )}
                                {!left
                                    ? 'ดูผลทั้งหมด'
                                    : activity.demo
                                      ? 'คนถัดไป'
                                      : 'ปิด'}
                            </Button>
                        </DialogClose>
                    </DialogContent>
                )}
            </Dialog>
        </main>
    );
}
