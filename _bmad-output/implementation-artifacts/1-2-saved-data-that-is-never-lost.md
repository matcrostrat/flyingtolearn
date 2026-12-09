---
baseline_commit: 00ca6d324fe557d7c2a578b0a3410a2627da5f2c
---

# Story 1.2: Saved data that is never lost

Status: done

## Story

As a Grown-up,
I want the game to keep its saved data safe across every Release and never reset it,
so that the Pilot never loses his Stickers.

## Acceptance Criteria

1. **Boot loads and normalizes.** Given `js/logic/save.js` (pure) and `js/platform/channel.js` + `js/platform/storage.js`, when the game boots, the store loads key `ftl:<channel>:save` (`live` at `/flyingtolearn/`, `next` under `/next/`), normalizes it to schema v1 `{ v, stickers, skills, settings{timerMin:0}, copilotName:null, lock{landed:false,at:null}, profile:'pilot1' }`, and exposes `load()`, `get()` (frozen snapshot), `update(fn)` and `isReadOnly()`. No other module reads or writes `localStorage`.
2. **Unknown fields survive.** Given a save containing fields this code doesn't know, when `update(fn)` writes, the unknown fields are preserved unchanged.
3. **Corrupt or newer data → read-only.** Given a save that fails to parse, or has `v` greater than `CURRENT_VERSION`, when the game boots, the store is read-only: the game plays normally, nothing is ever written to that key, and `isReadOnly()` is true.
4. **Backup before migrate.** Given a save at an older `v` (exercised with a test-only migration), when it is migrated, the raw string is first copied to `ftl:<channel>:backup:v<old>`, and the forward migration is pure and unit-tested.
5. **Write failures are tolerated.** Given `localStorage` throws on write (quota or private mode), when `update(fn)` is called, the error is caught, logged with `console.error('[ftl]', …)`, and play continues on in-memory state.
6. **Preview copies the live save (read-only on the live key).** Given the Preview channel has no save of its own, when it boots on a device that has a live save, it copies the live save into `ftl:next:save` without ever writing the live key.
7. **Persistent storage requested once.** Given the first press of Play, when `navigator.storage.persist` exists, it is requested once (best effort, failure ignored).
8. **Tests.** `test/save.test.js` and `test/storage.test.js` (fake localStorage) cover normalize, unknown-field preservation, read-only on corrupt/newer data (fixtures `v1-empty.json`, `v1-typical.json`, `corrupt.txt`, `v99-future.json`), backup-before-migrate, write-failure tolerance and preview copy.

## Tasks / Subtasks

- [x] Task 1: Pure save logic `js/logic/save.js` (AC: 1, 2, 3, 4, 8)
  - [x] Export `CURRENT_VERSION = 1`, `DEFAULT_PROFILE = 'pilot1'`, `TIMER_OPTIONS = [0, 10, 15, 20, 30]`.
  - [x] `defaultSave()` returns a fresh `{ v:1, stickers:{}, skills:[], settings:{timerMin:0}, copilotName:null, lock:{landed:false,at:null}, profile:'pilot1' }` (new object each call, never a shared constant).
  - [x] `parseSave(raw)` → `{ ok:true, data }` | `{ ok:false, reason:'missing'|'corrupt'|'newer' }`. `null`/`undefined` raw = `missing` (first run, NOT an error). JSON parse failure, non-object (array, string, number, `null` literal) or non-integer/<1 `v` = `corrupt`. `v > CURRENT_VERSION` = `newer`. A missing/invalid `v` is `corrupt`, never silently treated as v1.
  - [x] `normalize(data)` fills defaults for every v1 field **without dropping unknown top-level or nested unknown fields** (spread the input, then overwrite only the known fields with validated values). Rules: `stickers` = plain object of `id → count`; if the container isn't a plain object use `{}`, and drop entries whose count isn't a finite non-negative integer; `skills` = array (else `[]`); `settings.timerMin` must be in `TIMER_OPTIONS` else `0`, other unknown `settings` keys preserved; `copilotName` string or `null` (never `undefined`, never a missing key); `lock.landed` boolean (default false), `lock.at` string or `null`; `profile` string default `'pilot1'`; `v` set to `CURRENT_VERSION`.
  - [x] `normalize` must be idempotent (`normalize(normalize(x))` deep-equals `normalize(x)`) and must not mutate its input.
  - [x] `migrate(data, from, migrations = MIGRATIONS, target = CURRENT_VERSION)` applies `migrations[n](data)` for n = from … target-1 in order, each pure (returns a new object, sets `v: n+1`). `MIGRATIONS` is `{}` today (v1 is the first version). The `migrations`/`target` parameters exist so tests can exercise a fake v0→v1 migration without a real old schema.
  - [x] Pure module: no `window`, `document`, `localStorage`, `Date.now()`, `Math.random()`; imports nothing impure.
