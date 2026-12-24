---
baseline_commit: fb0ef3fdd4b7e2e77e8ce73f4087799845837bc7
---

# Story 2.2: Session Timer setting

Status: review

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a Grown-up,
I want to set how long a Session lasts,
so that the game, not me, decides when it's time to stop.

## Acceptance Criteria

1. **Setting in the Grown-up Area.** Given the Grown-up Area, when a Grown-up chooses the Session Timer, then the options are **Off, 10, 15, 20 and 30 minutes**, the current choice is clearly marked, and the choice is saved to `settings.timerMin` through the store (`store.update`). The saved choice is shown again after the game is closed and reopened.
2. **Session starts at Play.** Given `js/logic/session.js` (pure), when the Pilot presses Play, then a new Session starts with the saved limit, and `tick(session, dtVisible)` accumulates **only visible play time** (paused while the page is hidden). The Session is **in memory only** and starts fresh each time the game is opened.
3. **Changes apply next Session.** Given the setting is changed mid-Session, when the Grown-up closes the Grown-up Area, then the new limit applies from the next Session (a running Session keeps the limit it started with).
4. **Off never expires.** Given the timer is Off, when the Pilot plays, then the Session never expires.
5. **Nothing shown to the Pilot; tests.** No countdown, clock, progress bar or warning is ever shown or spoken to the Pilot. `test/session.test.js` covers visible-time accumulation, expiry, Off, and setting changes applying next Session.

## Tasks / Subtasks

- [x] **Task 0: Branch** (all ACs). From `next` (`fb0ef3f`, Story 2.1 merged and closed), create `feat/2-2-session-timer`. Don't commit unless Matt asks.
- [x] **Task 1: Pure Session logic `js/logic/session.js`** (AC: 2, 3, 4)
  - [x] Module header comment: purpose + guarantees ("pure, no clock, no DOM; the caller passes visible seconds; in memory only, never saved").
  - [x] `import { TIMER_OPTIONS } from './save.js';` (logic → logic import is fine). Don't duplicate the list.
  - [x] `export const MAX_TICK_SEC = 0.25;` and `export function visibleDt(rawSec, hidden)` → `0` when `hidden` is truthy or `rawSec` is not a finite number > 0; otherwise `Math.min(rawSec, MAX_TICK_SEC)`. (Caps the one long frame after the iPad wakes or the tab returns; see Dev Notes "Why not the game's `dt`".)
  - [x] `export function newSession(timerMin)` → `{ limitMin, elapsedSec: 0, timeUp: false }`. `limitMin = TIMER_OPTIONS.includes(timerMin) ? timerMin : 0` (strict: `'10'`, `5`, `null`, `undefined`, `NaN` → `0` = Off). An unknown value falls back to **Off**, never to a limit: a bad value must never end his flight unexpectedly.
  - [x] `export function tick(session, dtVisible)` → a **new** object `{ ...session, elapsedSec, timeUp }`. Ignore `dtVisible` that isn't a finite number > 0 (return `session` unchanged). `elapsedSec += dtVisible`. `timeUp = session.timeUp || (session.limitMin > 0 && elapsedSec >= session.limitMin * 60)`. `timeUp` **latches** (once true, stays true). Off (`limitMin === 0`) never sets `timeUp`. Never mutate the input.
  - [x] **Do not** add `onMissionComplete`, landing or lock logic here: Story 2.3 adds `onMissionComplete(session) → 'picker'|'land'` to this same module. Keep the shape simple so 2.3 can extend it.
  - [x] JSDoc `@typedef {Object} Session` (`limitMin`, `elapsedSec`, `timeUp`). No `Date.now()`, `performance.now()`, `document`, `window` in this file.
