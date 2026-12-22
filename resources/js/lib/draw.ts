export function employeeCodes(value: string) {
    return [...new Set(value.split(/[\s,]+/).filter(Boolean))];
}

export function ticketCount(prizes: { name: string; quantity: string }[]) {
    return prizes.reduce((total, prize) => {
        const count = Number(prize.quantity);
        return prize.name.trim() && Number.isSafeInteger(count) && count > 0
            ? total + count
            : total;
    }, 0);
}

export type DrawResult = {
    card: number;
    drawnAt: number;
    code: string;
    login?: string | null;
    prizeId: number | null;
    label: string;
};

export type Activity = {
    demo?: boolean;
    name: string;
    startsAt: number;
    endsAt: number | null;
    codes: string[];
    prizes: { id: number; name: string; quantity: string }[];
    miss: string;
    results: DrawResult[];
};

export function participantCode(activity: Activity, employeeId: string) {
    return activity.demo
        ? (activity.codes[activity.results.length] ?? '')
        : employeeId;
}

export function drawTimeError(activity: Activity, now: number) {
    if (now < activity.startsAt) {
        return 'ยังไม่ถึงเวลาเริ่มกิจกรรม';
    }
    if (activity.endsAt !== null && now >= activity.endsAt) {
        return 'กิจกรรมสิ้นสุดแล้ว';
    }
    return null;
}

export function drawError(activity: Activity, code: string, now: number) {
    if (ticketCount(activity.prizes) > activity.codes.length) {
        return 'ไม่สามารถดำเนินการต่อได้ จำนวนฉลากรางวัลมากกว่าจำนวนผู้มีสิทธิ์';
    }
    const timingError = drawTimeError(activity, now);
    if (timingError) return timingError;
    if (!activity.codes.includes(code)) {
        return 'รหัสพนักงานนี้ไม่มีสิทธิ์เข้าร่วมกิจกรรม';
    }
    if (activity.results.some((result) => result.code === code)) {
        return 'รหัสพนักงานนี้จับฉลากแล้ว';
    }
    return null;
}

function randomIndex(size: number) {
    const range = 2 ** 32;
    const limit = range - (range % size);
    const sample = new Uint32Array(1);
    do {
        crypto.getRandomValues(sample);
    } while (sample[0] >= limit);
    return sample[0] % size;
}

export function openCard(
    activity: Activity,
    code: string,
    card: number,
    now: number,
    pick = randomIndex,
): DrawResult | null {
    const { codes, results, prizes, miss } = activity;
    if (
        drawError(activity, code, now) ||
        !Number.isInteger(card) ||
        card < 1 ||
        card > codes.length ||
        results.some((result) => result.card === card)
    ) {
        return null;
    }

    const remaining = new Map(
        prizes.map((prize) => [prize.id, Number(prize.quantity)]),
    );
    for (const { prizeId } of results) {
        if (prizeId !== null) {
            remaining.set(prizeId, (remaining.get(prizeId) ?? 0) - 1);
        }
    }

    let index = pick(codes.length - results.length);
    for (const prize of prizes) {
        const quantity = remaining.get(prize.id) ?? 0;
        if (index < quantity) {
            return {
                card,
                code,
                drawnAt: now,
                prizeId: prize.id,
                label: prize.name,
            };
        }
        index -= quantity;
    }
    return { card, code, drawnAt: now, prizeId: null, label: miss };
}

export function demoActivity(startsAt: number): Activity {
    return {
        demo: true,
        name: 'จับฉลากของขวัญคริสต์มาส',
        startsAt,
        endsAt: null,
        codes: Array.from({ length: 16 }, (_, index) =>
            String(index + 1).padStart(3, '0'),
        ),
        prizes: [
            { id: 0, name: '5,000 บาท', quantity: '1' },
            { id: 1, name: '1,000 บาท', quantity: '2' },
            { id: 2, name: '500 บาท', quantity: '5' },
        ],
        miss: 'เสียใจด้วย โอกาสหน้าลองใหม่',
        results: [],
    };
}