- [x] Task 2: `js/platform/channel.js` (AC: 1, 6)
  - [x] `channelFromPath(pathname)` → `'next'` if `pathname` contains the path segment `/next/`, else `'live'` (D3: `pathname.includes('/next/')`). Pure helper exported for tests; `getChannel()` calls it once with `location.pathname` and memoizes.
  - [x] Guard the browser read: `typeof location === 'undefined'` → `'live'`.
  - [x] Also export `saveKey(channel)` → `ftl:<channel>:save` and `backupKey(channel, v)` → `ftl:<channel>:backup:v<v>` so key names live in exactly one place.
- [x] Task 3: `js/platform/storage.js` store (AC: 1–7)
  - [x] Export `createStore({ storage, channel, migrations, currentVersion, onError })` (all injectable: tests pass a fake `localStorage`; defaults: `globalThis.localStorage`, `getChannel()`, the real `MIGRATIONS`/`CURRENT_VERSION`). Importing the module in Node must have **no side effects** and must not touch `window`/`localStorage` at import time.
  - [x] Also export a shared lazy instance for the app: `getStore()` (creates once, calls `load()` once). `js/main.js` uses only this.
  - [x] API: `load()`, `get()` (returns a **deep-frozen** snapshot of the in-memory data), `update(fn)`, `isReadOnly()`. Optionally `status()` → `{ readOnly, reason, channel }` for the future Grown-up footer (Epic 2/1.5); keep it tiny.
  - [x] `load()`: reading `storage.getItem` can itself throw (e.g. Safari with blocked storage): catch → log → treat as **read-only with in-memory defaults** (never write). Then: `missing` → defaults (writable, key not created until first `update`); `corrupt` / `newer` → read-only, in-memory = `defaultSave()` so play works, key untouched; older `v` → backup, migrate, normalize, write; current `v` → `normalize`.
  - [x] **Backup before migrate:** write the raw string to `backupKey(channel, oldV)` first; if that write fails, do NOT migrate and do NOT overwrite: go read-only (in-memory = normalized best effort copy of the old data is acceptable but never persisted). Do not overwrite an existing backup with a different raw string for the same `v` (keep the first; it is the earliest pristine copy).
  - [x] `update(fn)`: if read-only → run `fn` on a structured clone so in-memory state still changes for the session, **skip the write** (AC "Read-only: Sticker still shows for the rest of the Session", Story 1.3 relies on this). Otherwise `structuredClone(current)` → `fn(draft)` (ignore the return value; fn mutates) → `normalize(draft)` → set in-memory → `storage.setItem(key, JSON.stringify(...))` in try/catch. On write failure: `console.error('[ftl]', 'save write failed', err)`, keep the in-memory state, keep playing. If `fn` throws: log, leave state unchanged, do not write, do not rethrow into the game loop.
  - [x] `structuredClone` exists in iOS Safari 15.4+. The family iPad must be checked: if older, fall back to `JSON.parse(JSON.stringify(x))` (data is plain JSON). Use the JSON round-trip everywhere to avoid the compatibility question; it is the simpler, safe choice for this data.
  - [x] **Preview copy (D3):** on `load()` when `channel === 'next'` and `storage.getItem(saveKey('next')) === null`, read `saveKey('live')` (read only: no `setItem`/`removeItem` on any live key, ever) and if present, copy the **raw string** to `saveKey('next')` before parsing, then proceed through the normal load path (so a corrupt/newer live save makes Preview read-only exactly like Live would). Never copy live backup keys. Never copy when Preview already has its own key, even if that key is corrupt.
  - [x] **Persist request:** export `requestPersist()` (once per page load; guarded by a module flag; `navigator.storage?.persist` presence check; `await`/`.catch` ignoring failure; `console.info('[ftl]', 'storage persisted:', result)`). Never throws. Returns the promise (or `undefined`).
  - [x] Keep `unknown fields preserved`: the in-memory object is the normalized *superset* (known + unknown), and that exact object is what gets written.
