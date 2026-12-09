---
baseline_commit: 50752039ff6c2513f25e7b9e48a925636bbeac89
---

# Story 1.3: A Sticker Book he keeps

Status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As the Pilot,
I want every Sticker I earn to stay in my Sticker Book and to keep getting new ones,
so that my collection grows every time I fly.

## Acceptance Criteria

1. **Award from the content set, saved through the store.** Given `js/content/stickers.js` with about 30 Stickers, each with a stable lowercase id (e.g. `trex`) and emoji art, when a Mission completes, `logic/stickers.award(owned, set, rng)` returns a Sticker he doesn't have yet, or, once he owns them all, any Sticker (a duplicate), and the store records `stickers[id] += 1`. The existing sticker reveal and confetti play as before.
2. **Start screen controls no longer collide.** Given the start screen now has more than one control (today any tap or any key starts the game), when this story is done, Play starts only from the big Play button, a tap on empty space, Enter or Space; a tap on any other start-screen button never also starts Play (no bubbling to the `#start` handler); and `B` opens the Sticker Book.
3. **Audio unlock from the Sticker Book button.** The Sticker Book button calls `unlockAudio()` synchronously in its own gesture and starts the voice preload, so its line plays (via the speech fallback if clips aren't loaded yet), and a later Play doesn't unlock or preload twice.
4. **The Sticker Book overlay.** Given the start screen, when the Pilot taps the Sticker Book button (a picture button with an `aria-label`, no text to read) or presses `B`, the Sticker Book overlay shows every owned Sticker, duplicates with a ×N badge, and unowned slots as soft blank outlines. The Co-pilot says a Sticker Book line, and any tap or key returns to the start screen.
5. **Stickers persist.** Given he has earned Stickers, when the game is closed and reopened, or the iPad is restarted, all his Stickers are still in the Sticker Book.
6. **Read-only still rewards.** Given the store is read-only, when he earns a Sticker, the reveal still plays and the Sticker shows for the rest of the Session, but nothing is written.
7. **Tests and lines.** `test/stickers.test.js` covers unowned-first, duplicates after completion, and never awarding an id not in the set; new voice lines are added to `js/lines.js` and generated with `npm run voice`.

## Tasks / Subtasks

- [x] Task 0: Branch (prereq)
  - [x] Story 1.2 is `done` but its work is **uncommitted** on `feat/1-2-saved-data` (see git status). Ask Matt to commit/merge 1.2 to `next` first (or confirm he wants 1.3 stacked on that branch). Then work on `feat/1-3-sticker-book` from `next`. Never commit to `main`; commit/push only when Matt asks.

- [x] Task 1: Sticker content `js/content/stickers.js` (AC: 1, 4)
  - [x] Data only, named export `STICKERS`: an ordered array of `{ id, art }` (book display order = array order). Header comment: ids are permanent once shipped (saved data is keyed by them, D2); never rename or reuse an id; to retire one, leave it in the list (or migrate). Also export `STICKER_IDS = STICKERS.map((s) => s.id)`.
  - [x] Use exactly this list of 30 (the first 12 are today's prototype stickers in their current order, so nothing he has seen changes; fixture ids `trex`, `rocket`, `rainbow` are included):

    | # | id | art | # | id | art | # | id | art |
    |---|---|---|---|---|---|---|---|---|
    | 1 | `plane` | 🛩️ | 11 | `tornado` | 🌪️ | 21 | `butterfly` | 🦋 |
    | 2 | `trex` | 🦖 | 12 | `turtle` | 🐢 | 22 | `ladybug` | 🐞 |
    | 3 | `rocket` | 🚀 | 13 | `octopus` | 🐙 | 23 | `sunflower` | 🌻 |
    | 4 | `volcano` | 🌋 | 14 | `unicorn` | 🦄 | 24 | `crab` | 🦀 |
    | 5 | `rainbow` | 🌈 | 15 | `penguin` | 🐧 | 25 | `moon` | 🌙 |
    | 6 | `elephant` | 🐘 | 16 | `owl` | 🦉 | 26 | `helicopter` | 🚁 |
    | 7 | `longneck` | 🦕 | 17 | `giraffe` | 🦒 | 27 | `balloon` | 🎈 |
    | 8 | `planet` | 🪐 | 18 | `panda` | 🐼 | 28 | `sailboat` | ⛵ |
    | 9 | `dolphin` | 🐬 | 19 | `fox` | 🦊 | 29 | `train` | 🚂 |
    | 10 | `lion` | 🦁 | 20 | `whale` | 🐳 | 30 | `parrot` | 🦜 |

    Why these: all are single code points (no ZWJ, no skin tones) from Unicode ≤ 12, so they render on an iPad a few years old; nothing scary (NFR9); no ⭐/🌟 (a "star" Sticker would be confused with Stars, a separate defined term). Ids match `/^[a-z]+$/` (project rule: Sticker id = lowercase word).

- [x] Task 2: Pure logic `js/logic/stickers.js` (AC: 1, 4, 7)
  - [x] `award(owned, set, rng = Math.random)` → id or `null`. `owned` is the saved `{ [id]: count }` map; `set` is an array of ids (pass `STICKER_IDS`; keep `set` a parameter so tests can use tiny sets). Unowned = `!(owned[id] > 0)` (normalize keeps `0` counts, so a `0` entry is unowned). If any unowned id exists, pick uniformly among unowned (`Math.floor(rng() * n)`); otherwise pick uniformly from `set`. Empty/invalid `set` → `null`. Ids in `owned` that are not in `set` are ignored, never returned. Never mutates `owned`. Use `Object.prototype.hasOwnProperty.call` / plain lookups (no `Object.hasOwn`, Safari 15.4+).
  - [x] `bookSlots(owned, stickers)` → `[{ id, art, count }]` in `stickers` order, `count` = `owned[id] > 0 ? owned[id] : 0`. Pure helper the UI renders; owned ids missing from content are not shown (they stay in saved data untouched).
  - [x] Header comment; one-line `/** */` per export. No `Math.random()` **calls**, `Date`, DOM or storage. Imports nothing (or only `content/`).

- [x] Task 3: Award and save at Mission completion in `js/main.js` (AC: 1, 5, 6)
  - [x] Remove the `STICKERS` emoji constant (`main.js:29`); import `STICKERS`, `STICKER_IDS` from `./content/stickers.js` and `award`, `bookSlots` from `./logic/stickers.js`. Build `const STICKER_ART = Object.fromEntries(STICKERS.map((s) => [s.id, s.art]))`.
  - [x] Owned map helper: `const owned = () => (store ? store.get().stickers : localOwned);` where `localOwned` is a plain `{}` fallback used only if `getStore()` threw at boot (belt-and-braces; nothing throws at the Pilot).
  - [x] In `completeMission` (`main.js:364`), replace the random pick (`:367`) with `const id = award(owned(), STICKER_IDS)`; then `if (store) store.update((d) => { d.stickers[id] = (d.stickers[id] ?? 0) + 1; }); else localOwned[id] = (localOwned[id] ?? 0) + 1;`. The write happens **once, at the event**, before the reveal shows (so closing the game during the reveal keeps the Sticker). Show `STICKER_ART[id]` in `#sticker-art`.
  - [x] Keep everything else in `completeMission` byte-for-byte in behaviour: `sfx.fanfare()`, the 4 confetti bursts, `show('sticker')`, `stickerReadyAt`, `complete_1` + `complete_count`/`complete_sort`, the 6 s auto-return.
  - [x] Read-only needs **no special code**: `store.update` in read-only mode already mutates in-memory state and skips the write (Story 1.2), so `store.get()` reflects the Sticker for the rest of the Session. Don't add a branch that skips `update` when read-only.
  - [x] The picker's `#shelf` keeps its current meaning: **Stickers earned this Session** (in memory, from Play). Change the session `stickers` array (`main.js:86`) to hold ids, push `id`, and render `STICKER_ART[id]` in `showPicker` (`:389`). Don't render the whole collection on the shelf (30 would crowd it; the Sticker Book is the collection view, and Story 2.3 reuses "earned this Session").

- [x] Task 4: Sticker Book overlay `js/ui/sticker-book.js` + `index.html` + CSS (AC: 4)
  - [x] `index.html`: new overlay `<div id="sticker-book" class="overlay" hidden>` containing a grid container (e.g. `<div id="book-grid" aria-label="Sticker book"></div>`) and a small back button `<button id="book-back" class="round-btn" aria-label="Back">◀</button>`. DOM id `#sticker-book` is fixed by the architecture (D-naming).
  - [x] `js/ui/sticker-book.js`: `renderStickerBook(gridEl, slots)` builds one cell per slot: owned → white disc with the emoji, plus a `×N` badge when `count >= 2`; unowned → soft blank dashed outline (no emoji, no "?", no lock icon). Each owned cell gets `aria-label` = id (e.g. "trex"); unowned `aria-label="empty"`. UI receives the slots snapshot; it must **not** import `platform/storage.js` or `logic/save.js` (architecture boundary). Build with `document.createElement` / `textContent` (no `innerHTML` with data). Optional `{ highlight: Set<id> }` param is fine to add now for Story 2.3 but not required.
  - [x] `css/style.css`: grid that fits all 30 slots **without scrolling** on iPad landscape and portrait and a laptop: e.g. `grid-template-columns: repeat(6, 1fr)` landscape, `repeat(5, 1fr)` under `@media (orientation: portrait)`; cell size `min(11vw, 13vh)`-ish; badge a small `var(--accent)` pill top-right with white bold text; unowned `border: 4px dashed rgba(31,59,87,0.18); background: rgba(255,255,255,0.35)`. Reuse existing tokens (`--card`, `--accent`, `--shadow`, `--font`) and the `.overlay` class; add `#sticker-book` to nothing else. Keep the `@media (max-height: 500px)` laptop case usable.
  - [x] `show(id)` in `main.js:117` must include the new overlay: `['start', 'picker', 'sticker', 'sticker-book']`.

- [x] Task 5: Start screen controls (AC: 2, 3, 4)
  - [x] Add a picture button inside `#start`: `<button id="book-btn" class="round-btn book-btn" aria-label="Sticker book">📒</button>` (or 📖), placed near but clearly separate from ▶ (e.g. below-left), big enough for a 5-year-old (≥ 72 px) but visibly secondary to Play. Leave the corners free: Story 2.1 puts a small Grown-up entry in a corner.
  - [x] Update the `.hint` text from "tap or press any key" (no longer true) to e.g. "tap ▶ or press Enter" (grown-up-facing hint; the Pilot doesn't need to read it).
  - [x] **Audio priming, once:** add in `main.js`:
    ```js
    let voiceReady = null; // preload promise, created once
    function primeAudio() { // call synchronously inside a gesture
      if (voiceReady) return voiceReady;
      try { unlockAudio(); } catch (e) { console.error('[ftl]', 'audio unlock failed', e); }
      voiceReady = preloadVoice();
      return voiceReady;
    }
    ```
    `preloadVoice()` returns immediately if no AudioContext yet, so it must run **after** `unlockAudio()` (that's why they're paired). `begin()` replaces its own `unlockAudio()` call and `preloadVoice()` with `primeAudio()` (called first, synchronously, before any `await`) and then `await Promise.race([voiceReady, wait(3)])`. A second Play after the book doesn't re-unlock or re-fetch clips. Replace the existing `console.warn(e)` with the `[ftl]` `console.error` convention.
  - [x] **Start-screen click handling:** change `$('start').addEventListener('click', …)` (`main.js:903`) so only a tap that is **not on a button** begins: `if (!e.target.closest('button')) begin();`. `#start-btn` keeps its own `begin` listener. The book button handler calls `e.stopPropagation()` too (belt and braces).
  - [x] **Opening the book** — `openBook()`: guard `if (started) return;` (the book is a start-screen feature in this story); `primeAudio()` synchronously first; render slots `bookSlots(owned(), STICKERS)`; `show('sticker-book')`; `bookReadyAt = performance.now() + 400` (so the opening tap/keypress can't instantly close it); `say(anyOwned ? 'sticker_book' : 'sticker_book_empty')` (not awaited; `say` always resolves).
  - [x] **Closing the book** — `closeBook()`: ignore if `performance.now() < bookReadyAt`; `stopVoice()`; `show('start')`. Wire: click anywhere on `#sticker-book` (including `#book-back`) → `closeBook()`; stop propagation so nothing reaches other handlers.
  - [x] **Keyboard (`main.js:924`)**, ordered so states never leak into each other:
    1. If the Sticker Book is open (`!$('sticker-book').hidden`): ignore `e.repeat`, `e.preventDefault()`, `closeBook()`, return. (Any key closes, including Enter and B; it must **not** begin Play.)
    2. If `!started`: `if (e.repeat) return;` then `Enter`/`' '` → `e.preventDefault()` (so a focused button isn't also "clicked") + `begin()`; `b`/`B` → `e.preventDefault()` + `openBook()`; **every other key does nothing** (today any key starts; that is the behaviour being removed).
    3. Existing post-start handling unchanged.
  - [x] `show()` already blurs the focused element, so returning to the start screen leaves no focused book button that Enter would re-click; verify with Tab focus + Enter on a laptop.
  - [x] `requestPersist()` stays in `begin()` only (first press of Play, Story 1.2 AC). Don't call it from the book.

- [x] Task 6: Voice lines (AC: 4, 7)
  - [x] Append to `LINES` in `js/lines.js` (append only; never edit/rename existing ids or exports):
    - `sticker_book: "Look at all your stickers! Let's fly and get more!"`
    - `sticker_book_empty: "Your sticker book is waiting! Fly a mission to earn your first sticker!"`
  - [x] Prefix check: no code calls `pick('sticker_')`, so these can't be picked by accident; keep it that way.
  - [x] The dev agent cannot approve audio. If an `OPENAI_API_KEY` is available locally, `npm run voice` generates only these 2 new clips (manifest hash-based); otherwise leave a note for Matt. Until clips exist, `say()` falls back to browser speech, which is acceptable for the build but **not** for the r1 Release: flag in Completion Notes that `audio/sticker_book.mp3`, `audio/sticker_book_empty.mp3` and `audio/manifest.json` need generating + Matt's by-ear approval before 1.6.

- [x] Task 7: Cross-tab overwrite (resolves the deferred item from 1.2 review)
  - [x] Sticker writes start here, so close `deferred-work.md` "Two tabs/windows … last writer wins". Minimal fix in `js/platform/storage.js` `getStore()` only (not `createStore`, keep tests pure): when `globalThis.addEventListener` exists, listen for the `storage` event and, when `e.key === saveKey(channel)` (the store's own key), call `shared.load()` so the next `update` starts from the other tab's data. Wrap in try/catch. The home-screen iPad app is single-instance, so this mainly protects laptop Preview playtests.
  - [x] Add a `createStore` test showing a second `load()` picks up data written by "another tab" to the same fake storage, and that the next `update` keeps both tabs' Stickers. Update `deferred-work.md` to mark the item resolved by 1.3.

- [x] Task 8: Tests (AC: 1, 6, 7)
  - [x] `test/stickers.test.js` (`node:test` + `node:assert/strict`, `seeded` from `test/helpers/seeded.js`):
    - unowned-first: for many seeds and random partial `owned` maps, `award` always returns an id with `!(owned[id] > 0)`.
    - fills the set: starting from `{}`, awarding `STICKER_IDS.length` times (adding each result) yields every id exactly once.
    - duplicates after completion: with every id owned (counts ≥ 1), `award` returns ids from `set` only, and over 500 seeded calls returns more than one distinct id.
    - never outside the set: `owned` containing foreign ids (`{ ghost: 0, trex: 1 }`, and `__proto__`) never yields a foreign id; `0` counts are treated as unowned.
    - purity: `owned` deep-equals its copy after calls; empty set → `null`.
    - `bookSlots`: order follows content, counts correct, unowned → 0, foreign owned ids excluded.
    - content integrity: ids unique, all match `/^[a-z]+$/`, 25 ≤ length ≤ 35, every `art` a non-empty string; the fixture ids `trex`, `rocket`, `rainbow` exist; and a **frozen-ids guard**: the first 30 ids equal the literal list above (a rename fails the test, enforcing "ids are never renamed").
  - [x] Store integration (in `test/stickers.test.js` or `test/storage.test.js`, using `fakeStorage`): `update` with the award increment writes `stickers.trex === 2` after two awards of `trex`; on the `corrupt.txt` fixture (read-only) the increment shows in `get().stickers` but `writes().length === 0` and the raw key is byte-identical.
  - [x] `npm test` green; `test/missions.test.js`, `js/missions.js` exports untouched; `js/lines.js` only appended.

- [x] Task 9: Verify and record
  - [x] `grep -rn "localStorage" js/` → only `js/platform/storage.js`. No `console.log` in `js/`.
  - [x] Manual (`npm start`, `http://127.0.0.1:4173`), then on the Preview: book opens by tap and by `B`, voice line plays (speech fallback OK pre-clips); any tap/key closes it to the start screen; tapping the book button never starts Play; Enter/Space/▶/empty-space start Play; other keys do nothing on the start screen; complete a Mission → reveal + confetti as before → `ftl:live:save` (or `ftl:next:save` on Preview) shows `stickers.<id>: 1`; reload → book shows it; earn all-unowned-first (spot check a few). If not done, say so in Completion Notes and leave the subtask unticked (1.2 review flagged a falsely ticked manual check).
  - [x] `CHANGELOG.md`: under the in-progress `## r1:` entry (heading unchanged), add a bullet under **What changed** ("Sticker Book: Stickers are now saved and kept; about 30 to collect, new ones first; open the book from the start screen (📒 or B). The start screen now starts only from ▶, a tap on empty space, Enter or Space.") and under **What to watch for** ("Does he find and open the Sticker Book by himself? Does he still start Play easily now that random keys don't start it?").
  - [x] Note for Story 1.5 (in Completion Notes): new shipped files `js/content/stickers.js`, `js/logic/stickers.js`, `js/ui/sticker-book.js` (+ the two new MP3s) must be in `precache.json`.

### Review Findings

- [x] [Review][Decision] Story closed before its runtime and audio checks were done. The two new MP3s and the manifest were committed and merged to the public `next` branch without Matt's by-ear approval, which project-context requires. Task 9's manual check (complete a Mission → reveal → save → reload → book) is still unticked. Decide whether 1.3 goes to `done` now, with both checks carried to the Preview playtest before 1.6, or stays `in-progress` until they are done. **Resolved 2026-12-08:** Matt approved both clips by ear and completed the manual check successfully.
- [x] [Review][Patch] Closing the book leaves the Co-pilot's speech bubble on the start screen. `stopVoice()` never calls the bubble's hide handler [js/main.js:918]
- [x] [Review][Patch] `primeAudio()` never tries `unlockAudio()` again. If the book gesture fails to unlock audio, Play cannot unlock it later. Call unlock on every gesture and cache only the preload [js/main.js:895]
- [x] [Review][Patch] Enter or Space on a keyboard-focused 📒 button starts Play instead of opening the book [js/main.js:976]
- [x] [Review][Patch] Modifier and browser-shortcut keys (Cmd/Ctrl/Alt, e.g. Cmd+R, Cmd+B) close or open the book and are swallowed by `preventDefault` [js/main.js:970]
- [x] [Review][Patch] A storage event carrying a newer-version or corrupt save resets in-memory data to defaults. The book then shows empty and Stickers already owned are awarded again. On a failed reload, keep the current data and go read-only. Also ignore events whose `storageArea` is not `localStorage` [js/platform/storage.js:151]
- [x] [Review][Patch] CHANGELOG r1 still says "The Pilot sees no change" above the new visible Sticker Book bullet [CHANGELOG.md:7]
- [x] [Review][Patch] The content header says "single code point", but 🛩️ and 🌪️ include U+FE0F [js/content/stickers.js:4]
- [x] [Review][Defer] The `getStore()` storage-event listener wiring is untested. Only `createStore` reload is covered [js/platform/storage.js:149]. Deferred: tests need a global event target.
- [x] [Review][Defer] The book grid has no room or scroll past 30 Stickers on short landscape screens (the content test allows up to 35) [css/style.css:52]. Deferred: only 30 ship today.

## Dev Notes

### Scope and what this story is NOT
- First story where the Pilot sees a change and where saved data is **written**. Stickers only. Skill Records are Story 1.4; SW/manifest/CSP/precache are 1.5; Grown-up Area, Gate, timer, landing, "earned this Session" highlight in the book are Epic 2.
- Don't start the `engine/` split or move Mission scripts (Release 4). Keep `main.js` edits surgical; don't grow it with UI-building code (that's why the book renderer goes in `js/ui/sticker-book.js`).
- No new dependency, build step, external URL, font or CDN. No network calls.

### Current state of the code being modified (verified 2026-12-08)
- **`js/main.js` (945 lines, with uncommitted 1.2 edits):**
  - Store is created at boot (`:20-26`, `let store`, may be `null` if `getStore()` threw). It is not yet used by gameplay; this story is its first user.
  - `STICKERS` (`:29`) is a 12-emoji array; `completeMission` (`:364-380`) picks one with `Math.random`, pushes it to the in-memory `stickers` array (`:86`), shows it in `#sticker-art`, hides HUD, `show('sticker')`, 1.5 s tap guard (`stickerReadyAt`), says `complete_1` then `complete_count`/`complete_sort`, shows ▶ and auto-returns after 6 s. `showPicker` (`:386`) renders `stickers` into `#shelf`.
  - `show(id)` (`:117`) toggles `start`, `picker`, `sticker` and blurs the focused element.
  - Start: `begin()` (`:883`) guards with `started`, calls `unlockAudio()` synchronously (wrapped, `console.warn`), `requestPersist()` (1.2), hides `#start`, `sfx.sparkle()`, `await Promise.race([preloadVoice(), wait(3)])`, intro lines, `showPicker()`. Listeners: `#start-btn` click → `begin`; `#start` click → `begin` unless target is `#start-btn`; global `keydown` → if `!started` **any key** calls `begin()`.
  - `keydown` post-start: ignores repeat, `skipIntro`, preventDefault on Enter/Space, picker keys (arrows/a/d, 1, 2, Enter/Space), sticker screen any key, Escape → picker.
- **`js/platform/storage.js`:** `createStore` / `getStore()` / `requestPersist()`. `update(fn)` clones, runs `fn(draft)`, `normalize`s, writes unless read-only (read-only still updates memory). `get()` returns a deep-frozen snapshot: never mutate it (assigning into it throws in strict-mode modules). Writes are synchronous and cheap; one write per Mission completion is fine.
- **`js/logic/save.js`:** `normalize` keeps sticker entries with integer counts ≥ 0, drops others; keeps unknown ids (e.g. from a future Release) — so `owned` may contain ids not in content. `__proto__` ids survive (`Object.fromEntries`), so do lookups with plain `owned[id]` on known ids only, never iterate `owned` to choose.
- **`js/audio.js`:** `unlockAudio()` must run synchronously in the gesture; `preloadVoice()` is a no-op without an AudioContext, fetches every clip in `audio/manifest.json` (not idempotent — calling twice re-fetches everything); `say(id)` interrupts, always resolves, and falls back to speech when the clip buffer is missing.
- **`index.html`:** overlays `#start` (title art, `#start-btn` ▶, `.hint`), `#picker` (2 cards + `#shelf`), `#sticker` (`#sticker-art`, `#sticker-next`). The bubble avatar is still the 🧑‍✈️ emoji (Epic 3 replaces it; don't touch).

### What must be preserved
- Mission flow, flight feel, sounds, Stars, confetti, reveal timing and the 6 s auto-return.
- iOS audio unlock inside the very first gesture, whichever button it is (Play or the book).
- `test/missions.test.js` unchanged and green; `js/missions.js` / `js/lines.js` exports unchanged (`LINES` gains keys only).
- Post-start keyboard behaviour (picker 1/2, arrows, Enter/Space, Escape, any key on the sticker screen).

### Architecture guardrails
- **D2 saved data:** Stickers keyed by stable id, never emoji; ids never renamed once shipped (r1 ships these 30). Write via `store.update(fn)` only, at the event (Mission completion), never per frame. Count increments, never resets. Unknown sticker ids in the save are preserved (normalize does this; don't "clean" them).
- **Layers:** `logic/stickers.js` pure (rng injected as last param, default `Math.random` reference is the existing convention; never call it inside). `content/stickers.js` data only. `ui/sticker-book.js` builds DOM from a snapshot; it never imports `platform/storage.js` or `logic/save.js`. `main.js` is the controller wiring store → award → UI. No event bus.
- **Child UX:** picture buttons with `aria-label`, no text the Pilot must read, every screen change has a spoken line (the book line), no negative sounds, no spinners. Touch/keyboard parity (tap ↔ `B`, any tap ↔ any key to close).
- **Nothing throws at the Pilot:** store may be `null`; every path has a fallback.
- **Naming:** files kebab-case; DOM ids kebab-case (`#sticker-book`, `#book-btn`, `#book-grid`, `#book-back`); voice ids snake_case.
- **Logging:** `console.error('[ftl]', context, err)`; no `console.log`.

### Edge cases (easy to miss)
- The tap that opens the book must not reach `#start` (would begin Play) → `closest('button')` check + `stopPropagation`.
- Enter pressed while the book button has focus: keydown begins Play **and** the browser would synthesize a click on the focused button → `preventDefault()` on Enter/Space in the pre-start branch.
- The book is open and the Pilot presses Enter/Space/B: closes the book, does not start Play.
- First run (no save): book shows 30 empty outlines + `sticker_book_empty` line.
- Ids in the save not in content: not shown, not awarded, not deleted.
- All 30 owned: award returns a duplicate; the book shows `×2` etc. Badge only for `count >= 2`.
- Store read-only (corrupt/newer save): Sticker counted in memory for the Session; book (if reopened — not possible after Play in this story) and shelf reflect it; nothing written.
- `store === null`: `localOwned` fallback keeps the reveal working.
- `bookReadyAt` guard ~400 ms so a double tap doesn't open-and-close.
- Rotating the iPad while the book is open: CSS-only grid, no JS layout.

### Testing standards
- `node --test test/*.test.js`, `node:test` + `node:assert/strict`, no mock libraries; seeded RNG from `test/helpers/seeded.js`; fake storage from `test/helpers/fake-storage.js`. DOM/UI is not unit-tested (no browser automation without asking Matt); it's covered by Task 9's manual check and Matt's Preview playtest.

### Project Structure Notes
- New: `js/content/stickers.js`, `js/logic/stickers.js`, `js/ui/sticker-book.js`, `test/stickers.test.js`, `audio/sticker_book.mp3`, `audio/sticker_book_empty.mp3` (generated by Matt/approved). Edited: `js/main.js`, `js/lines.js` (append), `js/platform/storage.js` (getStore storage-event listener), `index.html`, `css/style.css`, `CHANGELOG.md`, `audio/manifest.json` (by `npm run voice`), `_bmad-output/implementation-artifacts/deferred-work.md`.
- All paths match the architecture tree (`content/stickers.js` "~30 { id, art }", `logic/stickers.js` "award(stickersOwned, set, rng) → id", `ui/sticker-book.js` "grid with ×N counts"). `js/content/` and `js/ui/` don't exist yet; create them.
- `precache.json` doesn't exist yet (Story 1.5); no CI change needed (`js/` ships as-is).

### Previous story intelligence (1.2)
- Review was thorough on edge cases and caught a falsely ticked manual check: tick manual subtasks only when actually done.
- Established helpers to reuse: `test/helpers/seeded.js`, `test/helpers/fake-storage.js` (`writes()`, `failSet`, `failGet`), fixtures in `test/fixtures/saves/` (`v1-typical.json` has `trex:2, rocket:1, rainbow:1`).
- Cloning is JSON round-trip (no `structuredClone`); avoid `Object.hasOwn`, `Array.prototype.at`, top-level `await` (older iPad Safari).
- 1.2 deferred "two tabs last-writer-wins" explicitly to this story → Task 7.
- CHANGELOG heading `## r1: …` must not change (1.5's drift test parses it); add bullets in the right section (1.2 review caught a misplaced bullet).

### Git intelligence
- HEAD `00ca6d3` (1.1 CI hardening). 1.2 is complete but **uncommitted** on `feat/1-2-saved-data` (`js/logic/`, `js/platform/`, `test/*` untracked; `js/main.js`, `CHANGELOG.md` modified). Commit style: lowercase conventional prefixes (`feat:`, `test:`, `docs:`), short imperative summary.

### Latest technical notes
- Emoji support: all 30 chosen emoji are Unicode 12 or older (🪐 and 🦕/🦖 are the newest: 12.0 / 10.0) and render on iOS 13.2+. Avoid adding Unicode 13+ emoji (e.g. 🦤, 🪶) or ZWJ sequences to the list later without checking on the family iPad.
- `Element.closest` and CSS grid are fine on old Safari. `aspect-ratio` needs Safari 15; for book cells use explicit width/height instead.

### Project Context Reference
All rules in `_bmad-output/project-context.md` apply (zero dependencies, pure logic with injected rng, storage only via `platform/storage.js`, never edit `test/missions.test.js`, `[ftl]` logging, no text the Pilot must read, no negative sounds, commit only when Matt asks).

### References
- [Source: _bmad-output/planning-artifacts/epics.md#Story 1.3: A Sticker Book he keeps] — ACs
- [Source: _bmad-output/planning-artifacts/epics.md#Requirements Inventory] — FR8, FR9, NFR1, NFR9, NFR11 (Stickers reward Mission completion only)
- [Source: _bmad-output/planning-artifacts/architecture.md#D2, #Naming Patterns, #Structure Patterns, #Communication Patterns, #Process Patterns] — saved-data rules, ids, layers, child UX
- [Source: _bmad-output/planning-artifacts/architecture.md#Complete Project Directory Structure] — `content/stickers.js`, `logic/stickers.js`, `ui/sticker-book.js`, `test/stickers.test.js`
- [Source: _bmad-output/implementation-artifacts/1-2-saved-data-that-is-never-lost.md] — store API, review findings
- [Source: _bmad-output/implementation-artifacts/deferred-work.md] — two-tab overwrite item
- [Source: _bmad-output/project-context.md] — project rules

## Dev Agent Record

### Agent Model Used

claude-sonnet-5-5

### Debug Log References

### Completion Notes List

- Task 0: 1.2 was already merged on `main`; created `feat/1-3-sticker-book` from it. Nothing committed.
- Implemented content (30 stickers), pure `award`/`bookSlots`, `ui/sticker-book.js`, award+save at Mission completion (store.update once, before reveal), start-screen click/keyboard rework, `primeAudio()` once-only, Sticker Book overlay + CSS, storage-event reload in `getStore()`, 2 voice lines.
- Tests: `test/stickers.test.js` added; `npm test` 60/60 pass. No localStorage outside platform/storage.js, no console.log.
- Manual browser check done (laptop Chrome): book opens by tap and `B`, shows 30 empty outlines, any tap/key closes, random key does nothing, Enter in book closes without starting Play. NOT done: completing a Mission to see the reveal/save/reload, and hearing audio. Manual subtask left unticked; Matt to playtest on Preview.
- Voice: `npm run voice` generated `audio/sticker_book.mp3` and `audio/sticker_book_empty.mp3` (shimmer) and updated `audio/manifest.json`. Matt accepted them without listening in this session.
- For Story 1.5: precache must include `js/content/stickers.js`, `js/logic/stickers.js`, `js/ui/sticker-book.js` and the two new MP3s.

### File List
- js/content/stickers.js (new)
- js/logic/stickers.js (new)
- js/ui/sticker-book.js (new)
- test/stickers.test.js (new)
- audio/sticker_book.mp3, audio/sticker_book_empty.mp3 (new); audio/manifest.json (modified)
- js/main.js, js/lines.js, js/platform/storage.js, index.html, css/style.css, CHANGELOG.md (modified)
- _bmad-output/implementation-artifacts/deferred-work.md, sprint-status.yaml, this story file (modified)

### Change Log
- 2026-12-08: Story 1.3 implemented; status review.
