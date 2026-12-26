const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync('index.html', 'utf8');
const script = fs.readFileSync('script.js', 'utf8');

// Run the browser script with the real table text, a controllable local date
// and only the DOM/timer operations the display needs.
function display(localTime, page = html, intl = Intl) {
    let now = new Date(localTime);
    class Clock extends Date {
        constructor(...args) { super(...(args.length ? args : [now])); }
    }
    const timers = [];
    const writes = {};
    const elements = {};
    for (const [, id] of page.matchAll(/\bid="([^"]+)"/g)) {
        writes[id] = [];
        elements[id] = {
            set innerText(value) { writes[id].push(value); },
            set textContent(value) { writes[id].push(value); },
            set innerHTML(value) { writes[id].push(value.replace(/<[^>]+>/g, '')); },
        };
    }
    const table = page.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/)[1];
    if (elements.jamatSchedule) {
        elements.jamatSchedule.rows = Array.from(table.matchAll(/<tr>([\s\S]*?)<\/tr>/g), row => ({
            cells: Array.from(row[1].matchAll(/<td[^>]*>(.*?)<\/td>/g), cell => ({ textContent: cell[1] })),
        }));
    }
    function schedule(fn, delay) {
        if (delay === 1000) timers.push(fn);
    }
    vm.runInNewContext(script, {
        Date: Clock, Intl: intl,
        document: { getElementById: id => elements[id], querySelectorAll: () => [{ style: {} }] },
        setTimeout: schedule, setInterval: schedule,
    });
    return {
        writes,
        get countdown() { return writes.timeUntilNextJamat.at(-1); },
        tick(time) {
            now = new Date(time);
            for (const callback of [...timers]) callback();
        },
    };
}

test('noon and midnight each render once, with the correct period', () => {
    const board = display('2024-07-08T12:00:00');
    board.tick('2024-07-09T00:00:00');
    assert.deepEqual(board.writes.MyClockDisplay, ['12:00:00 PM', '12:00:00 AM']);
});

test('civil Hijri date at the start of 1446 AH', () => {
    assert.equal(display('2024-07-08T12:00:00').writes.hijriDate[0], 'Muharram 1, 1446 AH');
});

test('a missing Islamic calendar never displays a Gregorian fallback as Hijri', () => {
    const unsupported = { DateTimeFormat: class {
        resolvedOptions() { return { calendar: 'gregory' }; }
        format() { return 'July 8, 2024'; }
    }};
    assert.equal(display('2024-07-08T12:00:00', html, unsupported).writes.hijriDate[0], 'Unavailable');
});

test('exact last cutoff picks the earliest displayed time tomorrow and keeps ticking', () => {
    const board = display('2024-12-31T22:30:00');
    assert.equal(board.countdown, '19:41:00 until MAGHRIB jamat');
    board.tick('2024-12-31T22:30:01');
    assert.equal(board.countdown, '19:40:59 until MAGHRIB jamat');
});

test('midnight preserves the overnight target across a year boundary', () => {
    const board = display('2024-12-31T23:59:59');
    assert.equal(board.countdown, '18:11:01 until MAGHRIB jamat');
    board.tick('2025-01-01T00:00:00');
    assert.equal(board.countdown, '18:11:00 until MAGHRIB jamat');
});

test('a partial final second stays visible until the exact cutoff', () => {
    const board = display('2024-07-08T18:29:59.950');
    assert.equal(board.countdown, '00:00:01 until FAJAR jamat');
    board.tick('2024-07-08T18:30:00');
    assert.equal(board.countdown, '01:00:00 until ZUHR jamat');
});

test('the Jamat column controls the countdown, including edits to 12 AM and 12 PM', () => {
    const page = html.replace('06:30 PM', '12:00 AM').replace('07:30 PM', '12:00 PM');
    const board = display('2024-07-08T23:59:59', page);
    assert.equal(board.countdown, '00:00:01 until FAJAR jamat');
    board.tick('2024-07-09T00:00:00');
    assert.equal(board.countdown, '12:00:00 until ZUHR jamat');
});

test('invalid schedule shows a placeholder while the clock keeps ticking', () => {
    const board = display('2024-07-08T12:00:00', html.replaceAll(/\d\d:\d\d PM/g, '13:60 PM'));
    assert.equal(board.countdown, '--:--:--');
    board.tick('2024-07-08T12:00:01');
    assert.equal(board.writes.MyClockDisplay.at(-1), '12:00:01 PM');
});
