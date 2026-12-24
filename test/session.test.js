import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_TICK_SEC, newSession, tick, visibleDt,
  shouldLand, onMissionComplete, markLanded, isLocked, landedLock, clearedLock,
} from '../js/logic/session.js';
import { TIMER_OPTIONS, defaultSave, normalize } from '../js/logic/save.js';

const run = (s, n, dt) => {
  for (let i = 0; i < n; i++) s = tick(s, dt);
  return s;
};

test('newSession keeps every valid timer option', () => {
  for (const m of TIMER_OPTIONS) assert.equal(newSession(m).limitMin, m);
});

test('newSession falls back to Off for invalid values', () => {
  for (const bad of [undefined, null, 5, '10', NaN, -10, 60]) assert.equal(newSession(bad).limitMin, 0, String(bad));
});

test('a fresh Session starts at zero, not time up, and is a new object each time', () => {
  const a = newSession(10);
  assert.deepEqual(a, { limitMin: 10, elapsedSec: 0, timeUp: false });
  assert.notEqual(a, newSession(10));
});

test('tick accumulates visible time and never mutates the input', () => {
  const s = Object.freeze(newSession(10));
  assert.equal(tick(tick(s, 1), 2).elapsedSec, 3);
  assert.equal(s.elapsedSec, 0);
});

test('tick ignores zero, negative and non-finite deltas', () => {
  const s = tick(newSession(10), 5);
  for (const bad of [0, -1, NaN, Infinity, undefined, null, '1']) assert.equal(tick(s, bad), s, String(bad));
});

test('visibleDt: hidden counts nothing, long gaps are capped, normal frames pass through', () => {
  assert.equal(visibleDt(0.016, true), 0);
  assert.equal(visibleDt(300, true), 0);
  assert.equal(visibleDt(300, false), MAX_TICK_SEC);
  assert.equal(visibleDt(0.016, false), 0.016);
  for (const bad of [-1, NaN, Infinity, undefined]) assert.equal(visibleDt(bad, false), 0, String(bad));
});

test('time while hidden adds nothing to the Session', () => {
  let s = newSession(10);
  for (let i = 0; i < 60; i++) s = tick(s, visibleDt(1 / 60, false)); // 1 s visible
  for (let i = 0; i < 18000; i++) s = tick(s, visibleDt(1 / 60, true)); // 5 min hidden
  for (let i = 0; i < 60; i++) s = tick(s, visibleDt(1 / 60, false)); // 1 s visible
  assert.ok(Math.abs(s.elapsedSec - 2) < 1e-9);
});

test('expiry at the limit (>=), and it latches', () => {
  const s = newSession(10);
  assert.equal(tick(s, 599).timeUp, false);
  const up = tick(tick(s, 599), 1);
  assert.equal(up.elapsedSec, 600);
  assert.equal(up.timeUp, true);
  assert.equal(run(up, 100, 1).timeUp, true);
});

test('expiry through many small frames (float drift tolerated)', () => {
  const s = newSession(10);
  assert.equal(run(s, 35900, 1 / 60).timeUp, false);
  assert.equal(run(s, 36060, 1 / 60).timeUp, true);
});

test('Off never expires', () => {
  const s = run(newSession(0), 36000, 1);
  assert.equal(s.timeUp, false);
  assert.equal(s.elapsedSec, 36000);
});

test('a setting change applies from the next Session only', () => {
  // The running Session snapshots its limit; the logic never reads settings again.
  let settings = { timerMin: 10 };
  const running = newSession(settings.timerMin);
  settings = { timerMin: 30 };
  assert.equal(running.limitMin, 10);
  assert.equal(tick(running, 600).timeUp, true);
  const next = newSession(settings.timerMin);
  assert.equal(tick(next, 600).timeUp, false);
  assert.equal(tick(next, 1799).timeUp, false);
  assert.equal(tick(next, 1800).timeUp, true);
});

const ISO = '2026-12-11T18:00:00.000Z';

test('onMissionComplete is picker before expiry and land after', () => {
  const s = newSession(10);
  assert.equal(onMissionComplete(run(s, 599, 1)), 'picker');
  assert.equal(onMissionComplete(run(s, 600, 1)), 'land');
  assert.equal(onMissionComplete(run(newSession(0), 36000, 1)), 'picker');
  assert.equal(onMissionComplete(null), 'picker');
  assert.equal(onMissionComplete(undefined), 'picker');
});

test('landing happens at most once per Session', () => {
  const expired = Object.freeze(run(newSession(10), 600, 1));
  const landed = markLanded(expired);
  assert.equal(landed.landed, true);
  assert.equal(shouldLand(landed), false);
  assert.equal(onMissionComplete(landed), 'picker');
  assert.equal(expired.landed, undefined);
  assert.equal(tick(landed, 5).timeUp, true);
  assert.equal(markLanded(tick(landed, 5)).timeUp, true);
});

test('shouldLand is false before expiry and true after, with no Mission needed', () => {
  assert.equal(shouldLand(newSession(10)), false);
  assert.equal(shouldLand(run(newSession(10), 600, 1)), true);
  assert.equal(shouldLand(null), false);
  assert.equal(shouldLand(undefined), false);
});

test('landedLock and clearedLock set and clear without mutating or dropping fields', () => {
  const base = Object.freeze({ landed: false, at: null });
  const on = landedLock(base, ISO);
  assert.deepEqual(on, { landed: true, at: ISO });
  assert.deepEqual(clearedLock(Object.freeze(on)), { landed: false, at: null });
  const extra = Object.freeze({ landed: false, at: null, note: 'x' });
  assert.equal(landedLock(extra, ISO).note, 'x');
  assert.equal(clearedLock(Object.freeze({ landed: true, at: ISO, note: 'x' })).note, 'x');
  assert.deepEqual(landedLock(undefined, ISO), { landed: true, at: ISO });
  assert.deepEqual(clearedLock(null), { landed: false, at: null });
  assert.equal(landedLock(base, 12345).at, null);
});

test('isLocked is true only for landed === true', () => {
  assert.equal(isLocked({ landed: true, at: ISO }), true);
  for (const bad of [null, undefined, {}, { landed: 'yes' }, { landed: 1 }, { landed: false }]) {
    assert.equal(isLocked(bad), false, JSON.stringify(bad));
  }
});

test('lock helpers round-trip through the save normalizer', () => {
  const on = normalize({ ...defaultSave(), lock: landedLock(defaultSave().lock, ISO) });
  assert.equal(on.lock.landed, true);
  assert.equal(on.lock.at, ISO);
  const off = normalize({ ...on, lock: clearedLock(on.lock) });
  assert.equal(off.lock.landed, false);
  assert.equal(off.lock.at, null);
});
