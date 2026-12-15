import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_TICK_SEC, newSession, tick, visibleDt } from '../js/logic/session.js';
import { TIMER_OPTIONS } from '../js/logic/save.js';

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
