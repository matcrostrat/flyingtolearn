import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const SRC = readFileSync(new URL('../sw.js', import.meta.url), 'utf8').replace(/__BUILD__/g, 'abc1234');
const ORIGIN = 'https://example.github.io';

// Boots sw.js in a vm with fakes. `net` maps absolute URL -> body (or a status number); a missing URL is a network error.
function boot(scopePath, { net = {}, caches: seed = {}, brokenCaches = false } = {}) {
  const handlers = {};
  const store = new Map(Object.entries(seed).map(([n, m]) => [n, new Map(Object.entries(m))]));
  const fetched = [];
  let skipped = 0;
  const fakeCaches = {
    async has(name) { return store.has(name); },
    async open(name) {
      if (brokenCaches) throw new Error('storage gone');
      if (!store.has(name)) store.set(name, new Map());
      const m = store.get(name);
      return { put: async (u, r) => void m.set(typeof u === 'string' ? u : u.url, r), match: async (u) => m.get(typeof u === 'string' ? u : u.url)?.clone() };
    },
    async keys() { return [...store.keys()]; },
    async delete(n) { return store.delete(n); },
    async match() { throw new Error('global caches.match must not be used'); },
  };
  const fakeFetch = async (input) => {
    const u = typeof input === 'string' ? input : input.url;
    fetched.push(u);
    const clean = u.replace(/\?__sw=.*$/, '');
    if (!(clean in net)) throw new TypeError('offline');
    const v = net[clean];
    if (typeof v === 'number') return new Response('x', { status: v });
    if (v && typeof v === 'object') {
      const res = new Response(v.body);
      Object.defineProperty(res, 'redirected', { value: !!v.redirected });
      return res;
    }
    return new Response(v);
  };
  const self = {
    location: new URL(ORIGIN + scopePath + 'sw.js'),
    registration: { scope: ORIGIN + scopePath },
    addEventListener: (t, h) => void (handlers[t] = h),
    skipWaiting: () => void skipped++,
  };
  vm.runInNewContext(SRC, { self, caches: fakeCaches, fetch: fakeFetch, URL, Response, Promise });
  const waits = [];
  const ev = (extra) => ({ waitUntil: (p) => void waits.push(p), ...extra });
  return {
    store, fetched, get skipped() { return skipped; },
    install: () => { const e = ev(); handlers.install(e); return Promise.all(waits); },
    activate: () => { const e = ev(); handlers.activate(e); return Promise.all(waits); },
    message: (data) => handlers.message({ data }),
    fetchEvent(url, { method = 'GET', mode = 'cors' } = {}) {
      let out;
      handlers.fetch({ request: { url, method, mode }, respondWith: (p) => void (out = p) });
      return out; // undefined = SW passed on the request
    },
  };
}

const LIVE = '/flyingtolearn/';
const NEXT = '/flyingtolearn/next/';
const files = (scope) => ({
  [ORIGIN + scope + 'precache.json']: JSON.stringify(['index.html', 'audio/x.mp3', 'audio/manifest.json']),
  [ORIGIN + scope + 'index.html']: '<html>home</html>',
  [ORIGIN + scope + 'audio/x.mp3']: 'mp3',
  [ORIGIN + scope + 'audio/manifest.json']: '{}',
});

test('cache name follows channel, release and build', async () => {
  const live = boot(LIVE, { net: files(LIVE) });
  await live.install();
  assert.deepEqual([...live.store.keys()], ['ftl-live-r2-abc1234']);
  const next = boot(NEXT, { net: files(NEXT) });
  await next.install();
  assert.deepEqual([...next.store.keys()], ['ftl-next-r2-abc1234']);
});

test('install caches every entry under its clean URL and never skips waiting', async () => {
  const sw = boot(LIVE, { net: files(LIVE) });
  await sw.install();
  const keys = [...sw.store.get('ftl-live-r2-abc1234').keys()].sort();
  assert.deepEqual(keys, ['index.html', 'audio/x.mp3', 'audio/manifest.json'].map((p) => ORIGIN + LIVE + p).sort());
  assert.equal(sw.skipped, 0);
  assert.ok(sw.fetched.every((u) => u.includes('__sw=abc1234')), 'install fetches are cache-busted');
});

test('install rejects when any file is not ok', async () => {
  const net = files(LIVE);
  net[ORIGIN + LIVE + 'audio/x.mp3'] = 404;
  await assert.rejects(boot(LIVE, { net }).install());
});

test('activate deletes only this channel\'s old caches', async () => {
  const sw = boot(LIVE, {
    caches: { 'ftl-live-r1-old': {}, 'ftl-live-r2-abc1234': {}, 'ftl-next-r1-old': {}, 'other-cache': {} },
  });
  await sw.activate();
  assert.deepEqual([...sw.store.keys()].sort(), ['ftl-live-r2-abc1234', 'ftl-next-r1-old', 'other-cache']);
});

