import { ActivityDate, TimeSelect } from '@/components/activity-start';
import {
    nextMinute,
    restrictTime,
    timeLimits,
    startFields,
    startTimestamp,
    thaiDate,
} from '@/lib/activity-start';
import RemoveActivityButton from '@/components/remove-activity-button';
import { prepareToastSound } from '@/lib/toast-sound';
import InputError from '@/components/input-error';
import { Spinner } from '@/components/ui/spinner';
import ActionLink from '@/components/action-link';
import { useClipboard } from '@/hooks/use-clipboard';
import { Head, router, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    Save,
    CalendarDays,
    ClipboardList,
    Copy,
    Gift,
    Plus,
    Trash2,
    Users,
    type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import DrawArt from '@/components/draw-art';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { employeeCodes, ticketCount, type Activity } from '@/lib/draw';
import { home } from '@/routes';

import { show, update } from '@/routes/activities';

const field =
    'mt-2 h-11 rounded-lg border-stone-300 shadow-none focus-visible:ring-emerald-100 focus-visible:border-emerald-600 dark:border-stone-600';
const panel =
    'rounded-2xl border border-white/20 bg-[#fffdf8] text-emerald-950 shadow-lg dark:border-emerald-800 dark:bg-[#092f28] dark:text-emerald-50';
const muted = 'text-stone-500 dark:text-stone-400';

function Section({
    icon: Icon,
    title,
    children,
}: {
    icon: LucideIcon;
    title: string;
    children: ReactNode;
}) {
    return (
        <section className={panel + ' p-5 sm:p-6'}>
            <h2 className="mb-5 flex items-center gap-3 text-lg font-bold">
                <span className="rounded-xl bg-[#fce4e7] p-2 text-[#b41431]">
                    <Icon size={21} />
                </span>
                {title}
            </h2>
            {children}
        </section>
    );
}

function emptyDraw() {
    return {
        name: '',
        start: startFields(null),
        end: startFields(null),
        codes: '',
        prizes: [{ id: 0, name: '', quantity: '1' }],
        miss: 'เสียใจด้วย โอกาสหน้าลองใหม่',
    };
}

type Draw = ReturnType<typeof emptyDraw>;

type Editable = { sqid: string } & (
    | { starts_at: null }
    | (Pick<Activity, 'name' | 'miss' | 'prizes' | 'codes'> & {
          starts_at: number;
          ends_at: number | null;
      })
);
export default function ActivityForm({
    activity,
    locked = false,
}: {
    activity: Editable;
    locked?: boolean;
}) {
    const { errors } = usePage().props;
    const [, copy] = useClipboard();

    async function copyActivityLink() {
        const url = new URL(show.url(activity.sqid), window.location.origin)
            .href;

        if (await copy(url)) {
            toast.success('คัดลอกลิงก์กิจกรรมแล้ว');
        } else {
            window.prompt('กรุณาคัดลอกลิงก์กิจกรรมด้วยตนเอง', url);
        }
    }

    const title = activity.starts_at === null ? 'บันทึกกิจกรรม' : 'บันทึกการแก้ไข';
    const [removing, setRemoving] = useState(false);
    const [busy, setBusy] = useState(false);
    const [draw, setDraw] = useState(() => {
        if (activity.starts_at === null) return emptyDraw();
        return {
            ...activity,
            codes: activity.codes.join('\n'),
            start: startFields(activity.starts_at),
            end: startFields(activity.ends_at),
        };
    });
    const [now, setNow] = useState(Date.now);
    useEffect(() => {
        if (locked) return;
        const timer = window.setTimeout(
            () => setNow(Date.now()),
            nextMinute(now).getTime() - Date.now(),
        );
        return () => window.clearTimeout(timer);
    }, [locked, now]);

    const startsAt = startTimestamp(draw.start);
    const expired = !locked && startsAt !== null && startsAt <= now;
    const schedule = [
        {
            key: 'start',
            label: 'เริ่ม',
            minimum: nextMinute(now),
            error: expired
                ? 'วันและเวลาเริ่มกิจกรรมต้องอยู่ในอนาคต'
                : errors.starts_at,
        },
        {
            key: 'end',
            label: 'สิ้นสุด',
            minimum: nextMinute(startsAt ?? now),
            error: errors.ends_at,
        },
    ] as const;
    const nextId = useRef(Math.max(...draw.prizes.map((p) => p.id)) + 1);
    const [addedPrizeId, setAddedPrizeId] = useState<number | null>(null);
    const [submittedPrizeIds, setSubmittedPrizeIds] = useState<number[]>([]);
    const codesError =
        errors.codes ??
        Object.entries(errors).find(([key]) => key.startsWith('codes.'))?.[1];
    const codes = employeeCodes(draw.codes);
    const count = ticketCount(draw.prizes);

    function updatePrize(
        id: number,
        changes: Partial<Pick<Draw['prizes'][number], 'name' | 'quantity'>>,
    ) {
        setDraw({
            ...draw,
            prizes: draw.prizes.map((prize) =>
                prize.id === id ? { ...prize, ...changes } : prize,
            ),
        });
    }

    return (
        <div
            lang="th"
            className="winter-background min-h-screen p-4 text-white"
        >
            <Head title={title} />
            <ActionLink icon={ArrowLeft} href={home()}>
                กิจกรรมทั้งหมด
            </ActionLink>
            {locked && (
                <p className="mt-4">
                    มีผู้จับฉลากแล้ว แก้ไขได้เฉพาะชื่อกิจกรรมและข้อความเมื่อไม่ได้รางวัล
                </p>
            )}
            <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
                <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
                <p className="mt-2 text-base text-emerald-50/85">
                    กำหนดช่วงเวลากิจกรรม ผู้มีสิทธิ์เข้าร่วม และรายการรางวัล
                </p>
                <form
                    noValidate
                    className="mt-7 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_350px] lg:gap-x-8"
                    onSubmit={(event) => {
                        event.preventDefault();
                        if (removing || busy || expired) return;
                        const payload = locked
                            ? { name: draw.name, miss: draw.miss }
                            : {
                                  name: draw.name,
                                  miss: draw.miss,
                                  prizes: draw.prizes,
                                  codes,
                                  starts_at: startsAt,
                                  ends_at: startTimestamp(draw.end),
                              };
                        prepareToastSound();
                        setBusy(true);
                        router.visit(update(activity.sqid), {
                            data: payload,
                            preserveState: true,
                            onError: () =>
                                setSubmittedPrizeIds(
                                    draw.prizes.map((prize) => prize.id),
                                ),
                            onFinish: () => setBusy(false),
                        });
                    }}
                >
                    <div className="grid min-w-0 gap-5 font-medium">
                        <Section icon={CalendarDays} title="ข้อมูลกิจกรรม">
                            <label>
                                ชื่อกิจกรรม
                                <Input
                                    className={field}
                                    placeholder="เช่น จับฉลากงานปีใหม่"
                                    value={draw.name}
                                    onChange={(e) =>
                                        setDraw({
                                            ...draw,
                                            name: e.target.value,
                                        })
                                    }
                                />
                                <InputError
                                    role="alert"
                                    message={errors.name}
                                />
                            </label>
                            {schedule.map(({ key, label, minimum, error }) => {
                                const fields = draw[key];
                                const limits = timeLimits(fields, minimum);
                                const disabled =
                                    locked ||
                                    (key === 'end' &&
                                        (startsAt === null || expired));
                                function change(
                                    values: Partial<typeof fields>,
                                ) {
                                    const updated = restrictTime(
                                        { ...fields, ...values },
                                        minimum,
                                    );
                                    if (key === 'end') {
                                        setDraw({ ...draw, end: updated });
                                        return;
                                    }
                                    const start = startTimestamp(updated);
                                    setDraw({
                                        ...draw,
                                        start: updated,
                                        end:
                                            start === null
                                                ? draw.end
                                                : restrictTime(
                                                      draw.end,
                                                      nextMinute(start),
                                                  ),
                                    });
                                }
                                return (
                                    <fieldset
                                        key={key}
                                        disabled={disabled}
                                        className="mt-5 grid gap-4 sm:grid-cols-2"
                                    >
                                        <div className="min-w-0">
                                            <label htmlFor={key + '-date'}>
                                                วันที่{label}กิจกรรม
                                            </label>
                                            <ActivityDate
                                                minimum={minimum}
                                                id={key + '-date'}
                                                label={'วันที่' + label + 'กิจกรรม'}
                                                className={field}
                                                disabled={disabled}
                                                value={fields.date}
                                                onChange={(date) =>
                                                    change({ date })
                                                }
                                            />
                                        </div>
                                        <fieldset className="min-w-0">
                                            <legend>เวลา{label}กิจกรรม</legend>
                                            <div className="mt-2 flex items-center gap-2">
                                                <TimeSelect
                                                    unit="ชั่วโมง"
                                                    className={field}
                                                    minimum={limits.hour}
                                                    disabled={
                                                        disabled || !fields.date
                                                    }
                                                    value={fields.hour}
                                                    onChange={(hour) =>
                                                        change({ hour })
                                                    }
                                                />
                                                <span aria-hidden="true">
                                                    :
                                                </span>
                                                <TimeSelect
                                                    unit="นาที"
                                                    className={field}
                                                    minimum={limits.minute}
                                                    disabled={
                                                        disabled || !fields.hour
                                                    }
                                                    value={fields.minute}
                                                    onChange={(minute) =>
                                                        change({ minute })
                                                    }
                                                />
                                            </div>
                                        </fieldset>
                                        <InputError
                                            role="alert"
                                            className="sm:col-span-2"
                                            message={error}
                                        />
                                    </fieldset>
                                );
                            })}
                        </Section>
                        <fieldset
                            disabled={locked}
                            className="grid min-w-0 gap-5"
                        >
                            <Section icon={Users} title="ผู้มีสิทธิ์เข้าร่วม">
                                <div className="flex items-center justify-between">
                                    <label htmlFor="codes">รหัสพนักงาน</label>
                                    <span
                                        aria-live="polite"
                                        className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800"
                                    >
                                        {codes.length} คน
                                    </span>
                                </div>
                                <textarea
                                    id="codes"
                                    spellCheck={false}
                                    rows={4}
                                    className="mt-2 block w-full rounded-lg border border-stone-300 p-3 font-normal placeholder:text-stone-500 focus:border-emerald-600 focus:ring-3 focus:ring-emerald-100 focus:outline-none dark:border-stone-600"
                                    placeholder={
                                        'วางรหัสพนักงานจาก Excel ที่นี่ เช่น\n00123\n00124'
                                    }
                                    value={draw.codes}
                                    onChange={(e) =>
                                        setDraw({
                                            ...draw,
                                            codes: e.target.value,
                                        })
                                    }
                                />
                                <InputError role="alert" message={codesError} />
                                <p
                                    className={
                                        'mt-2 text-xs leading-5 font-normal ' +
                                        muted
                                    }
                                >
                                    เฉพาะรหัสที่ระบุเท่านั้นที่มีสิทธิ์เข้าร่วม
                                    วางได้หลายแถวหรือหลายคอลัมน์
                                    ระบบจะนับรหัสซ้ำเพียงครั้งเดียว
                                </p>
                                {draw.codes && !codes.length && (
                                    <p role="alert" className="text-red-600">
                                        กรุณาระบุรหัสพนักงานอย่างน้อย 1 รหัส
                                    </p>
                                )}
                            </Section>
                            <Section icon={Gift} title="รายการรางวัล">
                                <InputError
                                    role="alert"
                                    message={errors.prizes}
                                />
                                <div className="grid grid-cols-[1fr_5rem_2.25rem] items-start gap-x-2 gap-y-3 sm:grid-cols-[1fr_7rem_2.25rem] sm:gap-x-4">
                                    <span>ชื่อรางวัล</span>
                                    <span>จำนวน (ใบ)</span>
                                    <span />
                                    {draw.prizes.map((prize, index) => {
                                        const key =
                                            'prizes.' +
                                            submittedPrizeIds.indexOf(prize.id);
                                        return (
                                            <div
                                                key={prize.id}
                                                className="contents"
                                            >
                                                <div>
                                                    <Input
                                                        className={
                                                            field + ' mt-0'
                                                        }
                                                        aria-label={
                                                            'ชื่อรางวัล ' +
                                                            (index + 1)
                                                        }
                                                        placeholder="เช่น 5,000 บาท"
                                                        autoFocus={
                                                            prize.id ===
                                                            addedPrizeId
                                                        }
                                                        value={prize.name}
                                                        onChange={(e) =>
                                                            updatePrize(
                                                                prize.id,
                                                                {
                                                                    name: e
                                                                        .target
                                                                        .value,
                                                                },
                                                            )
                                                        }
                                                    />
                                                    <InputError
                                                        role="alert"
                                                        message={
                                                            errors[
                                                                key + '.name'
                                                            ] ??
                                                            errors[
                                                                key + '.id'
                                                            ] ??
                                                            errors[key]
                                                        }
                                                    />
                                                </div>
                                                <div>
                                                    <Input
                                                        className={
                                                            field + ' mt-0'
                                                        }
                                                        aria-label={
                                                            'จำนวนรางวัล ' +
                                                            (index + 1)
                                                        }
                                                        type="number"
                                                        min={1}
                                                        max={
                                                            Number.MAX_SAFE_INTEGER
                                                        }
                                                        value={prize.quantity}
                                                        onChange={(e) =>
                                                            updatePrize(
                                                                prize.id,
                                                                {
                                                                    quantity:
                                                                        e.target
                                                                            .value,
                                                                },
                                                            )
                                                        }
                                                    />
                                                    <InputError
                                                        role="alert"
                                                        message={
                                                            errors[
                                                                key +
                                                                    '.quantity'
                                                            ]
                                                        }
                                                    />
                                                </div>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-11"
                                                    aria-label={
                                                        'ลบรางวัล ' + (index + 1)
                                                    }
                                                    disabled={
                                                        draw.prizes.length === 1
                                                    }
                                                    onClick={() =>
                                                        setDraw({
                                                            ...draw,
                                                            prizes: draw.prizes.filter(
                                                                (item) =>
                                                                    item.id !==
                                                                    prize.id,
                                                            ),
                                                        })
                                                    }
                                                >
                                                    <Trash2 />
                                                </Button>
                                            </div>
                                        );
                                    })}
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="my-4 w-full border-dashed text-[#b41431] dark:text-emerald-300"
                                    onClick={() => {
                                        const id = nextId.current++;
                                        setAddedPrizeId(id);
                                        setDraw({
                                            ...draw,
                                            prizes: [
                                                ...draw.prizes,
                                                { id, name: '', quantity: '1' },
                                            ],
                                        });
                                    }}
                                >
                                    <Plus />
                                    เพิ่มรายการรางวัล
                                </Button>
                            </Section>
                        </fieldset>
                        <Section icon={Gift} title="กรณีไม่ได้รางวัล">
                            <label>
                                ข้อความบนฉลากเมื่อไม่ได้รางวัล
                                <Input
                                    className={field}
                                    value={draw.miss}
                                    onChange={(e) =>
                                        setDraw({
                                            ...draw,
                                            miss: e.target.value,
                                        })
                                    }
                                />
                                <InputError
                                    role="alert"
                                    message={errors.miss}
                                />
                            </label>
                        </Section>
                    </div>
                    <aside
                        className={
                            panel +
                            ' min-w-0 overflow-hidden lg:sticky lg:top-6'
                        }
                    >
                        <DrawArt />
                        <div className="p-6">
                            <h2 className="flex items-center gap-2 text-lg font-bold">
                                <ClipboardList className="size-5 text-[#ce1936]" />
                                สรุปกิจกรรม
                            </h2>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={copyActivityLink}
                                className="mt-4 h-11 w-full rounded-xl"
                            >
                                <Copy />
                                คัดลอกลิงก์กิจกรรม
                            </Button>
                            <p className="mt-5 text-base font-semibold wrap-anywhere">
                                {draw.name.trim() || 'ยังไม่ได้ระบุชื่อกิจกรรม'}
                            </p>
                            {schedule.map(({ key, label }) => {
                                const { date, hour, minute } = draw[key];
                                return (
                                    <p key={key} className={'mt-1 ' + muted}>
                                        {label}{' '}
                                        {date
                                            ? thaiDate.format(date)
                                            : 'ยังไม่ระบุวัน'}
                                        {hour &&
                                            minute &&
                                            ' · ' + hour + ':' + minute + ' น.'}
                                    </p>
                                );
                            })}
                            <dl className="my-6 grid gap-4 border-y border-dashed py-5">
                                <div className="flex justify-between">
                                    <dt className={muted}>ผู้มีสิทธิ์เข้าร่วม</dt>
                                    <dd className="font-semibold">
                                        {codes.length} คน
                                    </dd>
                                </div>
                                <div className="flex justify-between">
                                    <dt className={muted}>ฉลากรางวัลทั้งหมด</dt>
                                    <dd className="font-semibold">
                                        {count} ใบ
                                    </dd>
                                </div>
                                <div className="flex justify-between">
                                    <dt className={muted}>ฉลากไม่ได้รางวัล</dt>
                                    <dd>
                                        {Math.max(0, codes.length - count)} ใบ
                                    </dd>
                                </div>
                            </dl>
                            {count > codes.length && (
                                <p
                                    role="alert"
                                    className="mb-4 text-red-600 dark:text-red-300"
                                >
                                    ไม่สามารถดำเนินการต่อได้ จำนวนฉลากรางวัล ({count}{' '}
                                    ใบ) มากกว่าจำนวนผู้มีสิทธิ์ ({codes.length} คน)
                                </p>
                            )}
                            <Button
                                type="submit"
                                disabled={busy || removing || expired}
                                className="h-12 w-full rounded-xl bg-[#c81835] text-base font-semibold text-white hover:bg-[#aa102b]"
                            >
                                {busy ? <Spinner /> : <Save />}
                                {title}
                            </Button>
                            <RemoveActivityButton
                                activityId={activity.sqid}
                                hasDraws={locked}
                                disabled={busy}
                                onProcessingChange={setRemoving}
                                className="mt-3 w-full text-red-700 hover:text-red-800 dark:text-red-300"
                            />
                        </div>
                    </aside>
                </form>
            </main>
        </div>
    );
}
