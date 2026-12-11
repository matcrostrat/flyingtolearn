import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OUTCOMES, outcomeFromMisses, streamTouch, localDay, skillRecord } from '../js/logic/round.js';
import { SKILLS, SKILL_IDS } from '../js/content/skills.js';
import { newCountRound, evaluateCount, evaluateSort, SORT_OBJECTS, ROUNDS_PER_MISSION } from '../js/missions.js';
import { createStore } from '../js/platform/storage.js';
import { saveKey } from '../js/platform/channel.js';
import { fakeStorage } from './helpers/fake-storage.js';
import { seeded } from './helpers/seeded.js';

const fx = (n) => readFileSync(new URL(`./fixtures/saves/${n}`, import.meta.url), 'utf8');
const KEY = saveKey('live');

test('outcomeFromMisses', () => {
  assert.equal(outcomeFromMisses(0), 'f');
  assert.equal(outcomeFromMisses(1), 'r');
  assert.equal(outcomeFromMisses(2), 'g');
  assert.equal(outcomeFromMisses(7), 'g');
  for (const bad of [-1, NaN, undefined]) assert.equal(outcomeFromMisses(bad), 'f');
});

const fold = (seq) => {
  let misses = 0;
  const out = [];
  for (const matched of seq) {
    const t = streamTouch(misses, matched);
    misses = t.misses;
    if (t.outcome) out.push(t.outcome);
  }
  return out;
};
const T = true;
const F = false;

test('streamTouch sequences', () => {
  assert.deepEqual(fold([T]), ['f']);
  assert.deepEqual(fold([F, T]), ['r']);
  assert.deepEqual(fold([F, F, T]), ['g']);
  assert.deepEqual(fold([F, F, F, T]), ['g']); // reminder does not reset the tally
  assert.deepEqual(fold([F, F, F, F, T]), ['g']);
  assert.deepEqual(fold([F, T, T]), ['r', 'f']);
  assert.deepEqual(fold([F, F, T, F, T]), ['g', 'r']);
});

test('streamTouch vs frozen evaluateSort over seeded sequences', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const rng = seeded(seed);
    let state = { caught: 0, wrongStreak: 0 };
    let misses = 0;
    let wrongSinceCatch = 0; // wrong touches since the last catch (never reset by the reminder)
    for (let i = 0; i < 40 && state.caught < ROUNDS_PER_MISSION; i++) {
      const obj = SORT_OBJECTS[Math.floor(rng() * SORT_OBJECTS.length)];
      const res = evaluateSort(state, obj);
      state = res.state;
      const t = streamTouch(misses, obj.round === true);
      misses = t.misses;
      if (res.outcome === 'catch' || res.outcome === 'complete') {
        assert.equal(t.outcome, wrongSinceCatch === 0 ? 'f' : wrongSinceCatch === 1 ? 'r' : 'g');
        wrongSinceCatch = 0;
      } else {
        assert.equal(t.outcome, null);
        wrongSinceCatch++;
      }
    }
  }
});

// Replays runCount's decision rules for one Round, given a list of choices.
function playCountRound(r, choices) {
  let round = newCountRound(r, seeded(r + 1));
  const records = [];
  for (const c of choices) {
    const chosen = c === 'right' ? round.target : c === 'wrong' ? (round.target === 1 ? 2 : 1) : null;
    const res = evaluateCount(round, chosen);
    round = res.round;
    if (res.outcome === 'correct') {
      records.push(outcomeFromMisses(round.misses));
      return records;
    }
    if (res.outcome === 'together') {
      records.push('g');
      return records;
    }
  }
  return records;
}

test('Bird Count: one Record per Round, skips never change the outcome', () => {
  assert.deepEqual(playCountRound(0, ['right']), ['f']);
  assert.deepEqual(playCountRound(0, [null, 'right']), ['f']);
  assert.deepEqual(playCountRound(0, ['wrong', 'right']), ['r']);
  assert.deepEqual(playCountRound(0, ['wrong', null, 'right']), ['r']);
  assert.deepEqual(playCountRound(0, ['wrong', 'wrong']), ['g']);
  assert.deepEqual(playCountRound(0, ['wrong', null, 'wrong']), ['g']);
  assert.deepEqual(playCountRound(0, [null, null]), []);
  const rng = seeded(9);
  for (let i = 0; i < 100; i++) {
    // Ending with 'right' guarantees the Round finishes (correct, or together on a second Miss).
    const choices = [...Array.from({ length: 6 }, () => ['right', 'wrong', null][Math.floor(rng() * 3)]), 'right'];
    const recs = playCountRound(i % 6, choices);
    assert.equal(recs.length, 1);
    assert.deepEqual(playCountRound(i % 6, choices.filter((c) => c !== null)), recs);
  }
});

