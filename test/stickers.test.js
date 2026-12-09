import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { award, bookSlots } from '../js/logic/stickers.js';
import { STICKERS, STICKER_IDS } from '../js/content/stickers.js';
import { createStore } from '../js/platform/storage.js';
import { saveKey } from '../js/platform/channel.js';
import { fakeStorage } from './helpers/fake-storage.js';
import { seeded } from './helpers/seeded.js';

const fx = (n) => readFileSync(new URL(`./fixtures/saves/${n}`, import.meta.url), 'utf8');
const KEY = saveKey('live');

test('award: always unowned while any unowned remain', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const rng = seeded(seed);
    const owned = {};
    for (const id of STICKER_IDS) if (rng() < 0.6) owned[id] = 1 + Math.floor(rng() * 3);
    if (Object.keys(owned).length === STICKER_IDS.length) continue;
    const id = award(owned, STICKER_IDS, rng);
    assert.ok(STICKER_IDS.includes(id));
    assert.ok(!(owned[id] > 0), `${id} was already owned`);
  }
});

test('award: filling the set yields every id exactly once', () => {
  const rng = seeded(7);
  const owned = {};
  const got = [];
  for (let i = 0; i < STICKER_IDS.length; i++) {
    const id = award(owned, STICKER_IDS, rng);
    got.push(id);
    owned[id] = (owned[id] ?? 0) + 1;
  }
  assert.deepEqual([...got].sort(), [...STICKER_IDS].sort());
});

test('award: duplicates once everything is owned, only from the set', () => {
  const owned = Object.fromEntries(STICKER_IDS.map((id) => [id, 1]));
  const rng = seeded(3);
  const seen = new Set();
  for (let i = 0; i < 500; i++) {
    const id = award(owned, STICKER_IDS, rng);
    assert.ok(STICKER_IDS.includes(id));
    seen.add(id);
  }
  assert.ok(seen.size > 1);
});

test('award: never returns ids outside the set; 0 counts are unowned', () => {
  const set = ['trex', 'rocket'];
  const owned = JSON.parse('{ "ghost": 0, "trex": 1, "__proto__": 5, "other": 2 }');
  for (let seed = 1; seed <= 50; seed++) {
    assert.equal(award(owned, set, seeded(seed)), 'rocket');
  }
  assert.equal(award({ trex: 0, rocket: 0 }, ['trex'], seeded(1)), 'trex');
  const all = { trex: 1, rocket: 1, ghost: 9 };
  for (let seed = 1; seed <= 50; seed++) assert.ok(set.includes(award(all, set, seeded(seed))));
});

test('award: pure, and null for an empty or invalid set', () => {
  const owned = { trex: 1 };
  const copy = JSON.parse(JSON.stringify(owned));
  award(owned, STICKER_IDS, seeded(1));
  assert.deepEqual(owned, copy);
  assert.equal(award(owned, [], seeded(1)), null);
  assert.equal(award(owned, null, seeded(1)), null);
});

test('bookSlots: content order, counts, unowned 0, foreign ids excluded', () => {
  const owned = { trex: 2, rocket: 1, ghost: 4, plane: 0 };
  const slots = bookSlots(owned, STICKERS);
  assert.deepEqual(slots.map((s) => s.id), STICKER_IDS);
  assert.equal(slots.find((s) => s.id === 'trex').count, 2);
  assert.equal(slots.find((s) => s.id === 'rocket').count, 1);
  assert.equal(slots.find((s) => s.id === 'plane').count, 0);
  assert.equal(slots.find((s) => s.id === 'lion').count, 0);
  assert.ok(!slots.some((s) => s.id === 'ghost'));
  assert.ok(slots.every((s) => typeof s.art === 'string' && s.art));
});

test('content: integrity and frozen ids', () => {
  assert.equal(new Set(STICKER_IDS).size, STICKER_IDS.length);
  assert.ok(STICKER_IDS.every((id) => /^[a-z]+$/.test(id)));
  assert.ok(STICKERS.length >= 25 && STICKERS.length <= 35);
  assert.ok(STICKERS.every((s) => typeof s.art === 'string' && s.art.length > 0));
  for (const id of ['trex', 'rocket', 'rainbow']) assert.ok(STICKER_IDS.includes(id));
  assert.deepEqual(STICKER_IDS.slice(0, 30), [
    'plane', 'trex', 'rocket', 'volcano', 'rainbow', 'elephant', 'longneck', 'planet', 'dolphin', 'lion',
    'tornado', 'turtle', 'octopus', 'unicorn', 'penguin', 'owl', 'giraffe', 'panda', 'fox', 'whale',
    'butterfly', 'ladybug', 'sunflower', 'crab', 'moon', 'helicopter', 'balloon', 'sailboat', 'train', 'parrot',
  ]);
});

const inc = (id) => (d) => {
  d.stickers[id] = (d.stickers[id] ?? 0) + 1;
};

test('store: award increments persist', () => {
  const storage = fakeStorage();
  const store = createStore({ storage, channel: 'live' });
  store.load();
  store.update(inc('trex'));
  store.update(inc('trex'));
  assert.equal(store.get().stickers.trex, 2);
  assert.equal(JSON.parse(storage.map.get(KEY)).stickers.trex, 2);
});

test('store: read-only still counts in memory but writes nothing', () => {
  const raw = fx('corrupt.txt');
  const storage = fakeStorage({ [KEY]: raw });
  const store = createStore({ storage, channel: 'live', onError: () => {} });
  store.load();
  assert.ok(store.isReadOnly());
  store.update(inc('trex'));
  assert.equal(store.get().stickers.trex, 1);
  assert.equal(storage.writes().length, 0);
  assert.equal(storage.map.get(KEY), raw);
});

test('store: a second load() picks up another tab and the next update keeps both', () => {
  const storage = fakeStorage();
  const a = createStore({ storage, channel: 'live' });
  const b = createStore({ storage, channel: 'live' });
  a.load();
  b.load();
  a.update(inc('trex'));
  b.reload(); // what the storage-event listener does
  b.update(inc('rocket'));
  const saved = JSON.parse(storage.map.get(KEY)).stickers;
  assert.equal(saved.trex, 1);
  assert.equal(saved.rocket, 1);
});

test('store: reload() of a newer or corrupt save keeps in-memory stickers and stops writing', () => {
  for (const bad of ['{"v":999,"stickers":{}}', 'not json']) {
    const storage = fakeStorage();
    const store = createStore({ storage, channel: 'live', onError: () => {} });
    store.load();
    store.update(inc('trex'));
    storage.map.set(KEY, bad); // another tab wrote something this build can't use
    store.reload();
    assert.ok(store.isReadOnly());
    assert.equal(store.get().stickers.trex, 1);
    store.update(inc('rocket'));
    assert.equal(store.get().stickers.rocket, 1);
    assert.equal(storage.map.get(KEY), bad);
  }
});