test('SKIP_WAITING message is the only thing that skips waiting', () => {
  const sw = boot(LIVE);
  sw.message('hello');
  assert.equal(sw.skipped, 0);
  sw.message('SKIP_WAITING');
  assert.equal(sw.skipped, 1);
});

test('fetch scoping: live ignores /next/, next handles it; ignores non-GET and cross-origin', () => {
  const live = boot(LIVE, { net: files(LIVE) });
  assert.equal(live.fetchEvent(ORIGIN + NEXT + 'index.html'), undefined);
  const handled = live.fetchEvent(ORIGIN + LIVE + 'index.html');
  assert.notEqual(handled, undefined);
  handled.catch(() => {}); // cache is empty and the fake network has no such file: only scoping matters here
  assert.equal(live.fetchEvent(ORIGIN + LIVE + 'index.html', { method: 'POST' }), undefined);
  assert.equal(live.fetchEvent('https://other.example/flyingtolearn/a.js'), undefined);
  assert.equal(live.fetchEvent(ORIGIN + '/elsewhere/a.js'), undefined);
  const next = boot(NEXT);
  const p = next.fetchEvent(ORIGIN + NEXT + 'index.html');
  assert.notEqual(p, undefined);
  p.catch(() => {});
});

test('serves from its own cache, ignoring the query string', async () => {
  const sw = boot(LIVE, { net: files(LIVE) });
  await sw.install();
  sw.fetched.length = 0;
  const res = await sw.fetchEvent(ORIGIN + LIVE + 'audio/x.mp3?v=deadbeef');
  assert.equal(await res.text(), 'mp3');
  assert.equal(sw.fetched.length, 0, 'no network needed');
});

test('does not read the other channel\'s cache', async () => {
  const sw = boot(NEXT, { net: {}, caches: { 'ftl-live-r2-abc1234': { [ORIGIN + NEXT + 'index.html']: new Response('live') } } });
  await assert.rejects(sw.fetchEvent(ORIGIN + NEXT + 'index.html')); // own cache empty + offline
});

test('navigation to the scope root serves index.html; offline navigation falls back to it', async () => {
  const sw = boot(LIVE, { net: files(LIVE) });
  await sw.install();
  const root = await sw.fetchEvent(ORIGIN + LIVE, { mode: 'navigate' });
  assert.equal(await root.text(), '<html>home</html>');
  const off = await sw.fetchEvent(ORIGIN + LIVE + 'something-else?x=1', { mode: 'navigate' });
  assert.equal(await off.text(), '<html>home</html>');
});

test('a miss goes to the network', async () => {
  const sw = boot(LIVE, { net: { ...files(LIVE), [ORIGIN + LIVE + 'extra.txt']: 'hi' } });
  await sw.install();
  const res = await sw.fetchEvent(ORIGIN + LIVE + 'extra.txt');
  assert.equal(await res.text(), 'hi');
});

test('install rebuilds a redirected response so it is not served as redirected', async () => {
  const net = files(LIVE);
  net[ORIGIN + LIVE + 'index.html'] = { body: '<html>moved</html>', redirected: true };
  const sw = boot(LIVE, { net });
  await sw.install();
  const stored = sw.store.get('ftl-live-r2-abc1234').get(ORIGIN + LIVE + 'index.html'); // the stored object, not a clone
  assert.equal(stored.redirected, false);
  assert.equal(await stored.text(), '<html>moved</html>');
});

test('a failed install removes the half-filled cache it created', async () => {
  const net = files(LIVE);
  net[ORIGIN + LIVE + 'audio/x.mp3'] = 404;
  const sw = boot(LIVE, { net });
  await assert.rejects(sw.install());
  assert.equal(sw.store.has('ftl-live-r2-abc1234'), false);
});

test('a failed install never deletes a cache that already existed', async () => {
  const net = files(LIVE);
  net[ORIGIN + LIVE + 'audio/x.mp3'] = 404;
  const sw = boot(LIVE, { net, caches: { 'ftl-live-r2-abc1234': { [ORIGIN + LIVE + 'index.html']: new Response('kept') } } });
  await assert.rejects(sw.install());
  assert.equal(sw.store.has('ftl-live-r2-abc1234'), true);
});

test('live ignores /next without a trailing slash', () => {
  const live = boot(LIVE);
  assert.equal(live.fetchEvent(ORIGIN + '/flyingtolearn/next', { mode: 'navigate' }), undefined);
  const p = live.fetchEvent(ORIGIN + '/flyingtolearn/nextish.js');
  assert.notEqual(p, undefined, 'only the exact /next path is excluded');
  p.catch(() => {});
});

test('a broken cache storage falls through to the network', async () => {
  const sw = boot(LIVE, { net: files(LIVE), brokenCaches: true });
  const res = await sw.fetchEvent(ORIGIN + LIVE + 'index.html');
  assert.equal(await res.text(), '<html>home</html>');
});
