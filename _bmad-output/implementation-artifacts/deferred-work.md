# Deferred Work

## Deferred from: code review of 1-1-test-gated-deploy-with-a-preview-channel.md (2026-12-05)

- **No `pull_request` trigger in `pages.yml`.** PRs, including Dependabot PRs, are first tested after they merge to `main`. Deferred because it is out of Story 1.1 scope.
- **No `npm ci` before `npm test`.** This is fine under the zero-dependency rule. If a dev dependency is ever added, every deploy goes red until an install step is added.
- **RESOLVED by Story 1.5 (channel-scoped caches; live SW ignores `/next/`).** **Service workers at `/` and `/next/` share one origin.** The root SW scope covers `/next/`, and CacheStorage is per origin. Story 1.5 must scope the SWs and use distinct cache names per tree.
- **The publish list is a denylist.** Any new root directory or dotfile is published unless it is added to the rsync excludes. Consider switching to an allowlist (`index.html`, `js/`, `css/`, `audio/`, `CHANGELOG.md`, …).
- **Actions are pinned by major tag, not commit SHA.** The deploy job holds `pages: write` and `id-token: write`. Consider pinning to SHAs and letting Dependabot bump them.

## Deferred from: code review of 1-2-saved-data-that-is-never-lost.md (2026-12-07)

- **RESOLVED by Story 2.1 (`writeFailed` in `store.status()`).** Save write failures (`setItem` throwing in `update`) are logged but not reflected in `store.status()`, so the Grown-up Area can't tell that memory and disk have drifted. Address with the Grown-up Area read-only/notice work (`js/platform/storage.js:104-108`).
- Backup keys `ftl:<channel>:backup:v<N>` are never pruned; they consume quota and make a later quota failure (which forces read-only after migration) more likely. Revisit when the first real migration ships (`js/platform/storage.js:68`).
- **RESOLVED by Story 1.3 (storage-event reload in `getStore()`).** Two tabs/windows on the same channel overwrite each other (last writer wins): each store loads once at boot and `update()` writes its whole in-memory copy, so Stickers earned in another open tab are silently lost (`js/platform/storage.js:91-109`). Reason deferred: Nothing writes to the save yet and Story 1.3 is where Sticker writes start; we can decide how to merge them there. Options: listen for the `storage` event and reload, or re-read + merge (e.g. max per Sticker count) before each write.

## Deferred from: code review of 1-3-a-sticker-book-he-keeps.md (2026-12-08)

- The `getStore()` storage-event listener (the `ownKey` match and the `globalThis.addEventListener` guard) has no test. `test/stickers.test.js` only checks that `createStore` reloads when `load()` is called by hand. A test needs a fake global event target (`js/platform/storage.js:149-155`).
- The Sticker Book grid has no room or scroll for more than 30 Stickers. In landscape, 6 rows at 13vh, plus gaps and the Back button, go past 100vh on short screens, and `.overlay` has no overflow handling. Revisit when content grows past 30 (the content test allows 35) (`css/style.css` `#book-grid`).

## Deferred from: code review of 1-4-every-round-is-recorded.md (2026-12-08)

- Skill Records grow with no cap or roll-up (~22k/year). Every `store.update` clones the whole save, normalizes it and writes it, and for Round Things that happens inside the animation frame of the catch. Once `setItem` hits the quota, every later write fails silently (Stickers included). Accepted in story 1.4 Dev Notes "Performance". Revisit if the Preview shows a hitch on catches: defer the write (`setTimeout`), batch per Mission, roll up old Records, or move to IndexedDB (`js/main.js:36-43`).
- Two-tab race remains: the 1.3 `storage`-event reload doesn't cover the window where both tabs write before either sees the other's event, so the later write drops the earlier tab's Record or Sticker. Writes are now about 6× per Mission. A fix would be re-read + append-merge of `skills` just before writing (`js/platform/storage.js:105-134`).

## Deferred from: code review of 1-5-installs-to-the-home-screen-plays-offline-updates-only-at-start.md (2026-12-10)

- **RESOLVED 2026-12-10 (`scripts/sw-kill-switch.js` + deploy guard in `pages.yml`, README "Service worker kill switch").** No SW kill switch: if `sw.js` is removed or reverted after devices installed it, the update check 404s and clients stay on the last cached build forever; `stamp()` silently no-ops when `sw.js` is absent. Decide before r1 promotion (Story 1.6): fail CI once a channel has shipped a SW, or keep a self-unregistering `sw.js` ready (`.github/workflows/pages.yml:106`).
- An active SW whose cache was evicted never refills it (misses just go to the network), so offline silently stops working until a new build ships. Home-screen storage is rarely evicted; revisit after the iPad playtest (`sw.js:64`).
- `precache()` downloads ~77 files strictly one at a time with `cache: 'reload'`, lengthening the window where the first install can be killed on a slow iPad connection. Measure on the Preview; consider small-batch concurrency (`sw.js:30`).
- `registerServiceWorker` orchestration (load deferral, `updatefound`/`statechange` wiring, reload guard, `hadController`) has no automated test; only `isLocalHost`/`shouldApplyUpdate` do. Needs fake `navigator.serviceWorker`/registration (`js/platform/sw-register.js`).
- The precache drift test imports the generator's walk and dir list, so a shipped file outside `DIRS`/`FILES` (e.g. a new top-level `fonts/`) is missed by both. Spec allows the sharing; consider deriving from `git ls-files` minus the rsync excludes (`test/release.test.js:4`).
- The `*.github.io` origin is shared with the owner's other repos: CSP `'self'` covers them, CacheStorage/localStorage are shared, and `SKIP_WAITING` is accepted from any same-origin client. Inherent to GitHub Pages hosting; a custom domain would isolate it (`sw.js:50`).
- `SKIP_WAITING` from the start-screen tab also takes over every other open tab of the same channel (including one mid-Session), and `activate` deletes the old cache under it; only the sender reloads. Reason deferred: impact is minimal (JS loaded and voice decoded at start) and the iPad home-screen app is a single client. Fix if needed: `skipWaiting()` only when `(await clients.matchAll()).length <= 1` (`sw.js:50`).

## Deferred from: code review of 2-2-session-timer-setting.md (2026-12-14)

- The Grown-up Area's timer choice (and footer) are rendered once on open; a cross-tab `storage` event that reloads the store doesn't re-render them, so the ✓ can show a stale value while the next Session uses the reloaded one. Unlikely on the single-client iPad. Fix if needed: re-render when `!$('grownup').hidden` after `shared.reload()` (`js/main.js:1026`, `js/platform/storage.js:159`).
