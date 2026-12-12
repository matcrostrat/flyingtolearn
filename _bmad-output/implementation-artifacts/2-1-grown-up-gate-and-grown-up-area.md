# Story 2.1: Grown-up Gate and Grown-up Area

Status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a Grown-up,
I want a small, out-of-the-way Grown-up Area protected by a check the Pilot can't pass,
so that settings and progress are mine to manage without him changing them.

## Acceptance Criteria

1. **Entry point.** Given the start screen, when a Grown-up looks for the entry point, then there is a small, low-contrast button in a corner (with an `aria-label`), away from Play (▶) and the Sticker Book button (📒), that opens the Grown-up Gate.
2. **Gate content.** Given the Gate opens, when it is shown, then it displays the written instruction "Tap the number <word>" for a random number 11–19 (`js/logic/gate.js`, injected `rng`) and four numeral choices that include the correct numeral and its digit-swap (e.g. 17 and 71). **Nothing about the Gate is spoken.**
3. **Pass / fail.** Given the Gate, when the correct numeral is tapped, then the Grown-up Area opens. When any wrong numeral is tapped, or the Gate is dismissed, then it simply closes, with no sound, no message and no lockout, and can be reopened immediately with a new number.
4. **Grown-up Area.** Given the Grown-up Area, when it is open, then it shows a close button, a placeholder section for settings, and a footer with:
   - the **release id**, read from the active cache name via `caches.keys()` (e.g. `ftl-live-r2-<sha>` → `r2-<sha>`), or `dev` when no service worker cache exists for this channel;
   - the **channel** (`live` / `next`);
   - the **storage status** (`persisted` / `not persisted` / `read-only`);
   - the **install status**, with the warning "Not installed – progress may be lost. Add to Home Screen." when not running standalone;
   - **counts** of Stickers and Skill Records.
   When the store is read-only the footer says so plainly.
5. **Tests.** `test/gate.test.js` covers the number range, correct spelling of eleven–nineteen, four distinct choices, and inclusion of the correct numeral and its digit-swap.

## Tasks / Subtasks

- [x] **Task 0: Branch** (all ACs). From `next` (which equals `main` + docs, r1 live), create `feat/2-1-grownup-gate`. Don't commit unless Matt asks.
- [x] **Task 1: Pure Gate logic `js/logic/gate.js`** (AC: 2, 3, 5)
  - [x] `export const GATE_WORDS = { 11: 'eleven', 12: 'twelve', 13: 'thirteen', 14: 'fourteen', 15: 'fifteen', 16: 'sixteen', 17: 'seventeen', 18: 'eighteen', 19: 'nineteen' };`
  - [x] `export function newGate(rng = Math.random)` → `{ numeral, word, choices }` where `numeral` is an integer 11–19, `word = GATE_WORDS[numeral]`, `choices` is an array of **4 distinct integers** in shuffled order (shuffle with `rng`).
  - [x] Choices = correct numeral + its digit-swap (`swapDigits(17) === 71`) + 2 other distractors. **Edge case: 11 swaps to itself** — then pick a different second distractor so there are still 4 distinct choices (e.g. another 11–19 number or its swap). Recommended distractor pool: the other teens 11–19 and their swaps (21, 31, …, 91), so every choice is a plausible two-digit numeral. Never `0`, never one-digit, never equal to the correct numeral.
  - [x] `export function checkGate(gate, choice)` → `true` only when `choice === gate.numeral` (strict, after `Number(choice)` so a `data-` attribute string works).
  - [x] Module header comment; no `Math.random()` call inside (default param `rng = Math.random` is the existing convention and is allowed), no DOM.
- [x] **Task 2: `test/gate.test.js`** (AC: 5). `node:test` + `node:assert/strict`, `seeded()` from `test/helpers/seeded.js`.
  - [x] Property loop (≥ 500 seeds/draws): numeral ∈ 11..19; `word === GATE_WORDS[numeral]`; exactly 4 choices, all distinct integers; includes `numeral`; includes `swapDigits(numeral)` whenever it differs (i.e. not 11); every choice is two-digit; `checkGate` true for the numeral only.
  - [x] Spelling: exact table `eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen` (catch "fourty"/"ninteen" style typos).
  - [x] Every number 11–19 is reachable, and the correct numeral appears at each of the 4 positions across draws (answer position is not fixed).
  - [x] Explicit 11 case: 4 distinct choices.
  - [x] Determinism: same seed → same gate.