- [x] Task 4: Fixtures and tests (AC: 8)
  - [x] `test/fixtures/saves/`: `v1-empty.json` (exactly the defaults), `v1-typical.json` (a handful of stickers incl. a ×2, a few skill tuples, `timerMin:15`, `copilotName:"Captain Feathers"`, `lock.landed:true`), `corrupt.txt` (truncated JSON, e.g. `{"v":1,"stickers":{"trex":`), `v99-future.json` (`v:99` plus an unknown field `"futureThing":{…}` and a reshaped field). Fixtures hold **no real child data** (NFR5).
  - [x] `test/helpers/seeded.js` (copy the `seeded()` LCG from `test/missions.test.js`; do NOT import from or edit that file) and `test/helpers/fake-storage.js` (a Map-backed `localStorage` stand-in with `getItem/setItem/removeItem`, a call log to assert "no writes", and switches to throw on `setItem` and/or `getItem`). `test/helpers/` is not matched by `test/*.test.js`.
  - [x] `test/save.test.js`: defaults shape; `parseSave` for missing/empty/corrupt/array/`null`/newer/ok; `normalize` fills defaults, repairs wrong-typed containers, keeps unknown fields at top level and inside `settings`, is idempotent, doesn't mutate input, invalid `timerMin` → 0, no key ever `undefined`; `migrate` with an injected fake `{0: d => ({...d, v:1, newField:'x'})}` from 0 → 1 and a 2-step chain, purity (input untouched).
  - [x] `test/storage.test.js` (fake storage): first run (no key) → defaults, nothing written until `update`; update writes a normalized JSON string under the right key, `get()` is frozen (assignment throws in strict mode / `Object.isFrozen`), unknown fields round-trip; corrupt fixture → `isReadOnly()`, `update()` changes in-memory but `setItem` call count stays 0 and the corrupt string is byte-identical afterwards; `v99` fixture same; older-version path with injected migration: backup key holds the exact raw string **before** the new save is written (assert order via the call log), migrated data written; backup write failure → no overwrite, read-only; `setItem` throwing → `update` doesn't throw, `console.error` called (stub it), in-memory still updated; `getItem` throwing → read-only, no throw; Preview copies the live raw string when no own key, never calls `setItem`/`removeItem` with a `live` key, doesn't copy when its own key exists (even corrupt), no live save → defaults; channel isolation (`next` store never reads/writes `ftl:live:*` except the one read; `live` store never touches `ftl:next:*`); `channelFromPath` cases (`/flyingtolearn/`, `/flyingtolearn/next/`, `/flyingtolearn/next/index.html`, `/` , and a path like `/flyingtolearn/nextgen/` → `live`).
  - [x] `requestPersist`: with a stubbed `globalThis.navigator` having `storage.persist` → called exactly once across two calls; absent `navigator.storage` → no throw; `persist` rejecting → no throw. Restore globals after each test.
