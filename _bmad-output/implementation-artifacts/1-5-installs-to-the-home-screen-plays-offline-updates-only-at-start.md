---
baseline_commit: 89248eafe5a6aadea83c25c260084441842b0ca1
---

# Story 1.5: Installs to the home screen, plays offline, updates only at start

Status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a Grown-up,
I want the game installed on the iPad home screen, working offline, and updating only when it next starts,
so that saved data is protected and an update never interrupts the Pilot mid-flight.

## Acceptance Criteria

1. **Home-screen install.** Given `manifest.webmanifest` (name, `display: standalone`, `start_url: "./"`, navy-and-gold jet placeholder icons `img/icons/icon-180.png` and `img/icons/icon-512.png`) linked from `index.html`, when a Grown-up uses "Add to Home Screen" on the iPad, then the game opens full-screen from its own icon.
2. **Offline play.** Given `sw.js` with `RELEASE = 'r1'` and `BUILD = '__BUILD__'`, and `precache.json` listing every shipped file, when the game has loaded once and the device goes offline, then the game starts and plays fully offline, **including voice clips**. The cache is named `ftl-<channel>-<RELEASE>-<BUILD>`, and activation deletes only that channel's old caches.
3. **Per-branch BUILD stamp.** Given the deploy workflow, when a branch is assembled into `site/`, then `__BUILD__` in that branch's `sw.js` is replaced with that branch's short commit sha, so each deploy triggers an update and a `next`-only deploy leaves the live `sw.js` byte-identical.
4. **Updates only at start.** Given a new version is waiting, when the Pilot is in a Session, then nothing changes until the game next starts. When the game next loads and is still on the start screen, before Play, `js/platform/sw-register.js` sends `SKIP_WAITING` and reloads once on `controllerchange`.
5. **Channel isolation.** Given the live SW (scope `/flyingtolearn/`), when a `/flyingtolearn/next/` URL is fetched, then the live SW ignores it, and the Preview uses its own `sw.js` at `/flyingtolearn/next/`.
6. **No SW in dev.** Given `localhost` or `127.0.0.1`, when the page loads, then no service worker is registered.
7. **CSP.** Given `index.html`, when this story is done, then it carries the CSP meta tag `default-src 'self'; img-src 'self' data:; media-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'` and the game runs with no CSP violations in the console.
8. **Drift tests.** `test/release.test.js` fails if any shipped file under `js/ css/ audio/ img/` (plus `index.html`, `manifest.webmanifest`) is missing from `precache.json` or vice versa, if `RELEASE` doesn't match the top `CHANGELOG.md` entry, or if the CSP meta tag is missing.

## Tasks / Subtasks

- [x] **Task 0: Start from the right base** (prereq)
  - [x] Story 1.4 (`feat/1-4-skill-records`) must be committed and merged into `next` first. Its files `js/logic/round.js` and `js/content/skills.js` are shipped and must be in `precache.json`. Branch `feat/1-5-pwa-offline` from the updated `next`.
- [x] **Task 1: Icons** (AC: 1)
  - [x] Add `scripts/gen-icons.mjs` (Node built-ins only: `node:zlib` + `node:fs`; hand-written PNG encoder with CRC32). It rasterizes a simple side-view jet in the game's own colors (`NAVY #1d3f91`, `NAVY_DARK #142d6b`, `GOLD #f7c641`, from `drawPlane` in `js/main.js`) on an **opaque** sky background (`#6ec6ff`, matching `theme-color`). Writes `img/icons/icon-180.png` and `img/icons/icon-512.png`. No lettering, numbers or insignia (NFR9). Keep the jet inside the middle ~80% (safe zone for rounded corners and maskable crops).
  - [x] Add `"icons": "node scripts/gen-icons.mjs"` to `package.json` scripts. Commit the generated PNGs. Flag them for Matt to look at (placeholder art; Epic 3 may replace them with Co-pilot-based icons).