- [x] **Task 2: `test/session.test.js`** (AC: 2, 3, 4, 5). `node:test` + `node:assert/strict`. No real time.
  - [x] `newSession` for each of `TIMER_OPTIONS` keeps the value; invalid inputs (`undefined`, `null`, `5`, `'10'`, `NaN`, `-10`, `60`) → `limitMin === 0`; fresh session has `elapsedSec 0`, `timeUp false`; two calls return distinct objects.
  - [x] **Visible-time accumulation:** ticks sum (`tick(tick(s, 1), 2).elapsedSec === 3`); `tick(s, 0)`, negative, `NaN`, `Infinity`, `undefined` leave it unchanged; input is not mutated (pass an `Object.freeze`d session; would throw in strict mode on mutation).
  - [x] **`visibleDt`:** hidden → 0 whatever `rawSec` is; a 300 s raw gap (iPad wake) → `MAX_TICK_SEC`; `0.016` → `0.016`; negative/`NaN` → 0. Simulate "hidden for 5 minutes": a sequence of frames where the hidden ones go through `visibleDt(…, true)` adds nothing to `elapsedSec`.
  - [x] **Expiry:** limit 10 → after `599` s `timeUp === false`, after reaching `600` s `timeUp === true` (boundary is `>=`). Also via many small frames: 36 000 ticks of `1/60` → `timeUp` true by the end (allow for float drift: assert false at 35 900 ticks, true at 36 060). Latching: further ticks keep `timeUp` true.
  - [x] **Off:** `newSession(0)` ticked for 10 hours (e.g. 36 000 × 1 s) → `timeUp === false`.
  - [x] **Setting changes apply next Session:** a Session started with 10 keeps `limitMin 10` and expires at 600 s regardless of a later "setting" of 30 (the logic never reads settings after `newSession`); `newSession(30)` (the next Session) expires at 1 800 s, not 600 s.
  - [x] Each test file must match `test/*.test.js` (flat in `test/`).
- [x] **Task 3: Timer setting view in `js/ui/grownup.js`** (AC: 1, 5)
  - [x] Add `export function renderTimerSetting(el, view, { onChoose })` where `view = { timerMin, options, notSaved }` (plain values built by `main.js`; `options` is `TIMER_OPTIONS` passed in, because `ui/*` must not import `logic/save.js`).
  - [x] Builds: a short explanation `<p>`: "How long the Pilot can fly. When time is up, the current Mission finishes, then the jet lands. A change applies from the next Session." and one `<button type="button" class="timer-option" data-min="…">` per option, labels `Off`, `10 min`, `15 min`, `20 min`, `30 min`. The current one gets `aria-pressed="true"` and class `selected`; the others `aria-pressed="false"`. Wrap the buttons in `<div class="timer-options" role="group" aria-label="Session Timer">`.
  - [x] Click → `e.stopPropagation()` then `onChoose(Number(b.dataset.min))`.
  - [x] When `view.notSaved` is a string, show it as a `.grownup-note` under the buttons (read-only / storage failed; see Task 4).
  - [x] DOM only (`createElement`/`textContent`, as in `renderGrownup`); no audio, no storage imports, no game rules. Grown-up text may be read; nothing is spoken.
