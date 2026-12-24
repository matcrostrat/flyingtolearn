---
baseline_commit: 69c83041fec0e36320c6b3651c5d458e14f4c3a5
---

# Story 2.3: The jet lands and Play stays locked

Status: review

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As the Pilot,
I want my flight to end with my Sticker and a happy landing,
so that stopping feels like part of the game, not like being cut off.

## Acceptance Criteria

1. **Mission finishes, then landing.** Given the Session Timer has expired while a Mission is in progress, when that Mission completes, then its Sticker reveal plays as normal, then the Co-pilot says the existing `refuel` line ("Our plane needs to land and refuel. Great flying today, pilot! See you next time!", clip already approved), the jet lands, and the Sticker Book opens with the Stickers earned this Session highlighted. The landing descent is canvas motion added alongside the plane code in `js/main.js` (`engine/` doesn't exist until Story 4.1, which moves it).
2. **Expiry in the picker or on the Sticker screen.** Given the Session Timer expires while the Pilot is in the Mission Picker or on the Sticker screen, when the next screen transition happens, then the landing sequence plays instead of starting another Mission.
3. **Leaving early after expiry.** Given the Pilot leaves a Mission early (🏠/Esc) after the timer has expired, when he returns to the picker, then the landing sequence plays (no Sticker for the abandoned Mission).
4. **Lock written first.** Given landing begins, when the landing line starts, then `lock = { landed: true, at: <ISO> }` is already written to the store, so closing the game mid-landing still reopens locked.
5. **Locked Play.** Given the game is locked, when it is opened (or reopened) and Play is tapped, then Play shows the Sticker Book instead of the Mission Picker, with a friendly spoken line, and the Grown-up Gate entry is still available.
6. **Gate unlocks.** Given the game is locked, when a Grown-up passes the Gate, then the lock is cleared and Play starts a new Session.
7. **Read-only store.** Given the store is read-only, when landing happens, then the game locks for the rest of the open Session (the lock can't persist, which is the accepted limitation) and the footer notes read-only.
8. **Lines and tests.** The landing reuses `refuel` (no duplicate line); the locked-Play line is a new entry in `js/lines.js`, generated with `npm run voice`; `test/session.test.js` covers `onMissionComplete` → `'land'` after expiry, landing from the picker, and lock set/clear.

## Tasks / Subtasks

- [x] **Task 0: Prerequisite and branch** (all ACs)
  - [x] **Story 2.2 must be implemented and merged into `next` first.** This story extends `js/logic/session.js` (`newSession`, `tick`, `visibleDt`, the `Session` typedef), `test/session.test.js`, the `session` variable / `timerMin()` in `main.js` and the Grown-up Area timer setting, all created by 2.2. As of 2026-12-11, 2.2 is `ready-for-dev` (not built). If `js/logic/session.js` doesn't exist, **stop and tell Matt**; don't build 2.2 inside this story.
  - [x] From `next` (with 2.2 merged), create `feat/2-3-landing-lock`. Don't commit unless Matt asks.
- [x] **Task 1: Extend the pure Session logic in `js/logic/session.js`** (AC: 1, 2, 3, 4, 6, 7, 8)
  - [x] Update the module header to mention landing and the lock helpers (still "pure, no clock, no DOM, no storage").
  - [x] `export function shouldLand(session)` → `true` only when `session` is an object, `session.timeUp === true` and `!session.landed`. `null`/`undefined` → `false`. (A Session from 2.2's `newSession` has no `landed` key; treat missing as `false`. Don't change `newSession`'s shape, so 2.2's tests stay valid.)
  - [x] `export function onMissionComplete(session)` → `shouldLand(session) ? 'land' : 'picker'`. This is the D6 contract name (architecture "State ownership").
  - [x] `export function markLanded(session)` → new object `{ ...session, landed: true }` (never mutate). Landing happens at most once per Session: after this, `shouldLand` is `false`.
  - [x] Lock helpers (pure; the caller supplies the time as an ISO string, because `js/logic/*` never calls `new Date()`):
    - `export function isLocked(lock)` → `!!lock && typeof lock === 'object' && lock.landed === true`.
    - `export function landedLock(lock, atIso)` → `{ ...(isPlainObj(lock) ? lock : {}), landed: true, at: typeof atIso === 'string' ? atIso : null }`.
    - `export function clearedLock(lock)` → `{ ...(isPlainObj(lock) ? lock : {}), landed: false, at: null }`.
    - Both **preserve unknown fields** inside `lock` (D2 rule: unknown fields round-trip) and never mutate the input.
  - [x] JSDoc: add `landed?: boolean` to the `Session` typedef, and `@typedef {{landed: boolean, at: string|null}} Lock` (same shape as `SaveData.lock` in `js/logic/save.js`).
- [x] **Task 2: Extend `test/session.test.js`** (AC: 8). Keep all 2.2 tests. `node:test` + `node:assert/strict`; no real time.
  - [x] **`onMissionComplete` → `'land'` after expiry:** `newSession(10)`, tick to 599 s → `'picker'`; tick to ≥ 600 s → `'land'`. `newSession(0)` ticked 10 hours → `'picker'`. `null`/`undefined` → `'picker'`.
  - [x] **At most once:** `markLanded(expired)` → `onMissionComplete` is `'picker'`, `shouldLand` `false`; `markLanded` doesn't mutate a frozen input; `timeUp` stays true after `markLanded` and further ticks.
  - [x] **Landing from the picker:** `shouldLand` is `false` before expiry and `true` after (this is what `showPicker`/`startMission`/`openBook` check), independent of any Mission having completed.
  - [x] **Lock set/clear:** `landedLock({ landed: false, at: null }, '2026-12-11T18:00:00.000Z')` → `{ landed: true, at: '2026-12-11T18:00:00.000Z' }`; `clearedLock` of that → `{ landed: false, at: null }`; unknown key (`{ landed: false, at: null, note: 'x' }`) survives both; inputs (frozen) not mutated; `landedLock(undefined, iso)` and `clearedLock(null)` work; non-string `at` → `null`.
  - [x] **`isLocked`:** `true` only for `landed === true`; `false` for `null`, `undefined`, `{}`, `{ landed: 'yes' }`, `{ landed: 1 }`.
  - [x] **Round-trip through the save:** `normalize({ ...defaultSave(), lock: landedLock(defaultSave().lock, iso) })` (import from `../js/logic/save.js`) keeps `lock.landed === true` and `lock.at === iso`; same for `clearedLock`. Guards against a lock shape that `normalize()` would silently reset.
- [x] **Task 3: Landing descent on the canvas (`js/main.js`, next to the plane code)** (AC: 1)
  - [x] Add `const LAND_SEC = 4;` and a landing state on the existing `plane` object: `plane.landing = null` (or `{ t: 0, fromY }` while landing). Add `landing: null` to the `plane` literal.
  - [x] In `update(dt)`, when `plane.landing` is set: `plane.landing.t += dt`; `p = Math.min(1, t / LAND_SEC)`, eased (e.g. `e = 1 - (1 - p) ** 3`, or `1 - Math.pow(1 - p, 3)` for old Safari safety; `**` is fine too); target `groundY = H * 0.93 - planeSize() * 0.3` (sits on the grass drawn at ~`H * 0.95`); `newY = fromY + (groundY - fromY) * e`; set `plane.vy = (newY - plane.y) / dt` when `dt > 0` (keeps the existing tilt math meaningful, slight nose-down while descending, level at touchdown); `plane.y = newY`. **Skip** `steerIntent`, the cloud pull and `softBounds` while landing (the ground is below `maxY = H * 0.86`, so `softBounds` would bounce it back up, and `sfx.boing()` must not play). Ease the world to a stop: `scrollTarget = Math.max(0, 1 - p)` (existing `scrollFactor` easing smooths it). Contrail, particles and floaters keep updating as now.
  - [x] Recompute `groundY` from `H` every frame (so `resize`/`rescaleWorld` stay correct). In `rescaleWorld(sx, sy)` also scale `plane.landing.fromY` when landing.
  - [x] In `drawPlane()`: scale the bob by `(1 - e)` while landing so the jet sits still on the ground at the end; optionally shrink the afterburner flame with it. Keep it the same navy-and-gold jet (NFR9). No new art, no text.
  - [x] `function landingDone()` → a Promise resolving when `plane.landing.t >= LAND_SEC` (resolve from `update`, or poll with a small `wait`). Must be `guard()`ed by the caller.
  - [x] `function resetFlight()` → `plane.landing = null; plane.y = (bounds().minY + bounds().maxY) / 2; plane.vy = 0; scrollTarget = 1;` (the start screen shows the jet flying again behind the overlay, as at boot).
  - [x] Performance: no per-frame allocations beyond what exists (no new arrays/objects per frame), no DOM writes per frame.
- [x] **Task 4: Landing sequence and routing in `js/main.js`** (AC: 1, 2, 3, 4, 7)
  - [x] Imports: add `shouldLand, onMissionComplete, markLanded, isLocked, landedLock, clearedLock` to the `./logic/session.js` import.
  - [x] Lock accessors (copy the `localOwned` fallback pattern): `let localLock = false;` and `const locked = () => (store ? isLocked(store.get().lock) : localLock);`.
  - [x] `function writeLock()`: `const at = new Date().toISOString(); if (store) store.update((d) => { d.lock = landedLock(d.lock, at); }); else localLock = true;`. In **read-only** mode `store.update` changes memory only, so `locked()` is `true` for the rest of this open and nothing is written (AC 7). Nothing throws (store already catches).
  - [x] `let landedThisOpen = false;` (set `true` in `land()`; used by `canApplyUpdate`, see below).
  - [x] `async function land()`:
    1. `abortMission();` (bumps `missionId`, stops voice, clears clouds/objects; any pending sticker-screen `wait(6)` then throws `ABORT`, as today).
    2. `session = markLanded(session); landedThisOpen = true;`
    3. **`writeLock();` before anything is spoken or animated** (AC 4, D6).
    4. `$('hud').hidden = true; show(null);` (hides picker/sticker/book overlays; the bubble shows the line text as usual).
    5. `plane.landing = { t: 0, fromY: plane.y };`
    6. `try { await guard(Promise.all([say('refuel'), landingDone()])); } catch (e) { if (e !== ABORT) console.error('[ftl]', 'landing', e); return; }`. `say()` always resolves (speech fallback + reading-time floor if the clip is missing).
    7. `openLandedBook();`
  - [x] `function openLandedBook()`: like `openBook()` but `bookFrom = 'landed'`, `renderStickerBook($('book-grid'), bookSlots(owned(), STICKERS), { highlight: new Set(stickers) })` (`stickers` = ids earned since this Session's Play, see Task 6), `show('sticker-book')`, `bookReadyAt = performance.now() + 1500` (so a stray tap doesn't close it before he sees it). **No extra line** here: `refuel` just said goodbye; the `sticker_book` line ("Let's fly and get more!") would contradict it.
  - [x] `closeBook()`: add a `bookFrom === 'landed'` branch → `endSession()`.
  - [x] `function endSession()`: `session = null; started = false; resetFlight(); show('start');` Now the start screen is up, locked: ▶ shows the locked Sticker Book (Task 5) and ⚙️ works (`openGate()` requires `!started`).
  - [x] **Mission complete (AC 1):** in `completeMission`, replace the final `showPicker()` (after `guard(wait(6))`) with `afterSticker()`; `leaveSticker()` also calls `afterSticker()` instead of `showPicker()`. `function afterSticker() { if (onMissionComplete(session) === 'land') land(); else showPicker(); }` The reveal (`fanfare`, confetti, `complete_1`, `complete_count|sort`, ▶) is unchanged.
  - [x] **Return to picker after expiry (AC 2, 3):** at the top of `showPicker()`: `if (shouldLand(session)) { land(); return; }`. This covers 🏠, Esc mid-Mission, the sticker screen (via `afterSticker`), the end of the intro and closing the Sticker Book back to the picker. The abandoned Mission awards nothing (abort path is unchanged; `land()` aborts it).
  - [x] **Transitions out of the picker (AC 2):** at the top of `startMission(kind)`: `if (shouldLand(session)) { land(); return; }` (covers card taps and keys 1/2/Enter). In `openBook()` when opened from the picker (`started && !$('picker').hidden`): `if (shouldLand(session)) { land(); return; }` (landing ends in the Sticker Book anyway).
  - [x] `land()` must be re-entrancy safe: `markLanded` makes `shouldLand` false immediately, so a second tap during landing can't start another landing. During landing no overlay is visible and `$('hud')` is hidden, so the existing `keydown` routing does nothing (verify: Esc needs `!$('hud').hidden`; picker/sticker branches need those overlays visible).
  - [x] **SW updates (D9, FR-17):** extend `canApplyUpdate` to `() => !started && !landedThisOpen && …existing conditions…`. After landing `started` is `false` again; without this a waiting update could reload the page on the locked start screen. That's harmless with a normal store (the lock is saved), but on a read-only/failed store the reload would drop the in-memory lock (AC 7). The update applies at the next real start, as FR-17 intends.
- [ ] **Task 5: Locked start screen and Play (`js/main.js`, `js/lines.js`)** (AC: 5)
  - [x] `begin()`: right after `if (started) return;`, add `if (locked()) { openBook(); return; }`. Don't set `started`, don't create a Session, don't play `hello_*`. `openBook()` calls `primeAudio()` synchronously first, so the iOS unlock rule holds (nothing async before it). The ▶ button, a tap on empty start space, Enter and Space all go through `begin()`, so all of them show the book when locked.
  - [x] `openBook()`: choose the line `locked() ? 'locked_play' : (slots.some(...) ? 'sticker_book' : 'sticker_book_empty')`. So 📒/B on the locked start screen also uses the locked line. Closing returns to the start screen (`bookFrom === 'start'`), where ⚙️ is still available.
  - [x] `js/lines.js`: add **one** new line to `LINES` (don't touch existing ids or exports): `locked_play: "Our plane is resting after a great flight. Here are your stickers! We can fly again when a grown-up says it's time."` (proposed text; Matt may change it, see Questions). The prefix `locked_` matches no other id (`pick()` safety).
  - [ ] Voice: the agent **can't approve audio**. Run `npm run voice` only if `.env.local` has a key and Matt asked; otherwise leave it to Matt (`npm run voice` regenerates only new/changed lines and updates `audio/manifest.json`). Until the clip exists, `say('locked_play')` uses the speech fallback, which is fine for local checks. When `audio/locked_play.mp3` is added: `npm run precache` (else `test/release.test.js` fails), and commit the MP3 + manifest only after Matt approves by ear.
- [x] **Task 6: Gate unlock and new Session (`js/main.js`, `js/ui/grownup.js`)** (AC: 6, 7)
  - [x] `onGatePass()`: `const wasLocked = locked(); if (wasLocked) { if (store) store.update((d) => { d.lock = clearedLock(d.lock); }); else localLock = false; } openGrownup({ justUnlocked: wasLocked });`. Write only when it was locked (no write on every Gate pass). Keep this the single pass path.
  - [x] `openGrownup(opts = {})` passes `justUnlocked` into the view; `renderGrownup` shows a `.grownup-note` at the top of the footer when `view.justUnlocked`: "Play was locked after the last landing. It's unlocked now: the next Play starts a new Session." Keep the async `readDiagnostics` re-render passing the same flag (it re-calls `grownupView()`; merge `justUnlocked` in). Update the `renderGrownup` JSDoc view list.
  - [x] Read-only/failed store: the existing footer note already says saved data is read-only / not saving (AC 7 "footer notes read-only"). Add no extra lock row.
  - [x] **New Session at Play:** after unlock the Grown-up closes the Area → start screen → Play → `begin()` runs normally (`started = true`, `session = newSession(timerMin())`, intro). In `begin()` where 2.2 creates the Session, also reset the per-Session sticker list: `stickers.length = 0;` (`stickers` is a module `const` array used for the picker shelf and now the landing highlight). Before this story `begin()` ran once per page load, so this changes nothing for the first Session.
  - [x] A Session timer that persists across close/reopen is still deferred (architecture "Deferred"); `session` stays in memory only.
- [x] **Task 7: Highlight style (`css/style.css`)** (AC: 1)
  - [x] `renderStickerBook` already adds class `new` to highlighted owned cells, but `.book-cell.new` has **no CSS yet**. In the Sticker Book block add a clear, gentle highlight, e.g. `box-shadow: 0 0 0 5px #f7c641, 0 4px 0 rgba(31, 59, 87, 0.15);` (the jet's gold) plus a soft pulse `@keyframes book-new { 0%,100% { transform: scale(1); } 50% { transform: scale(1.08); } }` with `animation: book-new 1.6s ease-in-out infinite;`. No flashing, nothing scary. Keep it inside the existing landscape/portrait sizing (no size change that breaks the grid).
- [x] **Task 8: Release bookkeeping** (AC: all)
  - [x] `CHANGELOG.md`: add a bullet to the existing `## r2: Time to land (in progress)` entry (don't rename the heading; `RELEASE` stays `'r2'`): "Landing: when the Session Timer runs out, the current Mission finishes and its Sticker is shown, then the Co-pilot says it's time to land and refuel, the jet lands, and the Sticker Book opens with this Session's Stickers highlighted. Play then stays locked (also after closing and reopening): ▶ shows the Sticker Book with a friendly line. Passing the Grown-up Gate unlocks it; the next Play starts a new Session." Extend "What to watch for": "Does he accept the landing happily? Does the locked game stay locked after closing and reopening the home-screen app?"
  - [x] `README.md` "## Grown-up Area": one or two sentences on landing and the lock (Gate pass unlocks; read-only storage locks only until the game is closed). "## Files": update the `js/logic/session.js` line to "Session timer, landing decision and lock helpers (pure, unit-tested)".
  - [x] `precache.json`: no new JS file in this story; run `npm run precache` anyway (and again if `audio/locked_play.mp3` is added) so drift tests stay green.
  - [x] `npm test` green (2.2's total + the new session tests). `test/missions.test.js` untouched.
- [ ] **Task 9: Manual check (Matt)** (AC: 1–7). Tick only what was actually run. Tip: to avoid waiting 10 minutes locally, temporarily make `newSession` treat minutes as seconds in an **uncommitted** working-tree edit (or just wait 10 minutes). Don't ship a debug hook.
  - [ ] Timer 10, play a Mission past the limit → the Mission finishes, Sticker reveal plays, then `refuel`, the jet descends and stops on the grass, the Sticker Book opens with this Session's Stickers highlighted; tap → start screen.
  - [ ] Expire while on the picker → tapping a card (or 1/2) lands instead of starting a Mission. Expire on the Sticker screen → ▶/any key lands. Expire mid-Mission then 🏠/Esc → lands, no Sticker for that Mission.
  - [ ] Locked: ▶ / Enter / tap shows the Sticker Book with the locked line; 📒/B also; ⚙️ → Gate still works. Reload the page (and, on the iPad, swipe the app away and reopen) → still locked. Close the tab during the `refuel` line → reopen → locked.
  - [ ] Gate pass when locked → Area shows the "unlocked" note; close → Play → intro + picker, a fresh Session with the saved limit.
  - [ ] Timer Off → no landing ever. Dev tools: `localStorage['ftl:live:save']` shows `"lock":{"landed":true,"at":"…"}` after landing and `{"landed":false,"at":null}` after the Gate.
  - [ ] Read-only (e.g. put a `v: 99` save in the key): landing locks for this open; reload → not locked; footer says read-only.
  - [ ] Preview (`/flyingtolearn/next/`) on the iPad with a short timer: same checks; landing animation smooth.

## Dev Notes

### Scope and what this story is NOT
- **Not** a persisted Session timer (deferred post-MVP). **Not** a `ui/landing.js` / `ui/start.js` split: the epic says the descent lives next to the plane code in `main.js` until Story 4.1; the landing has no DOM of its own (canvas + existing bubble + existing Sticker Book), so a `ui/landing.js` would be empty. Note this variance from the architecture tree (it lists `ui/landing.js`, `ui/start.js`); don't create empty modules.
- **No saved-data schema change.** `lock: { landed, at }` already exists in schema v1 (`js/logic/save.js` `defaultSave()` / `normalize()` coerce `landed` to boolean and `at` to string|null, and keep unknown keys). No `v` bump, no migration, no new fixture.
- **No change to Missions, the Round flow, Skill Records, Sticker awarding, the Gate's look/behaviour** (only `onGatePass` gains the unlock), or `js/missions.js` / `test/missions.test.js`.
- **No countdown, warning or "time's almost up"** anywhere (FR-11). The only signal is the landing itself.
- **One new voice line** (`locked_play`). `refuel` is reused as-is (clip exists: `audio/refuel.mp3`).

### Current state of the files being touched (verified 2026-12-11 on `next` @ `fb0ef3f`, before 2.2)
Line numbers shift once 2.2 lands (~30 lines added to `main.js`); find by name.
- **`js/main.js` (1127 lines before 2.2):**
  - `plane` object `:80` (`{ x, y, vy, autopilotY, lastBoing }`); `scrollTarget`/`scrollFactor` `:82–83`; `stickers` array `:111` (ids earned this page load, drives the picker `#shelf`).
  - `show(id)` `:142` toggles `start, picker, sticker, sticker-book, gate, grownup`; `show(null)` hides all.
  - `guard`/`ABORT`/`abortMission` `:148–172`; `startMission(kind)` `:174` (aborts, hides overlays, shows HUD, runs, then `completeMission`).
  - `completeMission(kind)` `:394`: fanfare, `award()`, `store.update` Sticker, `stickers.push(id)`, `show('sticker')`, `complete_1` + `complete_count|sort`, ▶, `guard(wait(6))`, `showPicker()`. `leaveSticker()` `:419` → `showPicker()` after `stickerReadyAt`.
  - `showPicker()` `:423`: `abortMission()`, hide HUD, render shelf, `show('picker')`, `say('pick_mission')`.
  - `rescaleWorld` `:452`; `update(dt)` `:472` (steering via `steerIntent`, autopilot, cloud pull, `softBounds` with `sfx.boing`, contrail, column, sort, particles); `drawGround` `:612` (grass at ~`H*0.95`); `drawPlane` `:710` (bob `sin(time*2.5)*3`, tilt from `vy`).
  - `frame(now)` `:900` (2.2 adds Session ticking here).
  - `openBook`/`closeBook` `:937–955` (`bookFrom` `'start'|'picker'`, `bookReadyAt`, stop voice + hide bubble on close).
  - Gate/Area `:958–1022`: `openGate()` returns if `started || $('start').hidden`; `onGatePass()` `:983` = single pass path → `openGrownup()`; `grownupView()`; `openGrownup()` renders footer + async `readDiagnostics` re-render if still visible.
  - `begin()` `:1024`: `started = true; primeAudio(); requestPersist(); …intro…; showPicker()` (2.2 adds `session = newSession(timerMin())` after `primeAudio()`).
  - `keydown` `:1077`: Gate/Area first (Escape only) → Sticker Book (any key closes) → `!started` (Enter/Space → `begin`/book/gate, B → book) → picker / sticker / Esc-with-HUD.
  - `registerServiceWorker({ canApplyUpdate })` last line.
- **`js/ui/sticker-book.js`:** `renderStickerBook(gridEl, slots, { highlight })` already supports a `Set` of ids → class `new`. Reuse it; no change needed.
- **`js/ui/grownup.js`:** `renderGrownup(el, view)` with `note()`/`row()` helpers (2.2 adds `renderTimerSetting`). Add the `justUnlocked` note only.
- **`js/logic/save.js`:** `lock` normalized as above. Don't change.
- **`js/platform/storage.js`:** `update(fn)` in read-only mode updates memory only (no write); `get()` frozen snapshot. Don't change.
- **`js/lines.js`:** `refuel` at `:59`. Add `locked_play` only.
- **`css/style.css`:** Sticker Book block `:308–368`; `.book-cell.new` missing.

### What must be preserved
- iOS audio unlock: `primeAudio()` runs synchronously in the gesture. In `begin()` the locked branch calls `openBook()`, which calls `primeAudio()` first. Nothing async before it.
- Every pending `await` in the landing is `guard()`ed; `ABORT` never logged.
- The Sticker reveal is unchanged before landing (he always gets his Sticker for a completed Mission; FR-11, NFR11).
- Gate: silent, no lockout, single pass path. Area reachable only from the start screen (now also after landing, since `started` goes back to `false`).
- SW updates only on the start screen before Play, never mid-Session (and now not after a landing in the same open).
- Store semantics: writes only at events (landing, unlock) through `store.update`; read-only never writes; unknown `lock` fields preserved.
- Game loop `dt` clamp, `rescaleWorld`, no per-frame DOM writes.

### Architecture guardrails
- **D6:** "When it expires, `timeUp` is set. The next Mission completion triggers landing instead of the picker. Landing writes `lock.landed = true` **before** the landing animation, so a mid-landing close still reopens locked. Start screen: if `lock.landed`, Play shows the Sticker Book and the Gate entry instead. Passing the Gate clears the lock." Screen states `start → picker → mission → sticker → (landing → book) → picker`; here, after an unlock-free landing the book returns to `start` (locked), which is what "Play stays locked" needs.
- **Mission end flow (architecture "Data flow"):** runner resolves → Sticker → `ui/sticker-reveal` → `session.onMissionComplete` → `'picker'` or `'land'` (`store.update(lock.landed = true)` → landing → Sticker Book).
- **State ownership:** Session state only via pure reducers in `logic/session.js` (`tick`, `markLanded`); saved state only via `store.update`; `main.js` is the only wiring point.
- **D2:** instants as ISO 8601 strings (`lock.at`), never epoch numbers. Write at the landing event, not per frame.
- **Layers:** `logic/session.js` has no clock (`at` passed in), no DOM, no storage. `ui/*` never imports `logic/save.js` / `platform/storage.js`.
- **Logging:** `console.info('[ftl]', …)` / `console.error('[ftl]', …)`; no `console.log`.

### Edge cases (easy to miss)
- **Double landing:** `markLanded` latches; `showPicker`/`startMission`/`afterSticker` all check `shouldLand`, so only the first trigger lands.
- **Sticker screen auto-advance:** the pending `guard(wait(6))` in `completeMission` throws `ABORT` once `land()` bumps `missionId`; no stray `showPicker()` afterwards.
- **Timer expires during the reveal lines:** the reveal finishes normally; the land decision is made at `afterSticker()`.
- **Abandoned Mission after expiry:** `showPicker()` → `land()`; no Sticker, no extra Skill Record (abort path unchanged).
- **Close mid-landing:** lock already written → reopens locked (AC 4). Reopen mid-`refuel` on iPad = fresh page load → locked start screen.
- **Read-only / store `null`:** locked in memory for this open (`store.update` memory-only / `localLock`); a reload unlocks (accepted); `canApplyUpdate` won't reload it away within the open.
- **Locked + Sticker Book from start:** uses `locked_play` (not "Let's fly and get more!").
- **No Stickers this Session** (e.g. only abandoned Missions): the landed book just shows no highlight.
- **Preview copies the live save once** (D3): if the live save is locked at that moment, the Preview starts locked; pass the Gate.
- **Another tab** (rare on iPad) clearing/setting the lock: `getStore()` reloads on the `storage` event and `locked()` reads `store.get()` fresh each time; fine.
- **Resize during landing:** `groundY` from current `H`; `fromY` scaled in `rescaleWorld`.
- **Keyboard during landing:** nothing reacts (no visible overlay, HUD hidden); pointer on canvas only calls `skipIntro()` (no-op).
- **Old Safari:** no `Object.hasOwn`, `.at()`, `structuredClone`; `Promise.all`, spread, `**` and optional chaining are fine.

### Testing standards
- `npm test` (`node --test test/*.test.js`), `node:test` + `node:assert/strict`, no third-party libs, no DOM tests. Pure functions only; time passed explicitly (`'2026-12-11T18:00:00.000Z'`).
- `test/release.test.js` must stay green: precache drift, `RELEASE` `'r2'` == top heading `## r2: Time to land (in progress)`, CSP unchanged.
- Landing feel, timing and the lock across reopen are Matt's manual check (Task 9).

### Project Structure Notes
- **New:** nothing new in `js/` (possibly `audio/locked_play.mp3` once Matt generates/approves it).
- **Edited:** `js/logic/session.js`, `test/session.test.js`, `js/main.js`, `js/lines.js`, `js/ui/grownup.js`, `css/style.css`, `CHANGELOG.md`, `README.md`, `precache.json` (only if the MP3 is added), `audio/manifest.json` (with the MP3), `sprint-status.yaml`, this story file.
- `main.js` grows ~70–90 lines (landing motion + routing). Acceptable for the app controller; keep decisions in `logic/session.js` so Story 4.1 can move the descent into `engine/` cleanly.

### Previous story intelligence (2.1, 2.2)
- 2.1 made `onGatePass()` the single pass path "for Story 2.3 to clear the lock"; use it.
- 2.1 added `bookReadyAt`/`gateReadyAt` guards and the "stopVoice + hide bubble" close pattern; reuse them (landed book uses a longer 1.5 s guard).
- 2.2's Session: `newSession(timerMin)` → `{ limitMin, elapsedSec, timeUp }`, `timeUp` latches, Off never expires; `session` lives in `main.js`, created in `begin()`; expiry currently only logs `[ftl] session time up`. 2.2 explicitly left `onMissionComplete`, landing and lock to this story.
- 2.2 notes "when 2.3 adds Gate access after landing (new Session) the rule holds by construction": the new Session is created at the next `begin()` with the then-saved `timerMin`.
- Reviews of earlier stories caught manual checks ticked without being run. **Tick only what you ran**; Task 9 is Matt's.
- Every new shipped file goes in `precache.json` (`npm run precache`) or CI goes red.
- From memory: if the Pages deploy fails with "no artifact", dispatch a fresh workflow run; don't re-run the failed one.

### Git intelligence
- Recent: `fb0ef3f docs: close story 2.1 (r2 preview checks passed on iPad)`, `88aa7a3 Merge grown-up gate and area into next`, `965ed3d feat: grown-up gate and grown-up area (story 2.1)`. Expected commit: `feat: the jet lands and play stays locked (story 2.3)`. Flow: feature branch → merge into `next` (Preview) → Matt playtests; `main` only at Story 2.4. Commit only when Matt asks.
- Baseline: `npm test` → 113 pass on `next` @ `fb0ef3f` (before 2.2's session tests).

### Latest technical notes
- Zero-dependency project; no library versions involved.
- `requestAnimationFrame` pauses while the page is hidden; the landing animation simply resumes when visible again (`dt` is clamped to 0.05 s), and `say()` resolves regardless, so `Promise.all` completes.
- `new Date().toISOString()` gives UTC ISO 8601 (`…Z`), matching D2's "instants as ISO strings".

### Project Context Reference
All rules in `_bmad-output/project-context.md` apply: zero dependencies, no build step; CSP stays exact; named exports, `.js` in imports; pure logic with no clock/random calls in `js/logic/*`; only `platform/storage.js` touches `localStorage`; UI never imports storage/save; `[ftl]` logging, nothing throws at the Pilot; no countdowns/warnings/failure states; every screen change has a spoken line; `lock.landed` written before the landing animation; never edit `test/missions.test.js`; never rename existing line ids; agents can't approve audio; commit only when Matt asks.

### Questions for Matt (non-blocking; defaults chosen above)
1. **`locked_play` wording.** Proposed: "Our plane is resting after a great flight. Here are your stickers! We can fly again when a grown-up says it's time." OK, or would you rather it not mention a grown-up (to avoid him asking right away)?
2. **Landing book line.** Default: no line after `refuel` when the book opens (refuel already says goodbye). Fine?
3. **After landing, the book returns to the start screen** (locked, ⚙️ visible). Alternative: keep the book up until the app is closed. Default is the start screen.

### References
- [Source: _bmad-output/planning-artifacts/epics.md#Story 2.3] — ACs
- [Source: _bmad-output/planning-artifacts/epics.md#Story 2.4] — r2 playtest: Mission finishes before landing, stays locked after reopen, Gate unlocks
- [Source: _bmad-output/planning-artifacts/epics.md#Requirements Inventory] — FR10, FR11
- [Source: _bmad-output/planning-artifacts/architecture.md#D6] — session state machine, lock before animation, Gate clears lock
- [Source: _bmad-output/planning-artifacts/architecture.md#D2] — schema v1 `lock: { landed, at }`, ISO instants, writes at events
- [Source: _bmad-output/planning-artifacts/architecture.md#D9] — updates only at start, never mid-Session
- [Source: _bmad-output/planning-artifacts/architecture.md#Implementation Patterns] — state ownership, `onMissionComplete(session) → 'picker'|'land'`
- [Source: _bmad-output/planning-artifacts/architecture.md#Project Structure & Boundaries] — `logic/session.js`, `test/session.test.js` (`ui/landing.js`/`ui/start.js` deliberately not created, see Scope)
- [Source: _bmad-output/project-context.md] — all implementation rules
- [Source: _bmad-output/implementation-artifacts/2-2-session-timer-setting.md] — Session shape, `session` wiring, what 2.3 extends
- [Source: _bmad-output/implementation-artifacts/2-1-grown-up-gate-and-grown-up-area.md] — `onGatePass`, Area/footer structure
- [Source: js/ui/sticker-book.js] — existing `highlight` option
- [Source: js/lines.js] — `refuel`

## Dev Agent Record

### Agent Model Used

Claude Sonnet 5.5

### Debug Log References

- Task 0: 2.2 is on `feat/2-2-session-timer` (status review, not merged into `next`); `js/logic/session.js` exists there, so `feat/2-3-landing-lock` was branched from the 2.2 tip (69c8304), not from `next`. Merge order: 2.2 before 2.3.

### Completion Notes List

- Pure logic (`shouldLand`, `onMissionComplete`, `markLanded`, `isLocked`, `landedLock`, `clearedLock`) added with 6 new tests; `npm test` 130 pass (124 before).
- `main.js`: landing descent on the plane object (`plane.landing`, `LAND_SEC = 4`), `land()` writes the lock before speaking or animating, routing via `shouldLand` in `showPicker`/`startMission`/`openBook` and `afterSticker()`, locked Play in `begin()`, `onGatePass` clears the lock, `canApplyUpdate` blocked after landing.
- New line `locked_play` in `js/lines.js` (speech fallback until Matt generates and approves `audio/locked_play.mp3`; then run `npm run voice` and `npm run precache`). The voice subtask is left unchecked on purpose.
- Not run by me: any browser or iPad check (Task 9 is Matt's); the landing feel, timing and lock-across-reopen are unverified beyond unit tests and a syntax check of `main.js`. Nothing committed.

### File List

- js/logic/session.js
- test/session.test.js
- js/main.js
- js/lines.js
- js/ui/grownup.js
- css/style.css
- CHANGELOG.md
- README.md
- precache.json (regenerated, unchanged)
- _bmad-output/implementation-artifacts/sprint-status.yaml
- _bmad-output/implementation-artifacts/2-3-the-jet-lands-and-play-stays-locked.md

### Change Log

- 2026-12-14: Implemented landing, lock and locked Play (story 2.3); ready for review. Manual checks and the `locked_play` clip pending with Matt.
