import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_INT_PAISE,
  isPaise,
  paiseToRupees,
  rupeesToPaise,
  toPaiseNumber,
} from '../dist/index.js';

test('rupeesToPaise reads typed amounts exactly', () => {
  assert.equal(rupeesToPaise(19.99), 1999); // 19.99 * 100 would be 1998.9999999999998
  assert.equal(rupeesToPaise(0.1), 10);
  assert.equal(rupeesToPaise(1250.5), 125050);
  assert.equal(rupeesToPaise(1250), 125000);
  assert.equal(rupeesToPaise('1250.50'), 125050);
  assert.equal(rupeesToPaise(' 7.05 '), 705);
  assert.equal(rupeesToPaise('-40.25'), -4025);
  assert.equal(rupeesToPaise(-0), 0);
  assert.ok(Object.is(rupeesToPaise('-0.00'), 0), 'never returns -0');
});

test('rupeesToPaise holds large amounts exactly', () => {
  assert.equal(rupeesToPaise(21474836.47), MAX_INT_PAISE);
  assert.equal(rupeesToPaise('1000000000.01'), 100000000001); // ₹100 crore and a paisa
});

test('rupeesToPaise refuses what it cannot convert exactly', () => {
  for (const bad of [10.555, '10.555', '1,250.00', '', 'abc', '.5', NaN, Infinity, 1e-7]) {
    assert.throws(() => rupeesToPaise(bad), RangeError, String(bad));
  }
  assert.throws(() => rupeesToPaise(1e17), RangeError, 'too large to hold exactly');
});

test('toPaiseNumber accepts whole paise as number or bigint', () => {
  assert.equal(toPaiseNumber(125050), 125050);
  assert.equal(toPaiseNumber(125050n), 125050);
  assert.equal(toPaiseNumber(-4025n), -4025);
  assert.throws(() => toPaiseNumber(12.5), RangeError);
  assert.throws(() => toPaiseNumber(BigInt(Number.MAX_SAFE_INTEGER) + 1n), RangeError);
});

test('paiseToRupees is for display and round-trips through rupeesToPaise', () => {
  assert.equal(paiseToRupees(125050), 1250.5);
  assert.equal(paiseToRupees(1999n), 19.99);
  for (const paise of [0, 1, 5, 99, 1999, 125050, MAX_INT_PAISE, -4025]) {
    assert.equal(rupeesToPaise(paiseToRupees(paise)), paise);
  }
});

test('isPaise', () => {
  assert.equal(isPaise(100), true);
  assert.equal(isPaise(1.5), false);
  assert.equal(isPaise('100'), false);
  assert.equal(isPaise(100n), false);
});