- [x] **Task 4: Wire into `index.html`, `js/main.js`, `css/style.css`** (AC: 1, 2, 3, 4, 5)
  - [x] `index.html`: replace the placeholder `<p>Session Timer: coming next</p>` inside `#grownup-settings` with `<h3>Session Timer</h3><div id="grownup-timer"></div>` (keep the `<h2>Settings</h2>` and the section id). Head/CSP untouched.
  - [x] `main.js` imports: `import { TIMER_OPTIONS } from './logic/save.js';` `import { newSession, tick, visibleDt } from './logic/session.js';` and add `renderTimerSetting` to the `./ui/grownup.js` import.
  - [x] **Reading the setting:** `let localTimerMin = 0;` (fallback only when `store` is `null`, same pattern as `localOwned`) and `const timerMin = () => (store ? store.get().settings.timerMin : localTimerMin);`.
  - [x] **Choosing:** `function chooseTimer(n) { if (!TIMER_OPTIONS.includes(n)) return; if (store) store.update((d) => { d.settings.timerMin = n; }); else localTimerMin = n; renderTimer(); }`. No `say()`, no `sfx`. Then keep keyboard focus on the chosen button (re-query `#grownup-timer [data-min="n"]` and `.focus()` after re-rendering), so Tab/Enter users don't lose their place.
  - [x] `function renderTimer()` → `renderTimerSetting($('grownup-timer'), { timerMin: timerMin(), options: TIMER_OPTIONS, notSaved }, { onChoose: chooseTimer })` where `notSaved` = `'Storage failed to start: this setting lasts only until the game is closed.'` when `!store`, `'Saved data is read-only here: this setting lasts only until the game is closed.'` when `store.isReadOnly()`, else `null`. Call `renderTimer()` in `openGrownup()` (before `show('grownup')`).
  - [x] **Session:** `let session = null;` (module scope, in memory only). In `begin()`, right after `started = true;` and the synchronous `primeAudio()` call (keep `unlockAudio` first and synchronous — **no `await` before it**): `session = newSession(timerMin());`. The Session is never written to the store and never reset in this story (`started` never goes back to false; reopening the app reloads the page, which is a fresh Session by construction).
  - [x] **Ticking (visible time only):** in `frame(now)`, compute `rawSec = (now - last) / 1000` **before** the existing game clamp, then:
    ```js
    if (session) {
      const wasUp = session.timeUp;
      session = tick(session, visibleDt(rawSec, document.hidden));
      if (!wasUp && session.timeUp) console.info('[ftl]', 'session time up', session.limitMin, 'min');
    }
    ```
    Keep the existing game `dt` (clamped to 0.05) exactly as is for `update(dt)`.
  - [x] Add `document.addEventListener('visibilitychange', () => { last = performance.now(); });` so the first frame after returning from hidden doesn't carry the hidden gap (belt and braces with `MAX_TICK_SEC`; also harmless for the game `dt`, which is already clamped).
  - [x] **Nothing visible on expiry in this story.** Expiry only sets `session.timeUp` (+ the one `console.info` for Matt's check). Story 2.3 acts on it (landing). No HUD change, no line, no sfx, no overlay.
  - [x] Don't touch the Gate, keydown routing, `canApplyUpdate`, Missions, Stickers or Skill Records. The existing Grown-up keydown branch (only Escape is ours; other keys pass through without `preventDefault`) already makes Tab + Enter/Space work on the new buttons; verify it, don't change it.
  - [x] `css/style.css` (in the Grown-up block): `.grownup-card h3 { font-size: 20px; margin: 10px 0 4px; }`; `.timer-options { display: flex; flex-wrap: wrap; gap: 10px; margin: 8px 0; }`; `.timer-option` styled like `.gate-choice` but smaller (min-width ≈ 88px, min-height ≈ 56px, font-size ≈ 20px, `border: 3px solid rgba(31, 59, 87, 0.2)`, white background, `var(--ink)`, `var(--font)`, `cursor: pointer`); `.timer-option.selected` clearly marked: navy fill (`#1d3f91`, the jet's navy) with white text and bold border, plus a `✓ ` prefix via `.timer-option.selected::before { content: '✓ '; }` (not colour alone). Keep the existing tokens.
- [x] **Task 5: Release bookkeeping** (AC: all)
  - [x] `npm run precache` → adds `js/logic/session.js` to `precache.json` (`test/release.test.js` fails otherwise).
  - [x] `CHANGELOG.md`: add a bullet to the existing `## r2: Time to land (in progress)` entry (don't rename the heading; don't bump `RELEASE`, it is already `'r2'`): "Session Timer: the Grown-up Area now has a Session Timer (Off, 10, 15, 20, 30 minutes; saved). It counts only time the game is on screen, starts fresh at each Play, and a change applies from the next Session. Nothing happens yet when it runs out (landing comes next) and the Pilot sees no change." Extend "What to watch for" with: "Is the current timer choice obvious at a glance?"
  - [x] `README.md`: in "## Grown-up Area", add one sentence on the Session Timer (options, saved, visible time only, applies next Session). In "## Files", add `js/logic/session.js`: pure Session timer (visible play time, expiry; unit-tested).
  - [x] `npm test` green: 113 existing + the new session tests. `test/missions.test.js` untouched.
- [ ] **Task 6: Manual check (Matt)** (AC: 1–5). Tick only what was actually run.
  - [ ] Local (`npm start`, `http://127.0.0.1:4173`): open the Area (⚙️ → Gate); Session Timer shows Off selected (fresh save) with ✓; tap 15 → it becomes the marked one; close, reload the page, reopen → 15 still marked. Tab + Enter/Space can change it. Esc still closes the Area. In dev tools, `localStorage['ftl:live:save']` shows `"settings":{"timerMin":15}`.
  - [ ] Set 10, press Play, play ~10 minutes with the tab visible → console shows `[ftl] session time up 10 min` once; nothing changes for the Pilot (no sound, no screen change, play continues). Optional: hide the tab for a few minutes mid-way and confirm the message comes correspondingly later.
  - [ ] Off: play for a while, no `session time up` message.
  - [ ] Start screen, Play, Sticker Book, Gate and Missions behave exactly as before.
  - [ ] Preview (`/flyingtolearn/next/`) on the iPad: setting persists across closing and reopening the home-screen app.

### Review Findings

- [x] [Review][Decision] (resolved 2026-12-14: keep as-is, Live gets r2 only with 2.3) Grown-up copy promises landing that doesn't exist yet — `renderTimerSetting` says "When time is up, the current Mission finishes, then the jet lands." In this build nothing happens at expiry (CHANGELOG says "landing comes next"). The Preview (`next`) will show this text before 2.3 ships. Either keep it (r2 ships to Live only with 2.3) or soften it until 2.3 [js/ui/grownup.js:27]
- [x] [Review][Patch] Failed save (`writeFailed`) not flagged after a timer choice — `notSavedNote` only checks `!store` / `isReadOnly()`; on a quota or setItem failure the option shows ✓ with no warning, and the footer isn't re-rendered, so the grown-up believes it's saved. Add a `store.status().writeFailed` note and refresh the footer in `chooseTimer` [js/main.js:1020]
- [x] [Review][Patch] No ready-guard on the Grown-up Area after the Gate pass — the Area opens on the correct-numeral click; a fast double-tap can land on a timer option (silently changing the saved limit) or the backdrop. Mirror the Gate's 400 ms `gateReadyAt` in `chooseTimer` / `closeGrownup` [js/main.js:1046]
- [x] [Review][Patch] Misleading frame-loop comment — says "Raw (unclamped) delta so slow frames still count", but `visibleDt` caps each frame at `MAX_TICK_SEC` (0.25 s). Reword to "raw delta (not the game's 0.05 s clamp), capped at MAX_TICK_SEC" [js/main.js:913]
- [x] [Review][Patch] r2 CHANGELOG still calls the settings section a "settings placeholder" — the 2.1 bullet now contradicts the new 2.2 bullet in the same entry [CHANGELOG.md:9]
- [x] [Review][Patch] Dev Agent Record cleanup — remove the create-story boilerplate line ("Ultimate context engine analysis completed…") from Completion Notes, and note in File List / Change Log that the 2.3 story file and its `ready-for-dev` sprint-status change are in the working tree but belong to 2.3 (commit separately) [_bmad-output/implementation-artifacts/2-2-session-timer-setting.md:191]
- [x] [Review][Defer] Timer choice can go stale on a cross-tab `storage` reload while the Area is open [js/main.js:1026] — deferred, pre-existing (the footer has the same stale-snapshot pattern; single-client iPad makes it unlikely)

## Dev Notes

### Scope and what this story is NOT
- **No landing, no lock, no `refuel` line, no `onMissionComplete`** — that's Story 2.3. After this story, the timer expires silently (only `session.timeUp` + a `console.info`). r2 isn't released until 2.4, so an expiring-but-inert timer on the Preview is expected.
- **No saved-data schema change.** `settings.timerMin` already exists in schema v1 with `TIMER_OPTIONS = [0, 10, 15, 20, 30]` and `normalize()` already coerces unknown values to `0` (`js/logic/save.js`). No `v` bump, no migration, no new fixture.
- **No new voice lines or sfx.** `js/lines.js` unchanged, no `npm run voice`. The Grown-up Area is silent.
- **No countdown/clock/progress/warning** anywhere the Pilot can see or hear (FR-11, AC 5). Don't put the remaining time in the HUD or the Grown-up Area footer either (the Area isn't reachable mid-Session anyway).
- `js/missions.js`, `js/lines.js`, `test/missions.test.js`: untouched.

### Current state of the files being touched (verified 2026-12-11, `next` @ `fb0ef3f`, r1 live, r2 in progress)
- **`js/logic/save.js`:** exports `TIMER_OPTIONS = [0, 10, 15, 20, 30]`; `defaultSave().settings = { timerMin: 0 }`; `normalize()` keeps unknown keys inside `settings` and sets `timerMin` to `0` unless it's in `TIMER_OPTIONS`. So `store.get().settings.timerMin` is always a valid option. Don't change this file.
- **`js/platform/storage.js`:** `update(fn)` clones, runs `fn`, normalizes, writes. In **read-only** mode it updates **memory only** (no write) — so a setting chosen in read-only mode does take effect for this open, just isn't kept. `store.isReadOnly()` exists. `writeFailed` is in `status()` (2.1) and already shown in the footer. Don't change this file.
- **`js/main.js` (1127 lines):**
  - `store` may be `null` (`:31–36`); `owned()`/`localOwned` is the fallback pattern (`:53–54`) to copy for `localTimerMin`.
  - `frame(now)` at `:900–906`: `const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; update(dt); draw();`. The game clamp stays; the Session uses the raw delta via `visibleDt`.
  - `begin()` at `:1024–1037`: `started = true; const ready = primeAudio(); requestPersist(); …`. Create the Session here, synchronously, after `primeAudio()`.
  - Grown-up Area at `:957–1022`: `openGrownup()` renders the footer into `#grownup-footer` and fires `readDiagnostics`; `closeGrownup()` → `show('start')`. The Area is reachable **only from the start screen before Play** (`openGate()` returns if `started`). `#grownup` click handler closes only on the overlay itself or `#grownup-close`, so clicks on new buttons inside the card are safe (still `stopPropagation` in the button handler).
  - `keydown` at `:1077`: the Gate/Area branch runs first; only Escape is handled; other keys return without `preventDefault()`, so native button activation works.
  - `registerServiceWorker({ canApplyUpdate })` at `:1127`: unchanged.
- **`js/ui/grownup.js` (48 lines):** `renderGrownup(el, view)` builds the footer; helpers `row()`, `note()` (class `.grownup-note`). Add `renderTimerSetting` alongside; reuse `note()`.
- **`index.html`:** `#grownup .grownup-card` → `#grownup-close`, `<h1>`, `<section id="grownup-settings"><h2>Settings</h2><p>Session Timer: coming next</p></section>`, `<section id="grownup-footer">`. No inline scripts/handlers (CSP).
- **`css/style.css` `:368–475`:** Grown-up block (`.grownup-btn`, `.gate-card`/`.grownup-card` with scroll opt-in, `.gate-choice`, `.grownup-card h1/h2/p/dl/dt/dd`, `.grownup-note`). Add the new rules here.

### What must be preserved
- `unlockAudio()` runs synchronously inside the Play gesture: in `begin()`, nothing async before `primeAudio()`. `newSession(...)` is synchronous and cheap; put it after `primeAudio()`.
- The game loop's `dt` clamp (0.05 s) and `rescaleWorld`. No per-frame DOM writes, no per-frame big allocations (one tiny Session object per frame is fine).
- Gate behaviour (silent, no lockout), `onGatePass()` single pass path (2.3 reuses it), Area keyboard handling, SW update only on the start screen.
- Store semantics: write only via `store.update`; read-only never writes; nothing throws at the Pilot.

### Architecture guardrails (D2, D6, layers)
- **D6:** "Session logic is pure (`js/logic/session.js`): the timer counts **visible play time** from Play (paused while the page is hidden). It is **in memory only and starts fresh each Session**, so closing and reopening resets it (accepted by Matt, 2026-11-15). When it expires, `timeUp` is set." State ownership: Session state is owned by `session` via the pure reducer `session = tick(session, dtVisible)`; `main.js` holds it; nobody else mutates it.
- A Session timer that persists across close/reopen is explicitly **deferred post-MVP** (architecture "Deferred"). Don't save `elapsedSec`.
- **D2:** the setting is written at a setting-change event (not per frame) via `store.update`. Saved `timerMin` is one of `0|10|15|20|30`; `0` = Off.
- **Layers:** `logic/session.js` pure (no DOM, no clock); `ui/grownup.js` builds DOM from plain values and never imports `logic/save.js` or `platform/storage.js` (so `TIMER_OPTIONS` is passed in); `main.js` is the only wiring point (direct calls, no event bus).
- **Logging:** `console.info('[ftl]', …)` / `console.error('[ftl]', …)`; no `console.log`.

### Why not the game's `dt` for the Session
The game loop clamps `dt` to 0.05 s so physics stays stable. On an older iPad that drops below 20 fps (busy frames, GC), the clamp would silently **under-count** play time, making a 10-minute Session run long. So the Session uses the raw frame delta, zeroed while `document.hidden`, and capped at `MAX_TICK_SEC` (0.25 s) so the single frame after a wake/return (rAF pauses while hidden, so that frame's delta contains the whole hidden gap) can't add minutes. The `visibilitychange` reset of `last` makes that first frame's delta ~0 anyway.

### Edge cases (easy to miss)
- **Invalid/unknown `timerMin`** → Off (never an unexpected landing). `normalize()` already guarantees a valid value; `newSession` defends again.
- **Store `null`** → setting kept in `localTimerMin` for this open; the Area says it isn't saved.
- **Read-only store** → `store.update` changes memory only; the Area says it lasts until the game is closed; the footer already says read-only.
- **Hidden tab / iPad asleep / app switched** → no time counted (`document.hidden`); returning doesn't add the gap.
- **Many tiny ticks** → float drift; compare with `>=` and test with tolerance.
- **Latching** → once `timeUp` is true it stays true for the Session (2.3 relies on this).
- **Off** → `limitMin 0` never expires, however long.
- **Mid-Session change:** today the Area is only reachable before Play, so a change always applies to the next Play; the logic still snapshots `limitMin` at `newSession` so that when 2.3 adds Gate access after landing (new Session) the rule holds by construction.
- **Keyboard:** re-rendering the options would drop focus; restore focus to the chosen button.
- **Other tab changed the setting:** `getStore()` reloads on the `storage` event; `timerMin()` reads `store.get()` fresh each time, so the next open/Play sees it.

### Testing standards
- `npm test` (`node --test test/*.test.js`), `node:test` + `node:assert/strict`, no third-party libs, no DOM tests. Pure functions get explicit inputs (no real time). `test/helpers/seeded.js` isn't needed (no randomness).
- `test/release.test.js` must stay green: precache drift (`npm run precache`), `RELEASE` (`'r2'`) == top CHANGELOG heading (`## r2: Time to land (in progress)`), CSP unchanged.
- UI/timing feel is Matt's manual check (Task 6).

### Project Structure Notes
- **New:** `js/logic/session.js`, `test/session.test.js`.
- **Edited:** `js/ui/grownup.js` (`renderTimerSetting`), `js/main.js` (imports, `localTimerMin`/`timerMin()`, `chooseTimer`/`renderTimer`, `openGrownup`, `session` in `begin()`, `frame()`, `visibilitychange`), `index.html` (settings section body only), `css/style.css`, `precache.json`, `CHANGELOG.md`, `README.md`, `sprint-status.yaml`, this story file.
- Matches the architecture tree (`logic/session.js`, `ui/grownup.js` "timer setting", `test/session.test.js`). `ui/start.js` / `ui/landing.js` are 2.3 / later, not this story.
- `main.js` grows by ~30 lines; acceptable (app controller). Keep logic in `logic/session.js`, rendering in `ui/grownup.js`, so the Release 4 split stays easy.

### Previous story intelligence (2.1)
- `onGatePass()` is the single Gate pass path; 2.3 will make it clear the lock and start a new Session (`session = newSession(timerMin())`). Keep `newSession` callable from anywhere in `main.js`.
- `renderGrownup` takes a plain `view` built in `main.js` (`grownupView()`); follow the same "main builds a snapshot, UI renders" split for the timer.
- 2.1 bumped `RELEASE` to `'r2'` and opened the `## r2: Time to land (in progress)` entry; 2.2 only adds to it. Story 2.4 finalizes the heading.
- Reviews of earlier stories caught manual checks ticked without being run. **Tick only what you ran**; Task 6 is Matt's.
- Old-Safari constraints: no `Object.hasOwn`, `.at()`, `structuredClone`, top-level `await`. `document.hidden` / `visibilitychange` are fine (Safari 7+). Optional chaining is fine (already used).
- Every new shipped file goes in `precache.json` (`npm run precache`) or CI goes red.
- From memory: if the Pages deploy fails with "no artifact", dispatch a fresh workflow run; don't re-run the failed one.

### Git intelligence
- Recent: `fb0ef3f docs: close story 2.1 (r2 preview checks passed on iPad)`, `88aa7a3 Merge grown-up gate and area into next`, `965ed3d feat: grown-up gate and grown-up area (story 2.1)`. Commit style: `feat: session timer setting (story 2.2)`. Flow: feature branch → merge into `next` (Preview) → Matt playtests; `main` only at Story 2.4. Commit only when Matt asks.
- Baseline: `npm test` → 113 pass on `next` @ `fb0ef3f`.

### Latest technical notes
- Zero-dependency project; no library versions involved.
- Page Visibility API (`document.hidden`, `visibilitychange`) is supported in every Safari the iPad could run; `requestAnimationFrame` pauses while the page is hidden, so the first frame back carries the whole gap (hence `MAX_TICK_SEC` + resetting `last`).
- `aria-pressed` on toggle buttons is the simplest accessible "current choice" marker and needs no extra JS.

### Project Context Reference
All rules in `_bmad-output/project-context.md` apply: zero dependencies, no build step; CSP stays exact; named exports, `.js` in imports; pure logic with no clock/random calls inside `js/logic/*`; only `platform/storage.js` touches `localStorage`; UI never imports storage/save; `[ftl]` logging, nothing throws at the Pilot; no countdowns/timers shown to the Pilot; every button has a label; never edit `test/missions.test.js`; commit only when Matt asks.

### References
- [Source: _bmad-output/planning-artifacts/epics.md#Story 2.2] — ACs
- [Source: _bmad-output/planning-artifacts/epics.md#Story 2.3] — what consumes `timeUp` next (landing, `onMissionComplete`, Gate starts a new Session)
- [Source: _bmad-output/planning-artifacts/epics.md#Requirements Inventory] — FR11
- [Source: _bmad-output/planning-artifacts/architecture.md#D6] — Session state machine, visible time, in memory only
- [Source: _bmad-output/planning-artifacts/architecture.md#D2] — schema v1 `settings.timerMin: 0|10|15|20|30`, writes at events
- [Source: _bmad-output/planning-artifacts/architecture.md#Core Architectural Decisions] — deferred: Session Timer that persists across close/reopen
- [Source: _bmad-output/planning-artifacts/architecture.md#Implementation Patterns] — state ownership (`session = tick(session, dtVisible)`)
- [Source: _bmad-output/planning-artifacts/architecture.md#Project Structure & Boundaries] — `logic/session.js`, `ui/grownup.js`, `test/session.test.js`
- [Source: _bmad-output/project-context.md] — all implementation rules
- [Source: _bmad-output/implementation-artifacts/2-1-grown-up-gate-and-grown-up-area.md] — Grown-up Area structure, `onGatePass`, view-snapshot pattern
- [Source: js/logic/save.js] — `TIMER_OPTIONS`, `normalize()` coercion

## Dev Agent Record

### Agent Model Used

Claude Opus 5.5 (claude-opus-5-5)

### Debug Log References

- Red: `node --test test/session.test.js` failed (module missing) before `js/logic/session.js` existed; green after (11/11).
- Full suite: `npm test` → 124 pass (113 baseline + 11 session tests). `test/missions.test.js`, `js/missions.js`, `js/lines.js` untouched.

### Completion Notes List

- Implemented Tasks 0–5 on branch `feat/2-2-session-timer` (from `next` @ `fb0ef3f`). Not committed.
- `js/logic/session.js`: `MAX_TICK_SEC`, `visibleDt`, `newSession` (unknown → Off), `tick` (immutable, latching `timeUp`, Off never expires). No `onMissionComplete`/landing/lock (Story 2.3).
- `main.js`: `timerMin()`/`localTimerMin`, `chooseTimer`/`renderTimer` (focus kept on the chosen button), `session = newSession(timerMin())` in `begin()` after `primeAudio()`, Session ticked in `frame()` from the raw delta via `visibleDt(rawSec, document.hidden)`, `visibilitychange` resets `last`. Expiry only logs `[ftl] session time up N min`; nothing shown to the Pilot. Game `dt` clamp unchanged.
- Agent smoke check in local Chrome (127.0.0.1:4173), not a substitute for Task 6: Gate → Area shows Off ✓ selected; choosing 15 marks it (`aria-pressed`, focus kept) and saves `settings.timerMin: 15`; after reload 15 is still marked; Escape closes the Area; Play → intro → picker, no console errors. The local save was set back to Off afterwards.
- Task 6 (Matt's manual check: keyboard Tab/Enter, 10-minute expiry message, Off, iPad Preview) is **not done** and left unticked.

### File List

- js/logic/session.js (new), test/session.test.js (new)
- js/main.js, js/ui/grownup.js, index.html, css/style.css, precache.json, CHANGELOG.md, README.md
- _bmad-output/implementation-artifacts/sprint-status.yaml, this story file
- Not part of 2.2 (commit separately): `2-3-the-jet-lands-and-play-stays-locked.md` and its `ready-for-dev` line in sprint-status.yaml, from a separate create-story run

### Change Log

- 2026-12-14: Session Timer setting in the Grown-up Area (Off/10/15/20/30, saved) and pure in-memory Session timer counting visible play time; r2 CHANGELOG entry extended.
- 2026-12-14: Code review fixes: write-failure note and footer refresh after a timer choice, 400 ms ready-guard on the Grown-up Area after the Gate, frame-loop comment, r2 CHANGELOG wording, Dev Agent Record cleanup.
