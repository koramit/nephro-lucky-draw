import { format, set } from 'date-fns';

export const thaiMonth = new Intl.DateTimeFormat('th-TH-u-ca-buddhist', {
    month: 'long',
    year: 'numeric',
});

export const thaiDate = new Intl.DateTimeFormat('th-TH-u-ca-buddhist', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
});

export function startFields(timestamp: number | null) {
    const date = timestamp === null ? undefined : new Date(timestamp);
    return {
        date,
        hour: date ? format(date, 'HH') : '',
        minute: date ? format(date, 'mm') : '',
    };
}

export function startTimestamp({
    date,
    hour,
    minute,
}: ReturnType<typeof startFields>) {
    if (!date || !hour || !minute) return null;

    return set(date, {
        hours: Number(hour),
        minutes: Number(minute),
        seconds: 0,
        milliseconds: 0,
    }).getTime();
}
