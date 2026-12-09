import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CURRENT_VERSION,
  defaultSave,
  parseSave,
  normalize,
  normalizeLosesData,
  migrate,
} from '../js/logic/save.js';

const fx = (n) => readFileSync(new URL(`./fixtures/saves/${n}`, import.meta.url), 'utf8');

test('defaultSave shape and freshness', () => {
  assert.deepEqual(defaultSave(), JSON.parse(fx('v1-empty.json')));
  assert.notEqual(defaultSave(), defaultSave());
  assert.notEqual(defaultSave().stickers, defaultSave().stickers);
});

test('parseSave outcomes', () => {
  assert.deepEqual(parseSave(null), { ok: false, reason: 'missing' });
  assert.deepEqual(parseSave(undefined), { ok: false, reason: 'missing' });
  for (const bad of ['', fx('corrupt.txt'), '[]', 'null', '5', '"x"', '{}', '{"v":0}', '{"v":1.5}', '{"v":"1"}', '{"v":-1}']) {
    assert.deepEqual(parseSave(bad), { ok: false, reason: 'corrupt' }, bad);
  }
  assert.deepEqual(parseSave(fx('v99-future.json')), { ok: false, reason: 'newer' });
  assert.equal(parseSave(fx('v1-typical.json')).ok, true);
});

test('normalize fills defaults and is idempotent', () => {
  const n = normalize({ v: 1 });
  assert.deepEqual(n, defaultSave());
  const t = JSON.parse(fx('v1-typical.json'));
  assert.deepEqual(normalize(t), t);
  assert.deepEqual(normalize(normalize({ v: 1, junk: 1 })), normalize({ v: 1, junk: 1 }));
});

test('normalize repairs wrong types and never leaves undefined', () => {
  const n = normalize({
    v: 1,
    stickers: { a: 2, b: -1, c: 1.5, d: 'x', e: 0 },
    skills: 'no',
    settings: { timerMin: 7 },
    copilotName: 5,
    lock: { landed: 'yes', at: 3 },
    profile: 9,
  });
  assert.deepEqual(n.stickers, { a: 2, e: 0 });
  assert.deepEqual(n.skills, []);
  assert.equal(n.settings.timerMin, 0);
  assert.equal(n.copilotName, null);
  assert.deepEqual(n.lock, { landed: false, at: null });
  assert.equal(n.profile, 'pilot1');
  assert.deepEqual(normalize({ v: 1, stickers: [1, 2] }).stickers, {});
  for (const v of Object.values(n)) assert.notEqual(v, undefined);
});

test('normalize keeps unknown fields and does not mutate input', () => {
  const input = { v: 1, extra: { deep: [1] }, settings: { timerMin: 10, futureKnob: true }, lock: { landed: true, at: null, x: 1 } };
  const copy = JSON.parse(JSON.stringify(input));
  const n = normalize(input);
  assert.deepEqual(input, copy);
  assert.deepEqual(n.extra, { deep: [1] });
  assert.equal(n.settings.futureKnob, true);
  assert.equal(n.settings.timerMin, 10);
  assert.equal(n.lock.x, 1);
  n.extra.deep.push(2);
  assert.deepEqual(input.extra.deep, [1]);
});

test('migrate applies injected migrations in order, purely', () => {
  const m = {
    0: (d) => ({ ...d, v: 1, newField: 'x' }),
    1: (d) => ({ ...d, v: 2, again: true }),
  };
  const input = { v: 0 };
  assert.deepEqual(migrate(input, 0, m, 1), { v: 1, newField: 'x' });
  assert.deepEqual(migrate(input, 0, m, 2), { v: 2, newField: 'x', again: true });
  assert.deepEqual(input, { v: 0 });
  assert.deepEqual(migrate({ v: 1 }, 1, {}, 1), { v: 1 });
  assert.throws(() => migrate({ v: 0 }, 0, {}, 1));
  assert.equal(CURRENT_VERSION, 1);
});

test('normalize stamps an injected version', () => {
  assert.equal(normalize({ v: 1 }).v, CURRENT_VERSION);
  assert.equal(normalize({ v: 1 }, 2).v, 2);
});

test('normalize keeps a "__proto__" sticker id as plain data', () => {
  const n = normalize(JSON.parse('{"v":1,"stickers":{"__proto__":3,"trex":1}}'));
  assert.equal(Object.getOwnPropertyDescriptor(n.stickers, '__proto__').value, 3);
  assert.equal(JSON.parse(JSON.stringify(n)).stickers.trex, 1);
  assert.equal(Object.getPrototypeOf(n.stickers), Object.prototype);
});

test('migrate rejects a step returning a non-object or the wrong v, and never mutates input', () => {
  assert.throws(() => migrate({ v: 1 }, 1, { 1: () => undefined }, 2), /invalid save/);
  assert.throws(() => migrate({ v: 1 }, 1, { 1: (d) => ({ ...d }) }, 2), /invalid save/);
  const input = { v: 1, list: [1] };
  assert.throws(() => migrate(input, 1, { 1: (d) => { d.list.push(2); throw new Error('x'); } }, 2));
  assert.deepEqual(input, { v: 1, list: [1] });
});

test('normalizeLosesData: true only when a present value would be dropped or replaced', () => {
  const t = JSON.parse(fx('v1-typical.json'));
  assert.equal(normalizeLosesData(t), false);
  assert.equal(normalizeLosesData({ v: 1 }), false); // only missing fields: additive, not lossy
  assert.equal(normalizeLosesData({ v: 1, junk: { a: 1 }, settings: { future: 1 } }), false);
  for (const bad of [
    { v: 1, stickers: { a: '2' } },
    { v: 1, stickers: [] },
    { v: 1, skills: {} },
    { v: 1, settings: { timerMin: 25 } },
    { v: 1, settings: 'x' },
    { v: 1, lock: { landed: 'yes' } },
    { v: 1, copilotName: 5 },
    { v: 1, profile: 9 },
  ]) {
    assert.equal(normalizeLosesData(bad), true, JSON.stringify(bad));
  }
});