- [x] **Task 2: Manifest + `index.html` head** (AC: 1, 7)
  - [x] Create `manifest.webmanifest`: `name: "Flying to Learn"`, `short_name: "Flying"`, `start_url: "./"`, `scope: "./"`, `display: "standalone"`, `background_color` and `theme_color` `"#6ec6ff"`, `icons` for 180 and 512 (`type: "image/png"`, `purpose: "any"`). Relative paths only, so the same file works at `/flyingtolearn/` and `/flyingtolearn/next/`.
  - [x] In `index.html` `<head>`: put the CSP `<meta http-equiv="Content-Security-Policy" content="…">` **directly after `<meta charset>`** (before any resource loads), with exactly the AC 7 string. Add `<link rel="manifest" href="manifest.webmanifest">` and `<link rel="apple-touch-icon" href="img/icons/icon-180.png">` (older iOS ignores manifest icons). Optionally `<meta name="apple-mobile-web-app-title" content="Flying">`. Keep the existing `apple-mobile-web-app-capable`, `theme-color` and the `data:` SVG favicon (allowed by `img-src data:`).
- [x] **Task 3: `precache.json` + generator** (AC: 2, 8)
  - [x] Add `scripts/gen-precache.mjs`: walk `js/ css/ audio/ img/`, add `index.html` and `manifest.webmanifest`, skip dotfiles (e.g. `.DS_Store`), sort, write `precache.json` as a JSON array of relative POSIX paths (no leading `/` or `./`), 2-space indent, trailing newline. Add `"precache": "node scripts/gen-precache.mjs"` to `package.json`.
  - [x] Do **not** list `sw.js`, `precache.json`, `CHANGELOG.md` or anything under `scripts/ test/ _bmad-output/ audition/`. `audio/manifest.json` **is** listed (the game fetches it to know which clips exist).
  - [x] Share the file-walk logic between the generator and `release.test.js` only if it stays trivial; duplicating ~15 lines is fine (tests must not import from `scripts/` if that would pull in side effects; make the generator's walk an exported function with the write behind `if (import.meta.url === …)` or just duplicate).
- [x] **Task 4: `sw.js`** (AC: 2, 4, 5)
  - [x] Classic script at the repo root (**not** a module worker: older iOS Safari doesn't support `type: 'module'` service workers). Header comment stating the guarantees (no `skipWaiting` except on message, no `clients.claim`, channel-scoped caches).
  - [x] Constants: `const RELEASE = 'r1';` and `const BUILD = '__BUILD__';` written exactly like that (the CI `sed` and `release.test.js` depend on the literal forms). `CHANNEL = self.location.pathname.includes('/next/') ? 'next' : 'live'` (same rule as `js/platform/channel.js`; can't import it from a classic worker), `PREFIX = 'ftl-' + CHANNEL + '-'`, `CACHE = PREFIX + RELEASE + '-' + BUILD`, `SCOPE_PATH = new URL(self.registration.scope).pathname`.
  - [x] **install:** fetch `precache.json` (bypassing the HTTP cache, see below), then fetch every entry and `cache.put` it under its **clean** absolute URL (`new URL(path, self.location).href`, no query). Any non-`ok` response, or a failed fetch, rejects `event.waitUntil` so a broken release never installs (the old SW keeps serving). **Never call `skipWaiting()` here.**
  - [x] **Bypass the HTTP cache on install.** GitHub Pages sends `Cache-Control: max-age=600`; a plain `cache.addAll` can store 10-minute-stale files under a brand-new cache name. Fetch each file as `path + '?__sw=' + BUILD` (or with `{ cache: 'reload' }` **and** the query: the query alone is the reliable part on old Safari) and `put` the response under the clean URL. If a response has `redirected === true`, rebuild it (`new Response(await res.blob(), { status, statusText, headers })`) before putting it: Safari refuses to serve redirected responses for navigations.
  - [x] **activate:** delete every cache whose name starts with `PREFIX` and isn't `CACHE`. Never touch the other channel's caches (`ftl-next-*` vs `ftl-live-*` share one origin's CacheStorage), and never touch non-`ftl-` caches. **No `clients.claim()`.**
  - [x] **message:** `if (event.data === 'SKIP_WAITING') self.skipWaiting();` Nothing else calls `skipWaiting`.
  - [x] **fetch:** return without `respondWith` (browser default) when: method isn't `GET`; cross-origin; path is outside `SCOPE_PATH`; **or `CHANNEL === 'live'` and the path starts with `SCOPE_PATH + 'next/'`** (AC 5). Otherwise `respondWith`: open **this SW's own cache** (`caches.open(CACHE)`, never the global `caches.match`, which searches the other channel's caches too) and match on `origin + pathname` with the query stripped (handles `audio/<id>.mp3?v=<version>` from `audio.js` and the `cache: 'no-cache'` fetch of `audio/manifest.json`). Strip the query by building the key URL yourself rather than relying on `ignoreSearch`. For navigations (`request.mode === 'navigate'`) whose path ends in `/`, look up `index.html`. Hit → cached response. Miss → `fetch(request)`; if that fails and it's a navigation, fall back to cached `index.html`. No runtime caching of anything not in the precache list.
- [x] **Task 5: `js/platform/sw-register.js`** (AC: 4, 6)
  - [x] Header comment. Export pure helpers that are importable in Node (no browser globals touched at module top level): `isLocalHost(hostname)` → true for `localhost`, `127.0.0.1`, `[::1]`/`::1`; and `shouldApplyUpdate({ hasWaiting, hadController, canApply })`.
  - [x] Export `registerServiceWorker({ canApplyUpdate })`. Bail silently if `!('serviceWorker' in navigator)` or `isLocalHost(location.hostname)`. Register after the `load` event (or immediately if `document.readyState === 'complete'`) so the precache install doesn't compete with first paint and the voice preload: `navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' })` (relative URLs: resolve to `/flyingtolearn/sw.js` live and `/flyingtolearn/next/sw.js` on the Preview).
  - [x] Record `hadController = !!navigator.serviceWorker.controller` **at module call time** (before registering). On first-ever install there is no controller and no `controllerchange` is expected; never reload then.
  - [x] `tryApply(reg)`: if `shouldApplyUpdate({ hasWaiting: !!reg.waiting, hadController, canApply: canApplyUpdate() })` → add a one-shot `controllerchange` listener that calls `location.reload()` once (guard with a `reloading` flag), then `reg.waiting.postMessage('SKIP_WAITING')`. Call `tryApply` once registration resolves, and again when an `updatefound` worker reaches `state === 'installed'` (the update check triggered by this load often finishes a few seconds later, still on the start screen).
  - [x] Once `SKIP_WAITING` is sent, the reload on `controllerchange` is unconditional (the gap is milliseconds, and at worst it lands during the "hello" intro, before any Mission). Never send `SKIP_WAITING` once `canApplyUpdate()` is false.
  - [x] Wrap everything in try/catch and `.catch`; log `console.error('[ftl]', 'sw register failed', e)`. Nothing throws at the Pilot.
- [x] **Task 6: Wire into `js/main.js`** (AC: 4)
  - [x] Import `registerServiceWorker` from `./platform/sw-register.js`. Call it **once at the bottom of the file**, after the start-screen handlers (so `started` is initialized; it's a `let` at ~`:906`), with `canApplyUpdate: () => !started && $('sticker-book').hidden`. Applying while the Sticker Book is open would yank it away; in that case the update simply waits until the next start.
  - [x] Touch nothing else in `main.js`.
- [x] **Task 7: Deploy workflow hardening** (AC: 3)
  - [x] `.github/workflows/pages.yml` `stamp()` already replaces `__BUILD__` per tree and is a no-op without `sw.js` (still needed: `main` has no `sw.js` until r1 is promoted in Story 1.6). Add a check after the `sed`: if `sw.js` exists, fail the run (`::error::`) unless it now contains `const BUILD = '<sha>'` and no `__BUILD__` remains. Update the comment that says "until Story 1.5".
  - [x] No other CI change. `sw.js`, `precache.json`, `manifest.webmanifest` and `img/` aren't excluded by the rsync filters, so they publish already.
  - [x] Verified with the workflow's `find site -maxdepth 2` output on the first `next` run (e2c4a04): `site/next/sw.js` and `site/next/precache.json` published; deployed `sw.js` stamped `BUILD = 'e2c4a04'`.
- [x] **Task 8: Tests** (AC: 2, 4, 5, 6, 8)
  - [x] `test/release.test.js`:
    - shipped set (walk `js/ css/ audio/ img/` + `index.html` + `manifest.webmanifest`, skip dotfiles) equals the `precache.json` set, reporting missing and extra paths separately; `precache.json` has no duplicates, no leading `/`, and is sorted.
    - `RELEASE` parsed from `sw.js` (`/const RELEASE = '(r\d+)';/`) equals the first `^## (r\d+):` heading in `CHANGELOG.md`.
    - `sw.js` contains the literal `const BUILD = '__BUILD__';`.
    - `index.html` contains the exact CSP meta `content` string, the manifest link and the apple-touch-icon link.
    - `manifest.webmanifest` parses as JSON with `display: 'standalone'`, `start_url: './'`, and every icon `src` exists on disk.
  - [x] `test/sw.test.js`: run `sw.js` in `node:vm` with a small fake `self` (`location`, `registration.scope`, `addEventListener` capturing handlers, `skipWaiting` spy), fake `caches` (Map of Maps) and fake `fetch` (Node 25 has `Request`/`Response`/`URL` globals). Cover: cache name for live and next scopes; install puts every precache entry under its clean URL and rejects on a non-ok response; install never calls `skipWaiting`; activate deletes only own-channel old caches (keeps current, keeps `ftl-<other>-*`, keeps unrelated names); fetch ignores `/flyingtolearn/next/…` on live but handles it on next; ignores non-GET and cross-origin; `audio/x.mp3?v=abc` is served from cache; navigation to the scope root serves `index.html`; offline navigation falls back to `index.html`; `'SKIP_WAITING'` message calls `skipWaiting`. Replace `__BUILD__` in the source text before running it to mimic CI.
  - [x] `test/sw-register.test.js`: `isLocalHost` truth table; `shouldApplyUpdate` true only for `hasWaiting && hadController && canApply`.
  - [x] `test/missions.test.js` untouched and green. `npm test` all green.
- [x] **Task 9: Docs + release notes** (AC: all)
  - [x] `CHANGELOG.md`: add a bullet under the r1 entry (heading unchanged): installs to the home screen, plays offline after the first load, updates apply only at the next start. Under "What to watch for": **install to the home screen before playing** (iOS keeps home-screen and Safari storage separate; Stickers earned in a Safari tab won't be in the home-screen app); after an update, close and reopen the app to get it.
  - [x] `README.md`: home-screen install note; release checklist step "run `npm run precache` after adding/removing/regenerating any shipped file (the release test fails otherwise)"; `npm run icons`; add `sw.js`, `precache.json`, `manifest.webmanifest`, `js/platform/sw-register.js` to the Files list; note that the SW is not registered on localhost.
- [x] **Task 10: Manual checks** (AC: 1, 2, 4, 6, 7). Tick only what was actually run; say what wasn't.
  - [x] Local (`npm start`, `http://127.0.0.1:4173`): DevTools → Application shows no service worker; Console shows **no CSP violations** through: start screen, Sticker Book, Play, both Missions, Sticker reveal.
  - [x] Preview (`/flyingtolearn/next/` after merge to `next`), laptop: SW registered with scope `/flyingtolearn/next/`, cache `ftl-next-r1-<sha>` holds every precache entry; DevTools "Offline" + reload → game starts and voice clips play; no CSP violations. Push a trivial commit to `next`: with the old tab on the start screen, reload → updates once and lands on the start screen; with a Mission in progress, the new version does **not** take over until the next load.
  - [ ] iPad (Matt, part of Story 1.6 playtest; carried into Story 1.6, not part of closing 1.5): Add to Home Screen from the Preview → opens full-screen with the jet icon; airplane mode → still plays with voice.

### Review Findings

_Code review 2026-12-10 of `next..feat/1-5-pwa-offline` (37107bf, afc39be). Layers: Blind Hunter, Edge Case Hunter, Acceptance Auditor._

- [x] [Review][Defer] skipWaiting from one tab takes over every open tab of the channel; activate deletes the old cache under a mid-Session tab [sw.js:50] — deferred: impact is minimal (JS loaded, voice decoded at start) and the iPad home-screen app is a single client
- [x] [Review][Patch] Play tapped between `SKIP_WAITING` and `controllerchange` reloads a just-started Session; re-check `canApplyUpdate()` in the `controllerchange` listener and skip the reload once play has started [js/platform/sw-register.js:30]
- [x] [Review][Patch] `reloading` latches true if the waiting worker turns redundant before `controllerchange`, so later updates are ignored for the page's lifetime; reset on the worker's `statechange` → `redundant` [js/platform/sw-register.js:29]
- [x] [Review][Patch] An update already installing when `register()` resolves (`reg.installing` set, `updatefound` already fired) is never watched; watch `reg.installing` before adding the `updatefound` listener [js/platform/sw-register.js:39]
- [x] [Review][Patch] `respond()` rejects when `caches.open`/`match` fails (evicted/corrupt storage), so every in-scope request fails even online; wrap the cache lookup in try/catch and fall through to `fetch(req)` [sw.js:68]
- [x] [Review][Patch] Live SW treats `/flyingtolearn/next` (no trailing slash) as live: offline it serves the Live `index.html` for a Preview URL; also ignore `pathname === SCOPE_PATH + 'next'` [sw.js:59]
- [x] [Review][Patch] A failed install leaves a partially filled `ftl-<ch>-<rel>-<build>` cache that pins storage; `caches.delete(CACHE)` before rethrowing in `precache()` [sw.js:28]
- [x] [Review][Patch] `walk()` lists `*.md` (and `.env*`) files under shipped dirs that the rsync filters exclude from the site, so install would 404 and never complete; skip them in `walk()` and test it [scripts/gen-precache.mjs:13]
- [x] [Review][Patch] The redirected-response rebuild in `precache()` is never run by tests (fake fetch never sets `redirected`); add a test [test/sw.test.js]
- [x] [Review][Patch] Dev Agent Record accuracy: Task 7's "verify with `find site -maxdepth 2` on the first `next` run" is ticked but no CI run exists yet, and Completion Notes say the changes are uncommitted although 37107bf/afc39be are committed [this file]
- [x] [Review][Defer] No kill switch: if `sw.js` is later removed or reverted, installed clients stay on the last cached build forever (`stamp()` silently no-ops) [.github/workflows/pages.yml:106] — deferred, needs a release-process decision before r1 promotion (Story 1.6)
- [x] [Review][Defer] An active SW whose cache was evicted never refills it, so offline silently stops until a new build ships [sw.js:64] — deferred, home-screen storage is rarely evicted; revisit after iPad playtest
- [x] [Review][Defer] `precache()` downloads ~77 files one at a time, which lengthens the first-install window on slow iPad networks [sw.js:30] — deferred, measure on the Preview first
- [x] [Review][Defer] `registerServiceWorker` orchestration (load deferral, updatefound/statechange, reload guard) has no automated test; only the pure helpers do [js/platform/sw-register.js] — deferred, spec asked only for helper tests; manual Task 10 covers it
- [x] [Review][Defer] The drift test shares the walk/dir list with the generator, so a file type or dir outside `DIRS`/`FILES` is missed by both [test/release.test.js:4] — deferred, the spec explicitly allows sharing
- [x] [Review][Defer] The `*.github.io` origin is shared with the owner's other repos: the CSP `'self'` covers them, and `SKIP_WAITING` is accepted from any same-origin client [sw.js:50] — deferred, inherent to GitHub Pages hosting

## Dev Notes

### Scope and what this story is NOT
- No Grown-up Area or install-status footer (I1 footer is Epic 2, Story 2.1). No in-game "update available" UI (the Pilot never sees updates). No runtime caching beyond the precache list. No Workbox, no build step, no dependency, no external URL.
- No change to how the game plays, sounds or looks. `js/missions.js`, `js/lines.js`, `test/missions.test.js` unchanged. No new voice lines.
- Promoting to `main` / tagging `r1` is Story 1.6. This story lands on `next` only.

### Current state of the files being touched (verified 2026-12-08, working tree on `feat/1-4-skill-records`, base `next` @ `89248ea`)
- **`index.html`:** no CSP, no manifest link, no apple-touch-icon. Already has `apple-mobile-web-app-capable`, `mobile-web-app-capable`, `theme-color #6ec6ff`, a `data:` SVG emoji favicon, one stylesheet, one `<script type="module" src="js/main.js">`. No inline scripts or inline event handlers, so the CSP needs no `script-src` exceptions.
- **`js/main.js`:** store created at boot (`:23-29`). Start-screen controls at `:903-1030`: `started` (`let`, `:906`), `primeAudio` (unlock + `preloadVoice`, once), `openBook`/`closeBook`, `begin()` (sets `started = true`, unlocks audio, `requestPersist()`, hides `#start`, intro, then picker). Keyboard handler at `:996`. Only additions here: one import + one call at the bottom.
- **`js/audio.js`:** `preloadVoice()` fetches `audio/manifest.json` with `{ cache: 'no-cache' }` and each clip as `audio/<id>.mp3?v=<version>`, decoded with `decodeAudioData` (no `<audio>` elements, so no Range requests). **This is why the SW must strip the query when matching and serve `manifest.json` from the precache;** otherwise offline voice breaks silently (speech fallback). Preload starts at the first gesture, so on the first-ever load the SW install and the preload may overlap; that's fine.
- **`js/platform/channel.js`:** `channelFromPath(pathname)` → `'next'` if the path includes `/next/`. `sw.js` duplicates this rule (classic worker can't import ESM); `test/sw.test.js` covers both scopes.
- **`js/platform/storage.js`:** untouched. `requestPersist()` already runs on first Play (Story 1.2).
- **`.github/workflows/pages.yml`:** `stamp site main` and `stamp site/next "$NEXT_SRC"` already sed `__BUILD__` → short sha per tree, no-op if `sw.js` is missing. Excludes `scripts/ test/ _bmad-output/ audition/ *.md` (except `CHANGELOG.md`), `package.json`, dotfiles.
- **Shipped files today:** `index.html`, `css/style.css`, `js/**` (incl. `content/`, `logic/`, `platform/`, `ui/`), `audio/*.mp3` (57) + `audio/manifest.json` (~2.6 MB total). After this story: + `manifest.webmanifest`, `img/icons/*.png`, `js/platform/sw-register.js`.

### What must be preserved
- Start-screen behaviour from Story 1.3: Play only from ▶ / empty-space tap / Enter / Space; `B` opens the Sticker Book; `unlockAudio()` runs synchronously in the gesture. Registering the SW must not add any `await` before `primeAudio()` in any handler.
- Flight feel, timing, lines, sfx, Stars, Stickers, Skill Records, 🏠/Esc abort. Saved data and storage keys untouched (the SW never touches `localStorage`; it can't).
- The Live Game: `main` still has no `sw.js` after this story, so the live root keeps working exactly as now until 1.6.

### Architecture guardrails (D3, D7, D8, D9)
- **One `sw.js` for both channels**, cache `ftl-<channel>-<RELEASE>-<BUILD>`, cache-first for the precache list, activate deletes only its own channel's old caches, registered with `updateViaCache: 'none'`, never on localhost.
- **FR-17:** no `skipWaiting()` except via the start-screen, pre-Play `SKIP_WAITING` message; **no `clients.claim()`** (it would take over an open page mid-Session).
- **Live ignores `/next/`:** before the Preview's own SW is installed, the live SW's scope (`/flyingtolearn/`) also covers `/flyingtolearn/next/…`; without the ignore rule it would serve live files to the Preview.
- **CSP** is a guardrail: must stay exact and must not be loosened. The SW (`worker-src` → `default-src 'self'`) and manifest (`manifest-src` → `default-src`) are allowed by it.
- **Layers:** `sw-register.js` lives in `js/platform/` (failure-prone browser API). `main.js` is the only wiring point. `sw.js`, `precache.json`, `manifest.webmanifest` at the repo root (config is root-level only).
- **Logging:** `console.error('[ftl]', …)` / `console.info('[ftl]', …)`; no `console.log` (sw.js included).
- **CI:** the only file transformation is the `__BUILD__` stamp. Don't add another.

### Edge cases (easy to miss)
- **First-ever load:** SW installs but doesn't control the page (no `clients.claim`). Offline works from the **second** load. Matt's offline check must load once, wait for the install (DevTools shows "activated"), then go offline.
- **HTTP cache staleness** during install (Pages `max-age=600`) → stale files under the new cache name. Cache-bust query on install fetches (Task 4).
- **`audio/manifest.json` fetched with `cache: 'no-cache'`:** the SW still answers from the precache (the request's cache mode doesn't bind a SW). That keeps the manifest and clips from the same build.
- **Query strings:** clips have `?v=<hash>`; navigations may carry `?…`. Match on path only.
- **Cross-channel caches:** both channels share one origin's CacheStorage. Never `caches.match` globally; never delete `ftl-<other>-*`.
- **No controller + waiting worker** can't happen on first install; still, `hadController` guards against a reload loop.
- **Reload loop:** reload at most once per page load (`reloading` flag). After reload, the new SW is active and nothing is waiting.
- **Update found while the Sticker Book is open, or after Play:** do nothing; it applies at the next start.
- **iPad home-screen app resumes from suspension** without reloading, so "next start" may mean the next cold launch (architecture: accepted minor gap, fits FR-17). Tell Matt in the CHANGELOG.
- **iOS storage separation:** home-screen app and Safari tab have separate `localStorage` and SW. Install first, then play (I1). Story 1.6 verifies.
- **Install failure** (one file 404s, e.g. precache drift slipped through): install rejects, old SW keeps serving, the page still works online. The release test prevents this in CI.
- **Opaque icons:** iOS fills transparent icon pixels with black. Fill the whole square.
- **`.DS_Store` in `audio/` locally:** skip dotfiles in both the generator and the test, or the test fails only on Matt's Mac.

### Testing standards
- `node --test test/*.test.js`, `node:test` + `node:assert/strict`, no third-party libs, no browser automation (ask Matt first). `node:vm` is built-in and fine for running `sw.js` against fakes. Read files with `readFileSync(new URL('../x', import.meta.url))`, as `test/stickers.test.js` does.
- Real browser behaviour (install, offline, update timing, CSP) is covered by Task 10 and Matt's Story 1.6 playtest.

### Project Structure Notes
- New: `sw.js`, `precache.json`, `manifest.webmanifest`, `img/icons/icon-180.png`, `img/icons/icon-512.png`, `js/platform/sw-register.js`, `scripts/gen-precache.mjs`, `scripts/gen-icons.mjs`, `test/release.test.js`, `test/sw.test.js`, `test/sw-register.test.js`.
- Edited: `index.html` (head only), `js/main.js` (import + one call), `package.json` (scripts), `.github/workflows/pages.yml` (stamp check), `CHANGELOG.md`, `README.md`, `sprint-status.yaml`, this story file.
- All match the architecture tree (`manifest.webmanifest`, `sw.js`, `precache.json` at root; `img/icons/`; `platform/sw-register.js`; `test/release.test.js`). `gen-precache.mjs`, `gen-icons.mjs`, `sw.test.js`, `sw-register.test.js` are additions consistent with the tree's conventions (architecture lists the icon source as an open minor gap).

### Previous story intelligence (1.3, 1.4)
- Reviews of 1.2, 1.3 and 1.4 all caught manual checks ticked without being done. Tick only what you ran.
- Old-Safari constraints confirmed in earlier stories: no `Object.hasOwn`, `.at()`, `structuredClone`, top-level `await`. Optional chaining is already used (`storage.js` `requestPersist`), so it's OK.
- 1.4 Completion Notes: "For Story 1.5: new shipped files `js/logic/round.js` and `js/content/skills.js` must be in `precache.json`." The generator handles this, but only if 1.4 is merged first (Task 0).
- Deferred from 1.1 review: "Service workers at `/` and `/next/` share one origin… Story 1.5 must scope the SWs and use distinct cache names per tree." Covered by Tasks 4/8; mark it resolved in `deferred-work.md` when done.
- CHANGELOG pattern: add bullets inside the existing r1 entry; heading unchanged (`release.test.js` reads it).

### Git intelligence
- Recent: `65f542c feat: sticker book…`, `eb6e0c0 fix: sticker book review fixes`, `00ca6d3 ci: harden pages workflow…`, merges into `next`. Style: `feat: installable offline game that updates only at start (story 1.5)`; workflow change can be a separate `ci:` commit. Commit only when Matt asks.
- 1.3 and 1.4 touched `main.js` imports, `completeMission`, start-screen handlers, `runCount`/`runSort`. This story adds one import and one line at the very end, so no overlap.

### Latest technical notes
- Service workers on iOS Safari since 11.3; module service workers are newer and not safe for an older iPad → classic `sw.js`.
- `updateViaCache: 'none'` makes the browser bypass the HTTP cache for `sw.js` itself (older browsers ignore the option; GitHub Pages' 10-minute max-age is then the worst-case update delay). It doesn't cover `fetch()` calls inside install, hence the cache-bust query.
- `cache.match(…, { ignoreSearch: true })` has had inconsistent behaviour in older Safari versions; build the query-less key URL yourself.
- iOS uses `<link rel="apple-touch-icon">` (180×180) for the home-screen icon; `manifest.webmanifest` icons/`display` are honoured on iOS 15.4+ and by Chrome. Keep both.
- GitHub Pages serves `.webmanifest` as `application/manifest+json`.

### Project Context Reference
All rules in `_bmad-output/project-context.md` apply: zero dependencies; no build step; CSP must stay and never be loosened; only same-origin static fetches; `skipWaiting()` only on the start-screen pre-Play path; never on localhost; every shipped file in `precache.json`; `[ftl]` logging; nothing throws at the Pilot; never edit `test/missions.test.js`; commit only when Matt asks.

### References
- [Source: _bmad-output/planning-artifacts/epics.md#Story 1.5] — ACs
- [Source: _bmad-output/planning-artifacts/epics.md#Story 1.6] — the iPad/offline/update checks this story enables
- [Source: _bmad-output/planning-artifacts/architecture.md#D9] — SW design, update timing, drift tests
- [Source: _bmad-output/planning-artifacts/architecture.md#D8] — `__BUILD__` stamping, site assembly
- [Source: _bmad-output/planning-artifacts/architecture.md#D7] — CSP string
- [Source: _bmad-output/planning-artifacts/architecture.md#D3] — channel rule, cache names, scope
- [Source: _bmad-output/planning-artifacts/architecture.md#Validation Issues Addressed] — C1 (BUILD stamp, no SW on localhost), I1 (home-screen install note)
- [Source: _bmad-output/planning-artifacts/architecture.md#Gap Analysis Results] — suspended-PWA update latency accepted; icon source open
- [Source: _bmad-output/project-context.md#Service worker (D9)] — `?v=` query note
- [Source: _bmad-output/implementation-artifacts/deferred-work.md] — 1.1 review: shared-origin SW scopes/caches
- [Source: _bmad-output/implementation-artifacts/1-4-every-round-is-recorded.md] — precache note, review learnings

## Dev Agent Record

### Agent Model Used

Claude Sonnet 5.5

### Debug Log References

- `npm test`: 91 tests, all pass (new: `release.test.js`, `sw.test.js`, `sw-register.test.js`).
- First `sw.test.js` run failed only because the fake `cache.match` returned the same `Response` twice (a real cache clones); fixed in the fake.

### Completion Notes List

- Added `sw.js` (classic worker): cache-busted precache install, own-channel cache only, query-stripped lookup, navigation fallback to `index.html`, `skipWaiting` only on the `SKIP_WAITING` message, no `clients.claim()`, live SW ignores `/next/`.
- Added `js/platform/sw-register.js` and one import + one call at the bottom of `js/main.js` (`canApplyUpdate: () => !started && $('sticker-book').hidden`).
- Added CSP (exact string, right after `<meta charset>`), manifest link, apple-touch-icon and title meta to `index.html`; `manifest.webmanifest`; `precache.json` (77 files) via `scripts/gen-precache.mjs`.
- Placeholder jet icons generated by `scripts/gen-icons.mjs` (dependency-free PNG encoder), opaque sky background. **Flag for Matt to look at**; Epic 3 may replace them.
- `pages.yml` `stamp()` now fails the run if `sw.js` isn't stamped with the sha or `__BUILD__` remains; the stamp check was exercised locally with sed/grep only, not in CI.
- CHANGELOG (r1 bullet + watch-for note), README (install, releasing, files list) updated; deferred-work 1.1 item marked resolved.
- Task 0 done at Matt's request: 1.4 committed (`72eaa60`) and merged into local `next` (`646e777`, not pushed); work is on `feat/1-5-pwa-offline` from there. 1.5 changes are committed on the branch as `37107bf` (CI stamp check) and `afc39be` (story), not yet merged or pushed.
- Task 10: Matt ran the local and Preview laptop checks on 2026-12-10, all passing (no SW on localhost, no CSP violations, offline play with voice, update applies only at next start). iPad check moves to the Story 1.6 playtest.

### File List

- New: `sw.js`, `precache.json`, `manifest.webmanifest`, `img/icons/icon-180.png`, `img/icons/icon-512.png`, `js/platform/sw-register.js`, `scripts/gen-precache.mjs`, `scripts/gen-icons.mjs`, `test/release.test.js`, `test/sw.test.js`, `test/sw-register.test.js`
- Modified: `index.html`, `js/main.js`, `package.json`, `.github/workflows/pages.yml`, `CHANGELOG.md`, `README.md`, `_bmad-output/implementation-artifacts/deferred-work.md`, `_bmad-output/implementation-artifacts/sprint-status.yaml`, this story file

### Change Log

- 2026-12-10: Implemented story 1.5 (home-screen install, offline play, update-at-start). Task 10 left open (see Completion Notes).
