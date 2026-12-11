// FTL_KILL_SWITCH: emergency service worker that removes itself. Never published from scripts/.
//
// Use it when the deployed service worker is broken or has to go (README → "Service worker kill switch"):
//   cp scripts/sw-kill-switch.js sw.js, set RELEASE below to the top CHANGELOG.md release, commit, deploy.
// Each device that next checks for an update installs this worker, which takes over at once (an
// emergency is the one exception to "updates only at start"), deletes this channel's ftl-* caches,
// and unregisters. With no fetch handler, every request goes to the network from then on.
// The CI deploy guard only lets sw.js be deleted once the deployed sw.js is this file (marker above).
const RELEASE = 'r0';
const BUILD = '__BUILD__';

const CHANNEL = self.location.pathname.includes('/next/') ? 'next' : 'live';
const PREFIX = 'ftl-' + CHANNEL + '-';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n.startsWith(PREFIX)).map((n) => caches.delete(n)));
      await self.registration.unregister();
    })()
  );
});
