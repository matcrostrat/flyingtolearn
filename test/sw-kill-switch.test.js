import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const SRC = readFileSync(new URL('../scripts/sw-kill-switch.js', import.meta.url), 'utf8');
const ORIGIN = 'https://example.github.io';

function boot(scopePath, seed) {
  const handlers = {};
  const store = new Set(seed);
  const calls = { skipWaiting: 0, unregister: 0 };
  const self = {
    location: new URL(ORIGIN + scopePath + 'sw.js'),
    registration: { scope: ORIGIN + scopePath, unregister: async () => void calls.unregister++ },
    addEventListener: (t, h) => void (handlers[t] = h),
    skipWaiting: () => void calls.skipWaiting++,
  };
  const caches = { keys: async () => [...store], delete: async (n) => store.delete(n) };
  vm.runInNewContext(SRC.replace(/__BUILD__/g, 'abc1234'), { self, caches, Promise });
  const waits = [];
  const ev = () => ({ waitUntil: (p) => void waits.push(p) });
  return {
    handlers, store, calls,
    install: () => { handlers.install(ev()); return Promise.all(waits); },
    activate: () => { handlers.activate(ev()); return Promise.all(waits); },
  };
}

test('kill switch carries the CI marker and BUILD placeholder (so the deploy can stamp it)', () => {
  assert.ok(SRC.includes('FTL_KILL_SWITCH'));
  assert.ok(SRC.includes("const BUILD = '__BUILD__';"));
  assert.match(SRC, /const RELEASE = '(r\d+)';/);
});

test('kill switch takes over at once, deletes only its own channel caches, unregisters, never serves fetches', async () => {
  const sw = boot('/flyingtolearn/', ['ftl-live-r1-aaa', 'ftl-live-r1-bbb', 'ftl-next-r1-ccc', 'other']);
  await sw.install();
  assert.equal(sw.calls.skipWaiting, 1);
  await sw.activate();
  assert.deepEqual([...sw.store].sort(), ['ftl-next-r1-ccc', 'other']);
  assert.equal(sw.calls.unregister, 1);
  assert.equal(sw.handlers.fetch, undefined, 'no fetch handler: everything goes to the network');
});

test('kill switch on the Preview leaves the Live caches alone', async () => {
  const sw = boot('/flyingtolearn/next/', ['ftl-live-r1-aaa', 'ftl-next-r1-ccc']);
  await sw.activate();
  assert.deepEqual([...sw.store], ['ftl-live-r1-aaa']);
});
