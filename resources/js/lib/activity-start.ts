import {
    format,
    isBefore,
    isSameDay,
    set,
    startOfDay,
    startOfMinute,
    addMinutes,
} from 'date-fns';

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

export function nextMinute(timestamp: number) {
    return addMinutes(startOfMinute(timestamp), 1);
}

export function timeLimits(
    fields: ReturnType<typeof startFields>,
    minimum: Date,
) {
    const sameDay = fields.date && isSameDay(fields.date, minimum);
    const hour = sameDay ? minimum.getHours() : 0;
    const minute =
        sameDay && Number(fields.hour) === hour ? minimum.getMinutes() : 0;
    return { hour, minute };
}

export function restrictTime(
    fields: ReturnType<typeof startFields>,
    minimum: Date,
) {
    if (!fields.date || isBefore(fields.date, startOfDay(minimum))) {
        return startFields(null);
    }
    const limits = timeLimits(fields, minimum);
    if (!fields.hour || Number(fields.hour) < limits.hour) {
        return { ...fields, hour: '', minute: '' };
    }
    return Number(fields.minute) < limits.minute
        ? { ...fields, minute: '' }
        : fields;
}
