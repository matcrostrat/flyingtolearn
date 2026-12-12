import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createStore, requestPersist, _resetPersistForTests } from '../js/platform/storage.js';
import { channelFromPath, saveKey, backupKey, repairKey } from '../js/platform/channel.js';
import { fakeStorage } from './helpers/fake-storage.js';

const fx = (n) => readFileSync(new URL(`./fixtures/saves/${n}`, import.meta.url), 'utf8');
const KEY = saveKey('live');

function quiet() {
  const orig = console.error;
  const calls = [];
  console.error = (...a) => calls.push(a);
  return { calls, restore: () => (console.error = orig) };
}
function mk(initial, channel = 'live', extra = {}) {
  const storage = fakeStorage(initial);
  const store = createStore({ storage, channel, ...extra });
  store.load();
  return { storage, store };
}

test('channelFromPath', () => {
  assert.equal(channelFromPath('/flyingtolearn/'), 'live');
  assert.equal(channelFromPath('/flyingtolearn/next/'), 'next');
  assert.equal(channelFromPath('/flyingtolearn/next/index.html'), 'next');
  assert.equal(channelFromPath('/'), 'live');
  assert.equal(channelFromPath('/flyingtolearn/nextgen/'), 'live');
  assert.equal(saveKey('next'), 'ftl:next:save');
  assert.equal(backupKey('live', 0), 'ftl:live:backup:v0');
  assert.equal(repairKey('next'), 'ftl:next:backup:repair');
});

test('first run: defaults, nothing written until update', () => {
  const { storage, store } = mk({});
  assert.equal(store.isReadOnly(), false);
  assert.equal(store.get().v, 1);
  assert.equal(storage.writes().length, 0);
  store.update((d) => { d.stickers.trex = 1; });
  assert.equal(storage.writes().length, 1);
  assert.deepEqual(JSON.parse(storage.map.get(KEY)).stickers, { trex: 1 });
});

test('get() is deep-frozen and cannot corrupt state', () => {
  const { store } = mk({ [KEY]: fx('v1-typical.json') });
  const s = store.get();
  assert.ok(Object.isFrozen(s) && Object.isFrozen(s.stickers) && Object.isFrozen(s.lock));
  assert.throws(() => { s.stickers.x = 1; });
  assert.equal(store.get().stickers.x, undefined);
});

test('unknown fields round-trip through update', () => {
  const raw = JSON.stringify({ ...JSON.parse(fx('v1-typical.json')), futureThing: { a: [1] } });
  const { storage, store } = mk({ [KEY]: raw });
  store.update((d) => { d.stickers.trex = 3; });
  const written = JSON.parse(storage.map.get(KEY));
  assert.deepEqual(written.futureThing, { a: [1] });
  assert.equal(written.stickers.trex, 3);
});

for (const name of ['corrupt.txt', 'v99-future.json']) {
  test(`${name}: read-only, never written, play continues`, () => {
    const raw = fx(name);
    const { storage, store } = mk({ [KEY]: raw });
    assert.equal(store.isReadOnly(), true);
    store.update((d) => { d.stickers.trex = 1; });
    assert.equal(store.get().stickers.trex, 1);
    assert.equal(storage.writes().length, 0);
    assert.equal(storage.map.get(KEY), raw);
  });
}

test('older version: backup written before migrated save', () => {
  const raw = '{"v":1,"stickers":{"a":1}}';
  const migrations = { 1: (d) => ({ ...d, v: 2, added: true }) };
  const { storage, store } = mk({ [KEY]: raw }, 'live', { migrations, currentVersion: 2 });
  const w = storage.writes();
  assert.equal(w[0][1], backupKey('live', 1));
  assert.equal(w[0][2], raw);
  assert.equal(w[1][1], KEY);
  assert.equal(JSON.parse(w[1][2]).added, true);
  assert.equal(JSON.parse(w[1][2]).v, 2);
  assert.equal(store.isReadOnly(), false);
  assert.equal(store.get().stickers.a, 1);
  assert.equal(store.get().v, 2);
  store.update((d) => { d.stickers.b = 1; });
  assert.equal(JSON.parse(storage.map.get(KEY)).v, 2);
});

