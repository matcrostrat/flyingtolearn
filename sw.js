// Flying to Learn service worker (classic script: older iOS Safari has no module workers).
// One file serves both channels: the Live Game at /flyingtolearn/ and the Preview at /flyingtolearn/next/.
//
// Guarantees (FR-17, D9):
//  - skipWaiting() runs ONLY when the page posts 'SKIP_WAITING' (start screen, before Play).
//  - No clients.claim(): an open page is never taken over mid-Session.
//  - Caches are named ftl-<channel>-<RELEASE>-<BUILD>; activate deletes only this channel's old caches.
//  - Every shipped file is precached (precache.json); nothing else is cached at runtime.
// RELEASE is checked against CHANGELOG.md by test/release.test.js; CI replaces __BUILD__ with the short sha.
const RELEASE = 'r1';
const BUILD = '__BUILD__';

// Same rule as js/platform/channel.js (a classic worker can't import it).
const CHANNEL = self.location.pathname.includes('/next/') ? 'next' : 'live';
const PREFIX = 'ftl-' + CHANNEL + '-';
const CACHE = PREFIX + RELEASE + '-' + BUILD;
const SCOPE_PATH = new URL(self.registration.scope).pathname;

self.addEventListener('install', (event) => {
  event.waitUntil(precache());
});

async function precache() {
  // Bypass the HTTP cache (GitHub Pages sends max-age=600) so a new cache never holds stale files.
  const listRes = await fetch(new URL('precache.json', self.location).href + '?__sw=' + BUILD, { cache: 'reload' });
  if (!listRes.ok) throw new Error('precache.json ' + listRes.status);
  const list = await listRes.json();
  const cache = await caches.open(CACHE);
  for (const path of list) {
    const url = new URL(path, self.location).href;
    const res = await fetch(url + '?__sw=' + BUILD, { cache: 'reload' });
    if (!res.ok) throw new Error(path + ' ' + res.status); // a broken release never installs
    // Safari refuses to serve redirected responses for navigations.
    const clean = res.redirected
      ? new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers })
      : res;
    await cache.put(url, clean);
  }
}

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n)))
    )
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(SCOPE_PATH)) return;
  // The live SW's scope also covers /next/: leave the Preview to its own SW.
  if (CHANNEL === 'live' && url.pathname.startsWith(SCOPE_PATH + 'next/')) return;
  event.respondWith(respond(req, url));
});

async function respond(req, url) {
  const nav = req.mode === 'navigate';
  const path = nav && url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
  const key = url.origin + path; // query stripped by hand (ignoreSearch is flaky on old Safari)
  const cache = await caches.open(CACHE); // own cache only, never the global caches.match
  const hit = await cache.match(key);
  if (hit) return hit;
  try {
    return await fetch(req);
  } catch (e) {
    if (nav) {
      const home = await cache.match(new URL('index.html', self.registration.scope).href);
      if (home) return home;
    }
    throw e;
  }
}