- [x] **Task 3: Diagnostics `js/platform/diagnostics.js`** (AC: 4). Platform layer: it touches failure-prone browser APIs. Pattern = `sw-register.js`: export small **pure** helpers (tested) + one async reader that never throws.
  - [x] Pure `releaseFromCaches(names, channel)` → `{ release, pending }`: keep names starting with `ftl-<channel>-` (never the other channel's), strip that prefix (`'ftl-live-r2-abc1234'` → `'r2-abc1234'`). None → `{ release: 'dev', pending: null }`. Two or more (an update installed and waiting) → `caches.keys()` returns caches in creation order, so `release` = first, `pending` = last.
  - [x] Pure `isStandaloneFrom({ navStandalone, displayModeStandalone })` → boolean (iOS uses `navigator.standalone === true`; others `matchMedia('(display-mode: standalone)').matches`).
  - [x] Pure `storageLabel({ readOnly, persisted })` → `'read-only'` (wins) | `'persisted'` | `'not persisted'` | `'unknown'` (when `persisted` is `null` because the API is missing).
  - [x] `export async function readDiagnostics(channel)` → `{ release, pending, standalone, persisted }`. Each probe in its own try/catch: `globalThis.caches?.keys()` (absent/throws → `'dev'`), `navigator.storage?.persisted?.()` (absent/throws → `null`), `navigator.standalone`, `matchMedia`. Never rejects. Log failures with `console.error('[ftl]', 'diagnostics', e)`.
  - [x] `test/diagnostics.test.js` for the three pure helpers: live vs next filtering, prefix stripping, `dev` on empty/other-channel-only lists, pending on two caches, read-only wins over persisted, `null` → unknown.
- [x] **Task 4: Store write-failure flag (deferred from 1.2 review)** (AC: 4)
  - [x] In `js/platform/storage.js` `update()`, set `writeFailed = true` when `setItem` throws (and the repair-backup failure path); clear it on the next successful write. Reset in `load()`. Add it to `status()`: `{ readOnly, reason, channel, writeFailed }`. No other behaviour change.
  - [x] Add a test in `test/storage.test.js` with a fake storage whose `setItem` throws: `status().writeFailed === true`, in-memory data still updated, a later successful write clears it.
  - [x] Mark the 1.2 deferred item "Save write failures … not reflected in `store.status()`" as **RESOLVED by Story 2.1** in `deferred-work.md`.
- [x] **Task 5: Gate overlay `js/ui/gate.js`** (AC: 2, 3)
  - [x] `export function renderGate(el, gate, { onPick, onDismiss })`: fills `#gate-text` with `Tap the number ${gate.word}` and `#gate-choices` with 4 `<button class="gate-choice" data-n="…" aria-label="…">` (numeral as text; `aria-label` = the numeral). DOM only; no game rules, no storage, no audio.
  - [x] Choices are all the same size and style (FR-3 spirit: nothing reveals the answer). Big enough for an adult finger (≥ 64px).
  - [x] Dismiss: a small ✕ close button (`aria-label="Close"`) and a tap on the overlay background (outside the card). Escape also dismisses (handled in `main.js` keydown, see Task 7).
- [x] **Task 6: Grown-up Area `js/ui/grownup.js`** (AC: 4)
  - [x] `export function renderGrownup(el, view)` where `view` is a plain snapshot built by `main.js`: `{ channel, readOnly, readOnlyReason, writeFailed, stickerKinds, stickerTotal, stickerSetSize, skillRecords, diag }` (`diag` may be `null` while loading → show "…" then re-render when `readDiagnostics` resolves). It never imports `logic/save.js` or `platform/storage.js` (layer rule).
  - [x] Layout: title "Grown-up Area", a **Settings** section placeholder (e.g. "Session Timer: coming next" — Story 2.2 replaces it; give the section an id such as `#grownup-settings` so 2.2 can fill it), a close button (◀ or ✕, `aria-label="Close"`), and a footer `<dl>` or lines:
    - `Release: r2-abc1234` (+ ` (update waiting: r2-def5678)` when `pending`), or `dev`
    - `Channel: live` / `next`
    - `Storage: persisted | not persisted | read-only | unknown` (via `storageLabel`)
    - `Installed: yes` or the warning **exactly** `Not installed – progress may be lost. Add to Home Screen.` (en dash, as in the AC)
    - `Stickers: 12 of 30 kinds (15 in all)` and `Skill Records: 84`
  - [x] Read-only notice, plain and visible (not only a label): e.g. "Saved data couldn't be used here (reason: newer). The game plays normally but is not saving. Nothing has been deleted." Show the store's `reason` value. When `writeFailed`, say "The last save failed (storage full or blocked). Progress since then may not be kept."
  - [x] Grown-up text may be read (only the Gate and Grown-up Area are allowed text). No voice lines, no sfx.
- [x] **Task 7: Wire into `index.html`, `js/main.js`, `css/style.css`** (AC: 1, 3, 4)
  - [x] `index.html`: inside `#start`, add `<button id="grownup-btn" class="grownup-btn" aria-label="Grown-up area">⚙️</button>` (or 🔒). Add two overlays after `#sticker-book`: `<div id="gate" class="overlay" hidden>` (card with `#gate-text`, `#gate-choices`, `#gate-close`) and `<div id="grownup" class="overlay" hidden>` (card with `#grownup-settings`, `#grownup-footer`, `#grownup-close`). DOM ids kebab-case matching overlay names (`#gate`, `#grownup`). Do not touch the CSP / head.
  - [x] `show(id)`: add `'gate'` and `'grownup'` to the overlay list so only one overlay is visible at a time.
  - [x] `openGate()`: only when `!started` and `#start` is visible (start screen only; this is the 2.1 scope). `stopVoice()`, hide the bubble (same pattern as `closeBook()`), build `newGate()`, `renderGate(...)`, `show('gate')`. Use a `gateReadyAt = performance.now() + 400` guard like `bookReadyAt` so the opening tap can't land on a choice/dismiss.
  - [x] On pick: `checkGate` → pass: `openGrownup()`; fail: `show('start')` silently. Dismiss → `show('start')`. **No `sfx.*`, no `say()`, no message, no counter/lockout.** Reopening immediately builds a new gate (new number).
  - [x] Keep the pass path as a single function (e.g. `onGatePass()`), because Story 2.3 will reuse the Gate to clear `lock.landed` and start a new Session. Don't hard-wire "open the Grown-up Area" into `ui/gate.js`.
  - [x] `openGrownup()`: build the `view` from `store.get()` / `store.status()` (handle `store === null`: show "storage failed to start" and counts from `localOwned`), `renderGrownup(...)` with `diag: null`, `show('grownup')`, then `readDiagnostics(getChannel()).then(d => { if (!$('grownup').hidden) renderGrownup(..., { ...view, diag: d }); })`. Counts: `stickerKinds` = number of ids in `STICKER_IDS` whose count is > 0 (ignore unknown ids kept from newer data); `stickerSetSize` = `STICKER_IDS.length`; `stickerTotal` = sum of all counts; `skillRecords` = `skills.length`. Need `getChannel` imported from `./platform/channel.js`.
  - [x] Close Grown-up Area → `show('start')`.
  - [x] Entry button click: `e.stopPropagation()` then `openGate()` (the `#start` click handler already ignores taps on buttons, but keep the stopPropagation pattern used by `#book-btn`). It must **not** call `primeAudio()`/`begin()`.
  - [x] **Keyboard (critical):** at the top of the `keydown` handler, before the Sticker Book and `!started` branches: if `#gate` or `#grownup` is visible → `Escape` closes it (back to start); every other key returns **without** `preventDefault()` so Tab/Enter/Space work natively on the focused buttons. Otherwise Enter would fall through to `begin()` and B to `openBook()` behind the Gate. Also make the existing `!started` Enter/Space branch treat a focused `#grownup-btn` like `#book-btn` (Enter on it opens the Gate, not Play).
  - [x] `registerServiceWorker({ canApplyUpdate })`: extend to `!started && $('sticker-book').hidden && $('gate').hidden && $('grownup').hidden`, so an update never reloads the page while a Grown-up is in the Area.
  - [x] `css/style.css`: `.grownup-btn` absolutely positioned in a corner of `#start` — **top-right** recommended (bottom-left is the speech bubble, the 📒 button sits under ▶), respecting `env(safe-area-inset-top/right)`; small (≈ 40px), low contrast (`opacity: 0.35`, no shadow, transparent background) but tappable. `#gate .gate-card` / `#grownup .grownup-card`: white card, readable adult font size (≈ 20–24px), `max-height: 90vh; overflow-y: auto; touch-action: pan-y;` (body has `touch-action: none` and `user-select: none`, so the Area must opt back in to scroll on a small/landscape iPad). Keep the existing tokens (`--ink`, `--card`, `--shadow`, `--font`).
- [x] **Task 8: Release bookkeeping** (AC: all)
  - [x] `npm run precache` → adds `js/logic/gate.js`, `js/platform/diagnostics.js`, `js/ui/gate.js`, `js/ui/grownup.js` to `precache.json` (`test/release.test.js` fails otherwise).
  - [x] Start the r2 entry: `sw.js` `const RELEASE = 'r2';` and a new top entry in `CHANGELOG.md`: `## r2: Time to land (in progress)` with a "What changed" bullet for the Gate + Grown-up Area and "What to watch for: can the Grown-up find the ⚙️ entry (top-right of the start screen)? Is the footer's release/storage/install info right on the iPad?" (`release.test.js` requires RELEASE == top heading; r1's entry stays below unchanged.) Story 2.4 finalizes the heading.
  - [x] README: add a "Grown-up Area" row/line (how to open it; what the footer shows) and add the new files to the Files section.
  - [x] `npm test` green (all existing tests + new `gate`, `diagnostics`, storage write-failure tests). `test/missions.test.js` untouched.
- [x] **Task 9: Manual check (Matt)** (AC: 1–4). Tick only what was actually run.
  - [x] Local (`npm start`, 127.0.0.1:4173): entry visible but discreet; Gate shows a teen word + 4 numerals; wrong tap / ✕ / background / Esc all close silently; reopening shows a new number; correct tap opens the Area; footer shows `dev`, `live`, storage status, "Not installed" warning, counts matching the Sticker Book; Enter on the start screen still starts Play; B still opens the Sticker Book; Tab+Enter can operate the Gate.
  - [x] Preview (`/flyingtolearn/next/`): footer shows `r2-<sha>` and `next`; on the installed iPad Preview: `Installed: yes`, storage `persisted`; no CSP violations in the console.

## Dev Notes

### Scope and what this story is NOT
- **No Session Timer** (Story 2.2 fills the settings placeholder), **no landing / lock** (Story 2.3), **no progress table** (Story 5.1). Don't add `js/logic/session.js` here.
- **No new voice lines, no sfx** for the Gate or Grown-up Area (AC 2: nothing spoken). `js/lines.js` unchanged, so no `npm run voice`.
- **No change to gameplay, Missions, Stickers or Skill Records.** `js/missions.js`, `js/lines.js`, `test/missions.test.js` untouched.
- **No saved-data schema change.** The Gate doesn't persist anything (no lockout counter). The only storage change is the in-memory `writeFailed` status flag.
- Entry point is on the **start screen only** (AC 1). Not on the picker, not mid-Mission.

### Current state of the files being touched (verified 2026-12-10, `next` @ `d5007d0`, r1 live)
- **`index.html`:** CSP meta first in head (must stay byte-identical; `release.test.js` checks it). `#start` overlay holds `.title-art`, `#start-btn` (▶, `.big-btn`), `#book-btn` (📒, `.round-btn.book-btn`), `.hint`. Overlays: `#hud`, `#bubble` (bottom-left, z-index 20), `#start`, `#sticker-book`, `#picker`, `#sticker`. No inline scripts/handlers (CSP has no `script-src` exception — keep it that way: no `onclick=` attributes, no inline `<script>`).
- **`js/main.js` (1046 lines):** `show(id)` at `:137` toggles `['start','picker','sticker','sticker-book']`. Start-screen controls `:905–982`: `started`, `primeAudio()`, `openBook()`/`closeBook()` (with `bookReadyAt` 400 ms guard and bubble hide), `begin()`. `#start` click → `begin()` unless the target is inside a button (`:968`). Global `keydown` at `:1005`: Sticker Book branch first, then `!started` branch (Enter/Space → `begin()` unless `#book-btn` focused; B → `openBook()`), then picker/sticker/Esc. Last line `:1046`: `registerServiceWorker({ canApplyUpdate: () => !started && $('sticker-book').hidden })`. `store` may be `null` if `getStore()` threw (`:26–31`); `owned()` falls back to `localOwned`.
- **`js/platform/storage.js`:** `createStore()` → `{ load, reload, get, update, isReadOnly, status }`; `status()` = `{ readOnly, reason, channel }`. Reasons come from `parseSave` (`'corrupt'`, `'newer'`; `'missing'` is not read-only) plus `'unreadable'`, `'migration-failed'`. `requestPersist()` only *requests* and logs; nothing reads `navigator.storage.persisted()` yet → Task 3.
- **`js/platform/channel.js`:** `getChannel()` (memoized), `saveKey`, `backupKey`, `repairKey`. Use `getChannel()` for the footer and `readDiagnostics`.
- **`sw.js`:** `RELEASE = 'r1'`, `BUILD = '__BUILD__'` (CI stamps short sha), `CACHE = 'ftl-' + CHANNEL + '-' + RELEASE + '-' + BUILD`. Activate deletes only this channel's other caches, so normally exactly one `ftl-<channel>-*` cache exists; two while an update waits. Live and Preview share one origin's CacheStorage → filter by channel prefix.
- **`js/ui/sticker-book.js`:** the existing UI-module pattern to copy: header comment, one exported `render…(el, snapshot, opts)`, builds DOM with `createElement`/`textContent`, no storage/audio imports.
- **`css/style.css`:** tokens in `:root`; `.overlay` = fixed full-screen flex column, translucent sky, `z-index: 10`, **no overflow handling**; `.round-btn` 64px white circle; `.book-btn` 80px; `[hidden] { display:none !important }`; landscape/short-screen media query hides `.hint`.

### What must be preserved
- Start screen behaviour from 1.3/1.5: Play only from ▶ / empty-space tap / Enter / Space; B and 📒 open the Sticker Book; `unlockAudio()` runs synchronously inside the Play gesture (don't put any `await` before `primeAudio()`).
- The SW update rule (FR-17): updates apply only on the start screen before Play. Adding the Gate/Area must not create a path where `canApplyUpdate` is true mid-Session, and should not reload under the Grown-up (Task 7).
- Sticker Book open/close from start and picker; keyboard parity; 🏠/Esc abort; all flight/voice behaviour.
- Store semantics: read-only never writes; snapshot is frozen; nothing throws at the Pilot.

### Architecture guardrails (D7, D10, layers)
- **D7:** the Gate is a UX lock, not security. Pure `js/logic/gate.js`, number 11–19 spelled out, 4 numeral choices including the digit-swap. Wrong tap simply closes it: no sound, no lockout. No auth, no hashing, nothing stored.
- **D10 footer:** release id, channel, storage status (persisted / read-only), record counts — for on-device diagnosis without any monitoring. Validation I1: install status from `navigator.standalone` / display-mode.
- **Layers:** `logic/gate.js` pure (no DOM, no `Math.random()` call — injected `rng`); browser probes only in `platform/diagnostics.js`; `ui/gate.js` + `ui/grownup.js` build DOM from snapshots and never import `logic/save.js` or `platform/storage.js`; `main.js` is the only wiring point (direct calls, no event bus).
- **Privacy/CSP:** no network calls. `caches.keys()` and `navigator.storage.persisted()` are local. CSP unchanged.
- **Logging:** `console.error('[ftl]', …)` / `console.info('[ftl]', …)`; no `console.log`.

### Edge cases (easy to miss)
- **11's digit-swap is 11.** Without handling it the Gate shows only 3 distinct choices (or a duplicate button). Test it explicitly.
- **Answer position must vary** — shuffle with `rng`; test that each index occurs.
- **Keyboard fall-through:** with the Gate open, Enter must not start Play and B must not open the Sticker Book (they're on the `!started` branch). Handle `#gate`/`#grownup` first in `keydown`, and don't `preventDefault()` there except Escape.
- **Opening tap lands on a choice:** on iPad a tap's `click` can't hit a not-yet-rendered button, but a fast double-tap or key repeat can; the `gateReadyAt` guard (and `e.repeat` ignore) handles it.
- **Background tap vs card tap:** dismiss only when `e.target === $('gate')` (the overlay itself), not on taps inside the card (e.g. the text).
- **The opening click must not bubble to `#start`**: already ignored there because it's a button, but stopPropagation anyway.
- **`store === null`:** the Area must still open and say storage failed to start; counts from `localOwned`.
- **`caches` missing** (old Safari without SW, insecure context) → `dev`. **Other channel's caches** (Preview caches visible from Live, same origin) must be ignored.
- **Two caches** while an update waits → show both (current + pending); don't guess "newest" as current.
- **`navigator.storage.persisted` missing** (older Safari) → `unknown`, not `not persisted`.
- **Read-only wins** over persisted in the storage label.
- **Async diagnostics** resolve after the Area was closed → don't re-show it; only re-render if still visible.
- **Small/landscape screens:** the Area must scroll (card `overflow-y: auto` + `touch-action: pan-y`); body disables touch scrolling globally.
- **Pilot taps the entry:** he sees text he can't read and four numbers; any wrong tap just returns to start — silent and harmless. (A random tap still passes 1 time in 4; see Questions for Matt.)

### Testing standards
- `node --test test/*.test.js`; `node:test` + `node:assert/strict`; seeded RNG from `test/helpers/seeded.js`; no third-party libs; no DOM/browser tests (UI covered by Task 9). Property-test the generator (FR-3 style: many seeds, invariants).
- Storage tests use `test/helpers/fake-storage.js` and the `quiet()` console helper pattern in `test/storage.test.js` (write-failure paths log errors).
- `test/release.test.js` must stay green: precache drift (run `npm run precache`), RELEASE == top CHANGELOG heading, CSP unchanged.

### Project Structure Notes
- **New:** `js/logic/gate.js`, `js/ui/gate.js`, `js/ui/grownup.js`, `js/platform/diagnostics.js`, `test/gate.test.js`, `test/diagnostics.test.js`.
- **Edited:** `index.html` (body only), `js/main.js` (imports, `show`, gate/area handlers, keydown, `canApplyUpdate`), `js/platform/storage.js` (`writeFailed`), `css/style.css`, `sw.js` (RELEASE → r2 only), `precache.json`, `CHANGELOG.md`, `README.md`, `test/storage.test.js`, `_bmad-output/implementation-artifacts/deferred-work.md`, `sprint-status.yaml`, this story file.
- Matches the architecture tree (`logic/gate.js`, `ui/gate.js`, `ui/grownup.js`, `test/gate.test.js`). `platform/diagnostics.js` + `test/diagnostics.test.js` are additions consistent with the platform-layer rule (the tree didn't name where footer probes live).
- `main.js` grows by roughly 60–80 lines of wiring. Acceptable (it's the app controller); keep rendering in `ui/*` and logic in `logic/*` so the Release 4 split stays easy.

### Previous story intelligence (Epic 1)
- Reviews of 1.2–1.4 caught manual checks ticked without being run. **Tick only what you ran**; leave Task 9 to Matt.
- Old-Safari constraints: no `Object.hasOwn`, `.at()`, `structuredClone`, top-level `await`. Optional chaining is fine (already used).
- Every new shipped file must be in `precache.json` (`npm run precache`), or CI goes red.
- CHANGELOG pattern: a release entry starts as `## r<N>: <title> (in progress)` in its first story (1.1 did this for r1) and is finalized in the release story.
- 1.3 added the `bookReadyAt` guard and the "stopVoice + hide bubble" close pattern — reuse both for the Gate.
- 1.5 `canApplyUpdate` uses overlay visibility to mean "still on the start screen"; extend it, don't replace it.
- Deferred item from 1.2 review (write failures not in `status()`) was explicitly parked for "the Grown-up Area read-only/notice work" → Task 4.
- From memory: if the Pages deploy fails with "no artifact", dispatch a fresh workflow run; don't re-run the failed one.

### Git intelligence
- Recent: `d5007d0 docs: close story 1.6 and epic 1`, `3bd84f3 feat: service worker kill switch and deploy guard…`, `7419099 feat: open the Sticker Book from the Mission Picker`. Style: `feat: grown-up gate and grown-up area (story 2.1)`. Flow: feature branch → merge into `next` (Preview) → Matt playtests; `main` only at Story 2.4. Commit only when Matt asks.

### Latest technical notes
- `navigator.storage.persisted()` / `persist()`: in Safari since 15.2; absent on older iPads → treat as unknown. In a home-screen web app Safari typically grants persistence; in a tab it may report `false`.
- iOS home-screen detection: `navigator.standalone === true` (iOS-only, still supported); elsewhere `matchMedia('(display-mode: standalone)').matches`. Check both.
- `CacheStorage.keys()` resolves names in creation order; available from the page (not only the SW) in secure contexts (`https:` and `127.0.0.1`).
- No libraries involved; no version research needed (zero-dependency project).

### Project Context Reference
All rules in `_bmad-output/project-context.md` apply: zero dependencies, no build step; CSP stays exact; named exports, `.js` in imports; pure logic with injected `rng`; only `platform/storage.js` touches `localStorage`; UI never imports storage/save; `[ftl]` logging, nothing throws at the Pilot; no negative sfx or failure states; every button has an `aria-label`; never edit `test/missions.test.js`; one feature per Release; commit only when Matt asks.

### References
- [Source: _bmad-output/planning-artifacts/epics.md#Story 2.1] — ACs
- [Source: _bmad-output/planning-artifacts/epics.md#Story 2.3] — Gate reused to clear the lock (design the pass path for it)
- [Source: _bmad-output/planning-artifacts/epics.md#Story 2.4] — r2 playtest: "Gate can't be passed by tapping randomly"; "can the Grown-up find the Gate entry"
- [Source: _bmad-output/planning-artifacts/architecture.md#D7] — Gate design, CSP
- [Source: _bmad-output/planning-artifacts/architecture.md#D10] — footer diagnostics
- [Source: _bmad-output/planning-artifacts/architecture.md#Validation Issues Addressed] — I1 install status in footer
- [Source: _bmad-output/planning-artifacts/architecture.md#Project Structure & Boundaries] — `logic/gate.js`, `ui/gate.js`, `ui/grownup.js`, `test/gate.test.js`
- [Source: _bmad-output/planning-artifacts/architecture.md#D9] — cache name format, update only at start
- [Source: _bmad-output/project-context.md] — all implementation rules
- [Source: _bmad-output/implementation-artifacts/deferred-work.md] — 1.2 review: write failures not in `status()`
- [Source: _bmad-output/implementation-artifacts/1-5-installs-to-the-home-screen-plays-offline-updates-only-at-start.md] — `canApplyUpdate`, cache naming, old-Safari notes

## Dev Agent Record

### Agent Model Used

Claude Sonnet 5.5

### Debug Log References

### Completion Notes List

- Ultimate context engine analysis completed - comprehensive developer guide created.
- Implemented Tasks 0-8 on branch `feat/2-1-grownup-gate` (from `next`). `npm test`: 113 pass (new: gate, diagnostics, storage write-failure).
- Gate pass path is `onGatePass()` in `main.js` (reusable by Story 2.3). Gate/Area ignore keys other than Escape so native Tab/Enter work; opening tap is guarded by `gateReadyAt` (400 ms).
- `sw.js` RELEASE bumped to `r2`, so `test/sw.test.js` expectations of `ftl-*-r1-abc1234` were updated to `r2`.
- Task 9 local checks run and passed by Matt (2026-12-11). Preview / iPad check confirmed by Matt on the iPad (footer showed r2-88aa7a3, Installed: yes, storage persisted). Committed and merged into `next` (88aa7a3).

### File List

- js/logic/gate.js (new), js/platform/diagnostics.js (new), js/ui/gate.js (new), js/ui/grownup.js (new)
- js/main.js, js/platform/storage.js, index.html, css/style.css, sw.js, precache.json, CHANGELOG.md, README.md
- test/gate.test.js (new), test/diagnostics.test.js (new), test/storage.test.js, test/sw.test.js
- _bmad-output/implementation-artifacts/deferred-work.md, sprint-status.yaml, this story file

### Change Log

- 2026-12-11: Implemented Grown-up Gate, Grown-up Area, diagnostics footer, store `writeFailed` flag; started r2 release entry.