test('migrated save is not migrated again on the next boot', () => {
  let runs = 0;
  const migrations = { 1: (d) => { runs++; return { ...d, v: 2 }; } };
  const { storage } = mk({ [KEY]: '{"v":1}' }, 'live', { migrations, currentVersion: 2 });
  const again = createStore({ storage, channel: 'live', migrations, currentVersion: 2 });
  again.load();
  assert.equal(runs, 1);
  assert.equal(again.isReadOnly(), false);
});

test('migration step that throws: read-only, save and backup intact', () => {
  const q = quiet();
  try {
    const raw = '{"v":1,"stickers":{"a":1}}';
    const migrations = { 1: () => { throw new Error('bad step'); } };
    const { storage, store } = mk({ [KEY]: raw }, 'live', { migrations, currentVersion: 2 });
    assert.equal(store.isReadOnly(), true);
    assert.equal(store.status().reason, 'migration-failed');
    assert.equal(storage.map.get(KEY), raw);
    assert.equal(storage.map.get(backupKey('live', 1)), raw);
    assert.equal(store.get().stickers.a, 1);
  } finally { q.restore(); }
});

test('migration step returning nothing never overwrites the save', () => {
  const q = quiet();
  try {
    const raw = '{"v":1,"stickers":{"a":1}}';
    const { storage, store } = mk({ [KEY]: raw }, 'live', { migrations: { 1: () => undefined }, currentVersion: 2 });
    assert.equal(store.isReadOnly(), true);
    assert.equal(storage.map.get(KEY), raw);
  } finally { q.restore(); }
});

test('backup written but main write fails: backup kept, save untouched, read-only', () => {
  const q = quiet();
  try {
    const raw = '{"v":1,"stickers":{"a":1}}';
    const storage = fakeStorage({ [KEY]: raw });
    const realSet = storage.setItem;
    storage.setItem = (k, v) => {
      if (k === KEY) { storage.log.push(['set', k, v]); throw new Error('QuotaExceededError'); }
      return realSet(k, v);
    };
    const store = createStore({ storage, channel: 'live', currentVersion: 2, migrations: { 1: (d) => ({ ...d, v: 2 }) } });
    store.load();
    assert.equal(storage.map.get(backupKey('live', 1)), raw);
    assert.equal(storage.map.get(KEY), raw);
    assert.equal(store.isReadOnly(), true);
    assert.equal(store.get().stickers.a, 1);
  } finally { q.restore(); }
});

test('existing backup is not overwritten', () => {
  const migrations = { 1: (d) => ({ ...d, v: 2 }) };
  const { storage } = mk({ [KEY]: '{"v":1}', [backupKey('live', 1)]: 'first' }, 'live', { migrations, currentVersion: 2 });
  assert.equal(storage.map.get(backupKey('live', 1)), 'first');
});

test('backup write failure: no overwrite, read-only', () => {
  const q = quiet();
  try {
    const raw = '{"v":1,"stickers":{"a":1}}';
    const storage = fakeStorage({ [KEY]: raw });
    storage.failSet = true;
    const store = createStore({ storage, channel: 'live', currentVersion: 2, migrations: { 1: (d) => ({ ...d, v: 2 }) } });
    store.load();
    assert.equal(store.isReadOnly(), true);
    assert.equal(storage.map.get(KEY), raw);
    store.update((d) => { d.stickers.b = 1; });
    assert.equal(storage.map.get(KEY), raw);
  } finally { q.restore(); }
});

