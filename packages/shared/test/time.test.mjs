import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isIsoDate, istDateOf, istDayRange, shiftIstDate } from '../dist/index.js';

test('istDateOf gives the date in India, not in UTC', () => {
  // 20:00 UTC on the 14th is 01:30 IST on the 15th.
  assert.equal(istDateOf(new Date('2026-12-14T20:00:00Z')), '2026-12-15');
  // The last minute of an IST day: 18:29 UTC is 23:59 IST.
  assert.equal(istDateOf(new Date('2026-12-14T18:29:59.999Z')), '2026-12-14');
  // The first moment of the next IST day.
  assert.equal(istDateOf(new Date('2026-12-14T18:30:00Z')), '2026-12-15');
  assert.throws(() => istDateOf(new Date('nonsense')), RangeError);
});

test('istDayRange gives UTC bounds of an IST day', () => {
  const { start, end } = istDayRange('2026-12-15');
  assert.equal(start.toISOString(), '2026-12-14T18:30:00.000Z');
  assert.equal(end.toISOString(), '2026-12-15T18:30:00.000Z');
  assert.equal(istDateOf(start), '2026-12-15');
  assert.equal(istDateOf(new Date(end.getTime() - 1)), '2026-12-15');
  assert.equal(istDateOf(end), '2026-12-16');
});

test('shiftIstDate crosses months, years and leap days', () => {
  assert.equal(shiftIstDate('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftIstDate('2028-02-28', 1), '2028-02-29');
  assert.equal(shiftIstDate('2026-03-01', -1), '2026-02-28');
  assert.throws(() => shiftIstDate('2026-12-31', 0.5), RangeError);
});

test('isIsoDate accepts only real calendar dates', () => {
  assert.equal(isIsoDate('2026-12-15'), true);
  assert.equal(isIsoDate('2028-02-29'), true);
  for (const bad of ['2026-02-30', '2026-13-01', '2026-1-5', '15-12-2026', '2026-12-15T00:00']) {
    assert.equal(isIsoDate(bad), false, bad);
  }
  assert.throws(() => istDayRange('2026-02-30'), RangeError);
});
