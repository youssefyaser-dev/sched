import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCron, nextRun, upcoming, CronError } from '../src/cron.js';
import { describe } from '../src/describe.js';
import { Scheduler } from '../src/scheduler.js';

const at = (s) => new Date(s);
const iso = (d) => d && `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

test('every five minutes', () => {
  assert.deepEqual(upcoming('*/5 * * * *', at('2026-03-10T10:02:00'), 3).map(iso), ['2026-03-10 10:05', '2026-03-10 10:10', '2026-03-10 10:15']);
});

test('next run is strictly after the start time', () => {
  assert.equal(iso(nextRun('30 9 * * *', at('2026-03-10T09:30:00'))), '2026-03-11 09:30');
  assert.equal(iso(nextRun('30 9 * * *', at('2026-03-10T09:29:59'))), '2026-03-10 09:30');
});

test('weekdays at 08:15 skip the weekend', () => {
  assert.deepEqual(upcoming('15 8 * * 1-5', at('2026-03-13T12:00:00'), 3).map(iso), ['2026-03-16 08:15', '2026-03-17 08:15', '2026-03-18 08:15']);
});

test('month, names and lists', () => {
  assert.equal(iso(nextRun('0 12 1 jan,jul *', at('2026-03-10T00:00:00'))), '2026-07-01 12:00');
  assert.equal(iso(nextRun('0 0 * * sun', at('2026-03-10T00:00:00'))), '2026-03-15 00:00');
  assert.equal(iso(nextRun('0 0 * * 7', at('2026-03-10T00:00:00'))), '2026-03-15 00:00');
});

test('day of month and day of week combine with OR', () => {
  assert.deepEqual(upcoming('0 9 13 * 5', at('2026-03-01T00:00:00'), 3).map(iso), ['2026-03-06 09:00', '2026-03-13 09:00', '2026-03-20 09:00']);
});

test('leap day schedules wait for the right year', () => {
  assert.equal(iso(nextRun('0 0 29 2 *', at('2026-03-01T00:00:00'))), '2028-02-29 00:00');
});

test('invalid expressions explain what is wrong', () => {
  assert.throws(() => parseCron('* * * *'), /5 fields/);
  assert.throws(() => parseCron('61 * * * *'), CronError);
  assert.throws(() => parseCron('*/0 * * * *'), /step/);
  assert.throws(() => parseCron('a * * * *'), /Bad value/);
  assert.throws(() => parseCron('5-2 * * * *'), CronError);
});

test('aliases', () => { assert.equal(iso(nextRun('@daily', at('2026-03-10T10:00:00'))), '2026-03-11 00:00'); });

test('plain language description', () => {
  assert.equal(describe('*/15 * * * *'), 'Every 15 minutes');
  assert.equal(describe('0 * * * *'), 'Every hour, on the hour');
  assert.equal(describe('30 9 * * 1-5'), 'At 09:30, on Monday, Tuesday, Wednesday, Thursday and Friday');
  assert.equal(describe('0 6 1 */3 *'), 'At 06:00, on day 1 of the month, in January, April, July and October');
});

test('scheduler runs due jobs, records failures and supports pause', async () => {
  let t = at('2026-03-10T10:00:30'); const s = new Scheduler({ now: () => t }); const log = [];
  s.add('a', '* * * * *', () => log.push('a')); s.add('b', '*/2 * * * *', () => { throw new Error('boom'); });
  assert.deepEqual(await s.tick(), []);
  t = at('2026-03-10T10:02:00'); assert.deepEqual(await s.tick(), ['a', 'b']);
  assert.equal(s.history.find((h) => h.name === 'b').ok, false);
  s.pause('a'); t = at('2026-03-10T10:03:00'); assert.deepEqual(await s.tick(), []);
  assert.throws(() => s.add('a', '* * * * *', () => {}), /already exists/);
  assert.equal(s.list().find((j) => j.name === 'a').runs, 1);
});