test('setItem throwing: update does not throw, logs, keeps in-memory', () => {
  const q = quiet();
  try {
    const { storage, store } = mk({});
    storage.failSet = true;
    assert.doesNotThrow(() => store.update((d) => { d.stickers.trex = 1; }));
    assert.equal(store.get().stickers.trex, 1);
    assert.equal(q.calls[0][0], '[ftl]');
  } finally { q.restore(); }
});

test('fn throwing leaves state unchanged and writes nothing', () => {
  const q = quiet();
  try {
    const { storage, store } = mk({});
    store.update((d) => { d.stickers.a = 1; throw new Error('boom'); });
    assert.deepEqual(store.get().stickers, {});
    assert.equal(storage.writes().length, 0);
  } finally { q.restore(); }
});

test('getItem throwing: read-only, no throw, no writes', () => {
  const q = quiet();
  try {
    const storage = fakeStorage({});
    storage.failGet = true;
    const store = createStore({ storage, channel: 'live' });
    assert.doesNotThrow(() => store.load());
    assert.equal(store.isReadOnly(), true);
    store.update((d) => { d.stickers.a = 1; });
    assert.equal(storage.writes().length, 0);
    assert.equal(store.get().stickers.a, 1);
  } finally { q.restore(); }
});

test('preview copies live raw string without touching live key', () => {
  const raw = fx('v1-typical.json');
  const { storage, store } = mk({ [KEY]: raw }, 'next');
  assert.equal(storage.map.get(saveKey('next')), raw);
  assert.equal(store.get().copilotName, 'Captain Feathers');
  assert.ok(storage.writes().every((e) => !e[1].includes(':live:')));
  store.update((d) => { d.stickers.new = 1; });
  assert.equal(storage.map.get(KEY), raw);
});

test('preview copy write failing: no throw, plays from the live data, live untouched', () => {
  const q = quiet();
  try {
    const raw = fx('v1-typical.json');
    const storage = fakeStorage({ [KEY]: raw });
    storage.failSet = true;
    const store = createStore({ storage, channel: 'next' });
    assert.doesNotThrow(() => store.load());
    assert.equal(store.get().copilotName, 'Captain Feathers');
    assert.equal(storage.map.get(KEY), raw);
    assert.equal(storage.map.has(saveKey('next')), false);
  } finally { q.restore(); }
});

test('preview reads the live save exactly once and never reads live backups', () => {
  const { storage, store } = mk({ [KEY]: fx('v1-typical.json'), [backupKey('live', 1)]: 'old' }, 'next');
  store.update((d) => { d.stickers.a = 1; });
  const liveReads = storage.log.filter((e) => e[1].includes(':live:'));
  assert.deepEqual(liveReads, [['get', KEY]]);
  assert.equal(storage.map.has(backupKey('next', 1)), false);
});

test('localStorage getter throwing: createStore does not throw, store is read-only', () => {
  const q = quiet();
  const desc = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() { throw new Error('SecurityError'); },
  });
  try {
    let store;
    assert.doesNotThrow(() => { store = createStore({ channel: 'live' }); store.load(); });
    assert.equal(store.isReadOnly(), true);
    store.update((d) => { d.stickers.a = 1; });
    assert.equal(store.get().stickers.a, 1);
  } finally {
    if (desc) Object.defineProperty(globalThis, 'localStorage', desc);
    else delete globalThis.localStorage;
    q.restore();
  }
});

test('lossy repair: raw original backed up once before the first write', () => {
  const raw = '{"v":1,"stickers":{"trex":2,"rocket":"3"},"settings":{"timerMin":25}}';
  const { storage, store } = mk({ [KEY]: raw });
  assert.equal(storage.writes().length, 0); // nothing written at boot
  store.update((d) => { d.stickers.trex = 3; });
  const w = storage.writes();
  assert.deepEqual(w[0], ['set', repairKey('live'), raw]);
  assert.equal(w[1][1], KEY);
  store.update((d) => { d.stickers.trex = 4; });
  assert.equal(storage.writes().filter((e) => e[1] === repairKey('live')).length, 1);
});