- [x] Task 5: Wire into `js/main.js` with minimal change (AC: 1, 7)
  - [x] `import { getStore, requestPersist } from './platform/storage.js'`. Create the store at the top of module init (`const store = getStore();`) so the save is loaded/migrated at boot. **No gameplay, UI, sticker or sound change in this story**: the existing in-memory `stickers` array/shelf (`main.js:77`, `:359`, `:380`) stays exactly as is (Story 1.3 migrates it to the store). The store is created but not yet used for gameplay.
  - [x] In `begin()` (`main.js:870`), after the existing `unlockAudio()` try/catch and **without awaiting before anything that must stay inside the gesture**, call `requestPersist()` once. It must not delay `$('start').hidden = true`, `sfx.sparkle()` or `preloadVoice()`; it is fire-and-forget.
  - [x] Wrap the boot call so a throwing store can never stop the game from starting (`try { store = getStore() } catch (e) { console.error('[ftl]', 'store init failed', e) }`; `getStore()` is already defensive, this is belt-and-braces).
  - [x] Do not touch the start-screen controls or key handling (Story 1.3 owns that).
- [ ] Task 6: Verify (AC: all)
  - [x] `npm test` green; `git diff --stat test/missions.test.js js/missions.js js/lines.js` is empty.
  - [ ] (pending: Matt to confirm on `npm start` or the Preview playtest) Serve (`npm start`) and open `http://127.0.0.1:4173`: game starts and plays exactly as before; in DevTools confirm no `ftl:*` key is written during normal play yet (the store only writes on `update`, nothing calls it in this story), and no console errors. Optionally, in the console, import the module and call `update` once on a throwaway profile to see `ftl:live:save` appear, then delete it.
  - [x] `grep -rn "localStorage" js/` shows hits **only** in `js/platform/storage.js`.
  - [x] `CHANGELOG.md`: add a bullet under the in-progress `## r1:` entry (what changed: saved-data store; what to watch for: nothing visible yet). Do not change the heading.

### Review Findings

- [x] [Review][Patch] Lossy same-version repair has no backup: when `normalize` changes a known field of a current-version save, write the raw string once to `ftl:<channel>:backup:repair` (only if empty) before the first write; key name via `channel.js` (decided: Matt, option b) [js/platform/storage.js:78]
- [x] [Review][Defer] Two tabs/windows overwrite each other (last writer wins): each store loads once and `update()` writes its whole in-memory copy, so Stickers earned in another open tab are lost [js/platform/storage.js:91-109] — deferred: Nothing writes to the save yet and Story 1.3 is where Sticker writes start; we can decide how to merge them there.
- [x] [Review][Patch] `normalize` stamps hardcoded `CURRENT_VERSION`, ignoring the store's injected `currentVersion`; the migrated save is written as `v:1` after a 1→2 migration and would re-migrate every boot; test never asserts `v` [js/logic/save.js:74, js/platform/storage.js:69]
- [x] [Review][Patch] `globalThis.localStorage` getter can throw `SecurityError` outside any try, so `createStore`/`getStore` throw (and keep throwing on every later `getStore()`); should fall into read-only `unreadable` [js/platform/storage.js:25]
- [x] [Review][Patch] `migrate` does not validate step results; a step returning `undefined`/non-object (or wrong `v`) makes `normalize` write defaults over the live save. Also pass a clone so a step that mutates then throws can't corrupt the fallback data [js/logic/save.js:98-105]
- [x] [Review][Patch] Sticker id `__proto__` is silently dropped by plain-object assignment in `normalize` (use `Object.fromEntries`/define property) [js/logic/save.js:64-68]
- [x] [Review][Patch] Missing tests: written `v` after migration; migration step that throws; backup OK but main write fails; Preview copy `setItem` fails; `localStorage` getter throws in `createStore`; `next` store reads `ftl:live:save` exactly once and never reads live backups [test/storage.test.js]
- [x] [Review][Patch] CHANGELOG bullet sits after "What to watch for" instead of under "What changed" [CHANGELOG.md:11]
- [x] [Review][Patch] Task 6 manual browser check is ticked `[x]` but Completion Notes say it was not done; untick until verified [_bmad-output/implementation-artifacts/1-2-saved-data-that-is-never-lost.md:64]
- [x] [Review][Defer] Save write failures are not surfaced in `status()` (memory and disk silently drift) [js/platform/storage.js:104-108] — deferred, belongs with the Grown-up Area notice story
- [x] [Review][Defer] Backup keys are never pruned and use quota, making later quota failures (→ read-only migration) more likely [js/platform/storage.js:68] — deferred, no real migrations exist yet

