import assert from 'node:assert/strict';
import test from 'node:test';
import {
    demoActivity,
    employeeCodes,
    ticketCount,
    openCard,
    participantCode,
} from '../../resources/js/lib/draw.ts';

test('keeps unique Excel codes including leading zeros and ignores empty cells', () => {
    assert.deepEqual(employeeCodes(' 001\tA2\r\n001\n\n1, A2 '), [
        '001',
        'A2',
        '1',
    ]);
    assert.deepEqual(employeeCodes(' \t\n'), []);
});

test('counts only named tickets with positive whole quantities', () => {
    assert.equal(
        ticketCount([
            { name: 'A', quantity: '2' },
            { name: 'B', quantity: '3' },
            { name: ' ', quantity: '1' },
            { name: 'C', quantity: '-1' },
            { name: 'D', quantity: '1.5' },
        ]),
        5,
    );
});

function activity() {
    return {
        startsAt: 10,
        endsAt: 1000,
        codes: ['001', '002', '003', '004'],
        prizes: [
            { id: 0, name: 'A', quantity: '2' },
            { id: 1, name: 'B', quantity: '1' },
        ],
        miss: 'ลองใหม่',
        results: [],
    };
}

test('the same card can reveal any remaining outcome at selection time', () => {
    const draw = activity();
    const labels = [0, 1, 2, 3].map(
        (index) => openCard(draw, '001', 3, 10, () => index).label,
    );
    assert.deepEqual(labels, ['A', 'A', 'B', 'ลองใหม่']);
});

test('each draw consumes one ticket including misses and respects prize quantities', () => {
    const draw = activity();
    const sizes = [];
    draw.codes.forEach((code, index) => {
        draw.results.push(
            openCard(draw, code, 4 - index, 20 + index, (size) => {
                sizes.push(size);
                return size - 1;
            }),
        );
    });
    assert.equal(draw.results[1].drawnAt, 21);
    assert.deepEqual(sizes, [4, 3, 2, 1]);
    assert.deepEqual(
        draw.results.map((result) => result.label),
        ['ลองใหม่', 'B', 'A', 'A'],
    );
    assert.deepEqual(draw.results[0], {
        card: 4,
        drawnAt: 20,
        code: '001',
        label: 'ลองใหม่',
        prizeId: null,
    });
});

test('blocks invalid attempts before sampling', () => {
    const draw = activity();
    draw.results.push(openCard(draw, '001', 2, 10, () => 0));
    const reject = (code, card, time = 10) =>
        assert.equal(
            openCard(draw, code, card, time, () =>
                assert.fail('unexpected draw'),
            ),
            null,
        );
    reject('002', 1, 9);
    reject('002', 1, 1000);
    reject('999', 1);
    reject('001', 1);
    reject('002', 2);
    reject('002', 0);
    reject('002', 5);
    draw.prizes[0].quantity = '4';
    reject('002', 1);
});

test('allows exactly as many prizes as participants', () => {
    const draw = activity();
    draw.prizes[0].quantity = '3';
    assert.equal(openCard(draw, '004', 4, 10, (size) => size - 1).label, 'B');
});

test('demo starts ready to play and refreshes with a fresh set of cards', () => {
    const activity = demoActivity(100);
    for (const code of activity.codes) {
        activity.results.push(
            openCard(activity, code, activity.results.length + 1, 100, () => 0),
        );
    }

    assert.equal(activity.results.length, 16);
    assert.equal(activity.results[0].code, '001');
    assert.equal(
        activity.results.filter((result) => result.prizeId !== null).length,
        8,
    );
    assert.deepEqual(demoActivity(200).results, []);
});

test('only a demo advances to the next sample employee after a draw', () => {
    const draw = activity();
    draw.results.push(openCard(draw, '001', 1, 10));
    assert.equal(participantCode(draw, '001'), '001');
    assert.equal(participantCode(draw, '999'), '999');
    assert.equal(participantCode({ ...draw, demo: true }, '999'), '002');
});