test('lossy repair: existing repair backup kept; clean saves make no repair backup', () => {
  const { storage, store } = mk({ [KEY]: '{"v":1,"profile":9}', [repairKey('live')]: 'first' });
  store.update((d) => { d.stickers.a = 1; });
  assert.equal(storage.map.get(repairKey('live')), 'first');
  const clean = mk({ [KEY]: fx('v1-typical.json') });
  clean.store.update((d) => { d.stickers.a = 1; });
  assert.equal(clean.storage.map.has(repairKey('live')), false);
});

test('lossy repair: repair backup failing skips the save write, then retries', () => {
  const q = quiet();
  try {
    const raw = '{"v":1,"profile":9}';
    const { storage, store } = mk({ [KEY]: raw });
    storage.failSet = true;
    store.update((d) => { d.stickers.a = 1; });
    assert.equal(storage.map.get(KEY), raw);
    assert.equal(store.get().stickers.a, 1);
    storage.failSet = false;
    store.update((d) => { d.stickers.a = 2; });
    assert.equal(storage.map.get(repairKey('live')), raw);
    assert.equal(JSON.parse(storage.map.get(KEY)).stickers.a, 2);
  } finally { q.restore(); }
});

test('preview: no copy when own key exists (even corrupt); no live save → defaults', () => {
  const own = mk({ [KEY]: fx('v1-typical.json'), [saveKey('next')]: fx('corrupt.txt') }, 'next');
  assert.equal(own.store.isReadOnly(), true);
  assert.equal(own.storage.writes().length, 0);
  const none = mk({}, 'next');
  assert.equal(none.store.isReadOnly(), false);
  assert.equal(none.storage.map.has(saveKey('next')), false);
});

test('preview copies a corrupt live save raw and goes read-only', () => {
  const { storage, store } = mk({ [KEY]: fx('corrupt.txt') }, 'next');
  assert.equal(storage.map.get(saveKey('next')), fx('corrupt.txt'));
  assert.equal(store.isReadOnly(), true);
});

test('channel isolation: live never touches next keys', () => {
  const { storage, store } = mk({ [saveKey('next')]: fx('v1-typical.json') }, 'live');
  store.update((d) => { d.stickers.a = 1; });
  assert.ok(storage.log.every((e) => !e[1].includes(':next:')));
});

const realNav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
afterEach(() => {
  _resetPersistForTests();
  if (realNav) Object.defineProperty(globalThis, 'navigator', realNav);
  else delete globalThis.navigator;
});
function setNav(v) {
  Object.defineProperty(globalThis, 'navigator', { value: v, configurable: true, writable: true });
}

test('requestPersist: once across calls', async () => {
  let n = 0;
  setNav({ storage: { persist: async () => { n++; return true; } } });
  await requestPersist();
  await requestPersist();
  assert.equal(n, 1);
});

test('requestPersist: absent API or rejection never throws', async () => {
  setNav({});
  assert.doesNotThrow(() => requestPersist());
  _resetPersistForTests();
  setNav({ storage: { persist: () => Promise.reject(new Error('no')) } });
  await assert.doesNotReject(async () => requestPersist());
  _resetPersistForTests();
  setNav({ storage: { persist: () => { throw new Error('sync'); } } });
  assert.doesNotThrow(() => requestPersist());
});

test('write failure is reported in status(), memory still updated, next good write clears it', () => {
  const q = quiet();
  try {
    const { storage, store } = mk({});
    assert.equal(store.status().writeFailed, false);
    storage.failSet = true;
    store.update((d) => { d.stickers.trex = 1; });
    assert.equal(store.status().writeFailed, true);
    assert.equal(store.get().stickers.trex, 1);
    storage.failSet = false;
    store.update((d) => { d.stickers.trex = 2; });
    assert.equal(store.status().writeFailed, false);
    assert.equal(store.status().readOnly, false);
  } finally {
    q.restore();
  }
});