## Dev Notes

### Scope and what this story is NOT
- **Foundation only; the Pilot sees no change.** Stickers still live in the in-memory array until Story 1.3. Skill Records are written in Story 1.4. No `sw.js`, `precache.json`, manifest or CSP (Story 1.5). No Grown-up Area / footer UI (Epic 2; the store just exposes `isReadOnly()`/`status()` for it). No Gate, Session timer, or lock logic. `lock`, `settings`, `copilotName`, `skills` only need correct defaults/normalization here.
- No new runtime/dev dependency, no build step, no network. Pure ES modules, `node:test`.
- This is the first story landing on `next` (not `main`). Work on a feature branch, merge to `next`; never commit to `main`. Commit/push only when Matt asks. Commit prefix `feat:`/`test:` lowercase.

### Current state of existing code (verified)
- `js/main.js` (934 lines) has **no** `localStorage` use at all. Stickers are an in-memory array (`stickers`, line 77; pushed at ~359; rendered to `#shelf` at ~380) from the constant `STICKERS` emoji list. Leave it alone.
- Start flow: `begin()` (line ~870) → `unlockAudio()` (synchronous, must stay inside the tap/key gesture) → hide `#start` → `sfx.sparkle()` → `Promise.race([preloadVoice(), wait(3)])` → intro lines → `showPicker()`. Today any tap or key on the start screen starts the game (`$('start')` click handler, `keydown` when `!started`). **Do not change this**; Story 1.3 restructures it.
- Existing console usage is `console.warn(e)` in `begin()`. New code uses the `[ftl]` prefixed `console.error`/`console.info` convention; no `console.log`.
- `js/logic/`, `js/platform/`, `js/content/`, `test/helpers/`, `test/fixtures/` do not exist yet; create them. The only existing test is `test/missions.test.js` (frozen; its `seeded()` LCG must be **copied** into `test/helpers/seeded.js`).
- `package.json`: `"type":"module"`, `npm test` = `node --test test/*.test.js` (glob required on Node 25). Zero dependencies.
- Branches: `main` and `next` exist locally and on origin; Story 1.1 pipeline is live. A red test on either branch blocks the Pages deploy, so keep the suite green.

### Architecture guardrails (must follow)
- **D1:** `localStorage`, one JSON record per channel; keys `ftl:<channel>:save` and `ftl:<channel>:backup:v<N>`. All access only via `js/platform/storage.js`.
- **D2:** schema v1 exactly as in AC 1. Additive changes never bump `v` (defaults in `normalize()`); unknown fields always preserved on write (rollback safety); reshaping bumps `v` with a pure `migrations[N]` + test; raw string backed up first. Unreadable/newer → read-only; write failures caught. Writes happen at events (Round end, Sticker award, setting change, landing), never per frame, so `update()` should be cheap but need not be debounced.
- **D3:** channel from the path, once, in `channel.js`; Preview copies the live save only when it has none, reading the live key only.
- **Naming:** JSON fields camelCase; absent = `null`, never `undefined`, never a missing key after `normalize()`; days `'YYYY-MM-DD'` local, instants ISO strings; ids in saved data are never renamed. Files kebab-case, named exports only, `UPPER_SNAKE` constants, JSDoc typedef `SaveData`.
- **`js/logic/` purity:** no `window`, `document`, `localStorage`, `Date.now()` or `Math.random` calls. `js/platform/` is the only place for failing browser APIs. Logic imports nothing from platform/ui/engine/audio.
- **Store API contract:** `store.get()` returns a frozen snapshot; `store.update(fn)` hands `fn` a clone to mutate, then normalizes and writes (unless read-only). No other write path exists.
- **Anti-patterns to avoid:** `localStorage.setItem` outside storage.js; resetting a save to "recover" from a parse error; overwriting the key when read-only; `Math.random()`/`Date.now()` in logic; editing `test/missions.test.js`.
- **Nothing throws at the Pilot:** every storage call is wrapped; a broken store degrades to in-memory play.