test('localDay uses the local calendar', () => {
  assert.equal(localDay(new Date(2026, 0, 5, 9, 0)), '2026-01-05');
  assert.equal(localDay(new Date(2026, 11, 31, 23, 59, 59)), '2026-12-31');
  assert.equal(localDay(new Date(2027, 0, 1, 0, 0, 1)), '2027-01-01');
});

test('skillRecord', () => {
  const d = new Date(2026, 11, 8, 10);
  assert.deepEqual(skillRecord(d, 'sort.shape', 'r'), ['2026-12-08', 'sort.shape', 'r']);
  for (const o of ['x', 'correct', undefined]) assert.equal(skillRecord(d, 'sort.shape', o), null);
  for (const id of ['', null, 5]) assert.equal(skillRecord(d, id, 'f'), null);
  for (const bad of [new Date('nope'), '2026-12-08', undefined]) assert.equal(skillRecord(bad, 'sort.shape', 'f'), null);
  assert.deepEqual(OUTCOMES, ['f', 'r', 'g']);
});

test('skills content integrity', () => {
  assert.equal(new Set(SKILL_IDS).size, SKILL_IDS.length);
  const prefix = { count: 'counting', sort: 'sorting', sound: 'sounds' };
  for (const s of SKILLS) {
    assert.match(s.id, /^(count|sort|sound)\.[a-z0-9]+$/);
    assert.equal(s.track, prefix[s.id.split('.')[0]]);
    assert.ok(typeof s.label === 'string' && s.label);
  }
  assert.deepEqual(SKILL_IDS, [
    'count.groups10', 'count.add5', 'sort.shape', 'sort.color', 'sort.odd',
    'sound.m', 'sound.s', 'sound.a', 'sound.e',
  ]);
});

const add = (date, id, o) => (d) => {
  d.skills.push(skillRecord(date, id, o));
};
const day = new Date(2026, 11, 8, 10);

test('store: Records append in order', () => {
  const storage = fakeStorage({ [KEY]: fx('v1-empty.json') });
  const store = createStore({ storage, channel: 'live' });
  store.load();
  store.update(add(day, 'count.groups10', 'f'));
  store.update(add(day, 'sort.shape', 'g'));
  const saved = JSON.parse(storage.map.get(KEY));
  assert.deepEqual(saved.skills, [['2026-12-08', 'count.groups10', 'f'], ['2026-12-08', 'sort.shape', 'g']]);
  const { skills: _s, ...rest } = saved;
  const { skills: _b, ...restBefore } = JSON.parse(fx('v1-empty.json'));
  assert.deepEqual(rest, restBefore);
});

test('store: foreign-shaped entries and other fields are preserved', () => {
  const storage = fakeStorage({ [KEY]: fx('v1-typical.json') });
  const before = JSON.parse(fx('v1-typical.json'));
  const store = createStore({ storage, channel: 'live' });
  store.load();
  store.update(add(day, 'sort.shape', 'r'));
  const saved = JSON.parse(storage.map.get(KEY));
  const n = before.skills.length;
  assert.deepEqual(saved.skills.slice(0, n), before.skills);
  assert.deepEqual(saved.skills.slice(n), [['2026-12-08', 'sort.shape', 'r']]);
  assert.equal(saved.copilotName, before.copilotName);
  assert.deepEqual(saved.lock, before.lock);
  assert.deepEqual(saved.settings, before.settings);
});

for (const name of ['corrupt.txt', 'v99-future.json']) {
  test(`store: read-only (${name}) keeps Record in memory, writes nothing`, () => {
    const raw = fx(name);
    const storage = fakeStorage({ [KEY]: raw });
    const store = createStore({ storage, channel: 'live', onError: () => {} });
    store.load();
    assert.ok(store.isReadOnly());
    store.update(add(day, 'count.groups10', 'f'));
    assert.deepEqual(store.get().skills.slice(-1)[0], ['2026-12-08', 'count.groups10', 'f']);
    assert.equal(storage.writes().length, 0);
    assert.equal(storage.map.get(KEY), raw);
  });
}

test('perf: one update on a year of Records is fast', () => {
  const save = JSON.parse(fx('v1-empty.json'));
  for (let i = 0; i < 365 * 60; i++) save.skills.push(['2026-01-01', 'sort.shape', 'f']);
  const storage = fakeStorage({ [KEY]: JSON.stringify(save) });
  const store = createStore({ storage, channel: 'live' });
  store.load();
  const t0 = performance.now();
  store.update(add(day, 'sort.shape', 'f'));
  const ms = performance.now() - t0;
  console.log(`perf: update with ${save.skills.length} records took ${ms.toFixed(1)} ms`);
  assert.ok(ms < 150, `took ${ms} ms`);
  assert.equal(store.get().skills.length, save.skills.length + 1);
});
