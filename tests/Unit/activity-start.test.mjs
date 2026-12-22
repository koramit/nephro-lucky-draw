import assert from 'node:assert/strict';
import test from 'node:test';
import {
    nextMinute,
    restrictTime,
    startFields,
    startTimestamp,
    thaiDate,
    thaiMonth,
} from '../../resources/js/lib/activity-start.ts';

test('shows the Thai month and Buddhist year without changing the saved date', () => {
    const date = new Date(2026, 11, 22);

    assert.equal(thaiMonth.format(date), 'ธันวาคม 2569');
    assert.equal(thaiDate.format(date), '22 ธันวาคม 2569');
    assert.equal(
        startTimestamp({ date, hour: '13', minute: '05' }),
        new Date(2026, 11, 22, 13, 5).getTime(),
    );
});

for (const time of ['00:00', '09:05', '23:59']) {
    test(`preserves local ${time} when editing a start time`, () => {
        const timestamp = new Date('2026-01-01T' + time).getTime();

        const fields = startFields(timestamp);

        assert.equal(fields.hour + ':' + fields.minute, time);
        assert.equal(startTimestamp(fields), timestamp);
    });
}

test('requires a day, hour and minute before submitting a timestamp', () => {
    const fields = startFields(0);

    assert.equal(startTimestamp({ ...fields, date: undefined }), null);
    assert.equal(startTimestamp({ ...fields, hour: '' }), null);
    assert.equal(startTimestamp({ ...fields, minute: '' }), null);
});

test('only later minutes are available on the same date', () => {
    const minimum = nextMinute(new Date('2026-12-22T13:05:30').getTime());
    const fields = startFields(new Date('2026-12-22T13:05').getTime());
    assert.equal(restrictTime(fields, minimum).minute, '');
    assert.equal(restrictTime({ ...fields, hour: '12' }, minimum).hour, '');
    const later = { ...fields, minute: '06' };
    assert.deepEqual(restrictTime(later, minimum), later);
});

test('a 23:59 cutoff requires the next day and allows midnight', () => {
    const cutoff = new Date('2026-12-22T23:59').getTime();
    const minimum = nextMinute(cutoff);
    assert.deepEqual(
        restrictTime(startFields(cutoff), minimum),
        startFields(null),
    );
    const midnight = startFields(new Date('2026-12-23T00:00').getTime());
    assert.deepEqual(restrictTime(midnight, minimum), midnight);
});