### Edge cases the dev must handle (easy to miss)
- `getItem` may throw on iOS with storage blocked; `setItem` may throw `QuotaExceededError`/`SecurityError` in private mode. Both are caught. A throw on **read** means we cannot know what is on disk, so be read-only (never write blind over unknown data).
- `JSON.parse` of valid JSON that isn't an object (`"null"`, `"[]"`, `"5"`) is `corrupt`, not defaults. Do not "heal" it.
- `v` present but not an integer, `0`, or negative → corrupt/read-only (do not guess).
- First run: no key. The key is created lazily on the first `update`, not at boot, so a never-played Preview doesn't create a save.
- Preview copy when the live string exists but is corrupt/newer: copy it raw (Preview then goes read-only, mirroring Live). Matt must see realistically shaped data.
- A migrated save is written back only after the backup write succeeded; never leave the user with neither.
- Read-only `update(fn)` still mutates in-memory state so Story 1.3's "sticker shows for the rest of the Session" works. `get()` reflects it.
- `get()` must return frozen data: deep-freeze a fresh copy (or deep-freeze the held object and replace it on every update). Callers must not be able to corrupt the held state by mutating what they were given; `update(fn)`'s draft is a separate clone.
- Fake-storage tests must assert **byte-identical** untouched key and **zero** `setItem`/`removeItem` calls in read-only mode.

### Testing standards
- `node:test` + `node:assert/strict`; no mock libraries (hand-written fake storage; stub `console.error`/`console.info` by temporary reassignment and restore). Flat `test/<module>.test.js`; shared bits in `test/helpers/`, data in `test/fixtures/saves/`. Pass `rng`/time explicitly (the store itself needs neither). Saved-data tests are mandatory for any schema touch (project rule).
- `npm test` must stay green with `test/missions.test.js` byte-for-byte unchanged.

### Project Structure Notes
New files (matching the architecture tree): `js/logic/save.js`, `js/platform/channel.js`, `js/platform/storage.js`, `test/save.test.js`, `test/storage.test.js`, `test/helpers/seeded.js`, `test/helpers/fake-storage.js`, `test/fixtures/saves/{v1-empty.json,v1-typical.json,corrupt.txt,v99-future.json}`. Edited: `js/main.js` (boot + `requestPersist()` only), `CHANGELOG.md` (bullet). Do **not** add these to `precache.json` yet (it does not exist until Story 1.5, which must include them; note for 1.5: the new `js/logic/save.js`, `js/platform/*.js` files ship and need precaching). The CI `rsync` denylist already ships `js/` as is, so no workflow change is needed.

### Previous story intelligence (1.1)
- 1.1 was infrastructure only (workflow, dependabot, CHANGELOG, README). Reusable facts: Node 25 locally vs LTS in CI (use only `node:test`/`node:assert/strict`, which are fine on both); the `npm test` glob is required; CI runs `npm test` on **both** `main` and `next`, and a red test on either blocks deploys, so don't push a half-finished test file to `next`.
- Code review of 1.1 produced hardening rather than redesign; review culture here is thorough, so expect scrutiny of edge cases (read errors, partial failures). Deferred items from 1.1 relevant here: none are blocking; the SW scope/cache-name concern is for Story 1.5. A noted ordering gotcha is that `sed -i` stamping is GNU-only, irrelevant to this story.
- `CHANGELOG.md` heading format must stay exactly `## r<N>: <title>` (1.5's drift test depends on it). Add bullets only.

### Git intelligence
Recent commits: `ci: harden pages workflow from code review (story 1.1)`, `docs: story 1.1 ready for review`, `ci: test-gated Pages deploy…`, `docs: implementation readiness review…`, `docs: architecture, epics and project context…`. Conventions: lowercase conventional prefixes (`feat:`, `fix:`, `docs:`, `ci:`, `test:`), short imperative summaries; no code changes under `js/` since the prototype commit, so the structure above is greenfield apart from `main.js`.

### Latest technical notes
- `navigator.storage.persist()` returns a Promise<boolean>; Safari supports it from 17 (home-screen web apps), and it may resolve `false` or not exist on the older family iPad. Best effort only, never gate anything on it. `structuredClone` needs iOS Safari 15.4+; use a JSON round-trip for cloning instead (data is plain JSON). `Object.freeze` deep-freeze needs a small recursive helper (no library). Use no syntax newer than what Safari of a few years ago supports (avoid top-level `await`, `Array.prototype.at` is OK from 15.4 but is best avoided, `Object.hasOwn` needs 15.4: use `Object.prototype.hasOwnProperty.call`).

### Project Context Reference
All rules in `_bmad-output/project-context.md` apply (no dependencies, pure logic modules, never edit `test/missions.test.js`, `[ftl]` logging, nothing identifying the child in the public repo, no `console.log`).

### References
- [Source: _bmad-output/planning-artifacts/epics.md#Story 1.2: Saved data that is never lost] — ACs
- [Source: _bmad-output/planning-artifacts/architecture.md#D1, #D2, #D3, #D4] — store, schema, channel isolation
- [Source: _bmad-output/planning-artifacts/architecture.md#Implementation Patterns & Consistency Rules] — naming, structure, store API, error handling, anti-patterns
- [Source: _bmad-output/planning-artifacts/architecture.md#Complete Project Directory Structure] — file locations
- [Source: _bmad-output/project-context.md#Testing Rules, #Development Workflow Rules] — fixtures, helpers, branch flow
- [Source: _bmad-output/implementation-artifacts/1-1-test-gated-deploy-with-a-preview-channel.md] — previous story learnings

## Dev Agent Record

### Agent Model Used

claude-sonnet-5-5

### Debug Log References

### Completion Notes List

- Implemented `js/logic/save.js` (pure), `js/platform/channel.js`, `js/platform/storage.js` (store, preview copy, `requestPersist`), wired into `js/main.js` (boot + fire-and-forget persist in `begin()`), CHANGELOG bullet added.
- Deviation: `parseSave(raw, currentVersion)` takes an optional injectable version so older-version/backup paths are testable (v0 is invalid by the corrupt rule, so tests use v1 -> v2 with injected migrations). Default behaviour is unchanged.
- Cloning uses JSON round-trip (no `structuredClone`), per Dev Notes.
- Tests: 36 pass (`npm test`), `test/missions.test.js`, `js/missions.js`, `js/lines.js` untouched; `localStorage` appears only in `js/platform/storage.js`.
- Not done: manual in-browser check of the running game (only confirmed the server serves the new modules with HTTP 200). Please eyeball `npm start` for no console errors and no `ftl:*` key during play.
- Work is on branch `feat/1-2-saved-data`, uncommitted.

### File List

- js/logic/save.js (new)
- js/platform/channel.js (new)
- js/platform/storage.js (new)
- js/main.js (modified)
- CHANGELOG.md (modified)
- test/save.test.js (new)
- test/storage.test.js (new)
- test/helpers/seeded.js (new)
- test/helpers/fake-storage.js (new)
- test/fixtures/saves/v1-empty.json, v1-typical.json, corrupt.txt, v99-future.json (new)
- _bmad-output/implementation-artifacts/sprint-status.yaml (modified)

### Change Log

- 2026-12-07: Implemented saved-data store, channel detection, persist request and tests (Story 1.2).
- 2026-12-08: Code review fixes: `normalize(data, version)` stamps the injected version; `migrate` clones input and validates each step; `__proto__` sticker ids kept; `localStorage` getter failure → read-only instead of throwing; one-time `ftl:<channel>:backup:repair` before a lossy same-version repair is written; 14 new tests (50 total).
