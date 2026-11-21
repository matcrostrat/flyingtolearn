---
project_name: 'Flying to Learn'
user_name: 'Matt'
date: '2026-11-21'
sections_completed:
  ['technology_stack', 'language_rules', 'framework_rules', 'testing_rules', 'quality_rules', 'workflow_rules', 'anti_patterns']
existing_patterns_found: 12
status: 'complete'
rule_count: 88
optimized_for_llm: true
---

# Project Context for AI Agents

_This file contains critical rules and patterns that AI agents must follow when implementing code in this project. Focus on unobvious details that agents might otherwise miss._

---

## Technology Stack & Versions

- **Runtime:** browser-native JavaScript ES modules (`"type": "module"`), served as-is. NO build step, bundler, transpiler, TypeScript, or framework. The source files ARE the deployed files.
- **Dependencies:** zero (runtime and dev). Adding any dependency, build tool, external URL or CDN requires asking Matt first.
- **Rendering:** `<canvas>` 2D for the game world; DOM overlays (`hidden` attr + `show(id)`) for menus/HUD; one hand-written `css/style.css`.
- **Target:** older iPad Safari (primary, home-screen PWA) + laptop browsers. Use only JS/CSS features supported by Safari of a few years back; keep iOS audio-unlock rules (unlock synchronously inside a user gesture).
- **Node 25.x (local) / Node LTS (CI):** tests and authoring scripts only, never imported by game code.
- **Tests:** built-in `node --test test/*.test.js` (the glob is required on Node 25) + `node:assert/strict`. No Jest/Vitest.
- **Dev server:** `npm start` → `python3 -m http.server 4173 --bind 127.0.0.1`.
- **Hosting:** GitHub Pages (`.nojekyll`), moving to an Actions pipeline: `actions/checkout@v6`, `actions/setup-node` (Node LTS), `actions/upload-pages-artifact@v5`, `actions/deploy-pages@v5`.
- **Authoring-time AI only:** OpenAI TTS `gpt-4o-mini-tts`, voice `shimmer`, via `scripts/gen-voice.mjs`; key in git-ignored `.env.local`. Outputs committed as static assets after Matt approves them.
- **Storage:** `localStorage` only (no IndexedDB in MVP). Service worker is hand-written (no Workbox).
- **Source of truth:** `_bmad-output/planning-artifacts/architecture.md` (decisions D1–D11). When in doubt, follow it or ask Matt.

## Critical Implementation Rules

### Language-Specific Rules (JavaScript)

- **Named exports only**, no default exports. Relative imports MUST include the `.js` extension (browser-native ESM, no resolver).
- **Injected randomness/time:** pure functions take `rng = Math.random` as the LAST param (existing convention) and `now`/`today` params for time. Never call `Math.random()`, `Date.now()` or `new Date()` inside `js/logic/*`.
- **Immutable reducers:** pure logic returns new objects (`{ outcome, round }`, `{ outcome, state }`) via spread; never mutate inputs. Outcome strings are the contract (`'correct'|'retry'|'together'|'skipped'`, `'catch'|'complete'|'pass'|'remind'`).
- **`null` means "nothing chosen":** check with `== null` (covers undefined) as `evaluateCount` does. In saved data, absent is `null` after `normalize()`, never `undefined` or a missing key.
- **JSDoc `@typedef`s document shared shapes** (`SaveData`, `MissionDef`, `RoundResult`) but nothing type-checks them. No `// @ts-check`, no `.d.ts`.
- **Async flow:** `async/await` everywhere. Every `await` inside a Mission/runner is wrapped in `guard(...)`, which rejects with the `ABORT` symbol when `missionId` changed. Catch sites must ignore `ABORT` (`if (e !== ABORT) console.error(...)`); never log or surface it.
- **`say(id)` always resolves**, never rejects, and interrupts any current line. Pass a line id: `say()` falls back to speaking the raw string when the id isn't in `LINES`, so a typo plays robot speech instead of failing.
- **Nothing throws at the Pilot:** browser APIs that can fail (storage, SW, audio decode, fetch) are wrapped in try/catch with a silent fallback. Log as `console.error('[ftl]', context, err)` / `console.info('[ftl]', …)`. No stray `console.log` in shipped code.
- **iOS gesture rule:** `unlockAudio()` must run synchronously inside the click/pointerup/keydown handler. Never `await` anything before it in that handler.

### Framework & Architecture Rules (no framework — project layers)

**Layer boundaries (target structure, see architecture.md tree):**
- `js/logic/` — pure, DOM-free, tested. Imports nothing from `engine/`, `ui/`, `platform/`, `audio.js`. No `window`/`document`/`localStorage`/`Audio`.
- `js/content/` — data only (stickers, skills, letter sounds, colors, odd-groups). Adding content must never require logic changes.
- `js/platform/` — the ONLY place touching failure-prone browser APIs (`storage.js`, `channel.js`, `sw-register.js`). `audio.js`/`input.js` stay at top level.
- `js/engine/` draws/moves things, no learning rules or saved data. `js/ui/` builds DOM overlays, no game rules, never imports `logic/save.js` or `platform/storage.js`; receives snapshots.
- `js/main.js` is the app controller: the one place wiring store, session, runners, stickers and screens. No event bus; direct calls only.
- **Frozen paths/exports:** `js/missions.js` and `js/lines.js` keep their paths and current exports (tests and `gen-voice.mjs` import them). New Mission defs WRAP them; don't move the logic out.

**Mission contract (D5):**
- One file per Mission: `js/missions/<mission-id>.js` exporting a `MissionDef` `{ id, track, kind: 'column'|'stream', skills, card, intro, complete, … }`. Register in `js/missions/registry.js`.
- Retry → Guided Answer → Star logic lives ONLY in `run-column.js` / `run-stream.js`. Never copy it into a Mission.
- Defs never touch the engine; runners get a `ctx` (`say`, `spawnColumn`, `spawnStream`, `recordRound`, `addStar`, `guard`).
- Each completed Round emits exactly one `ctx.recordRound({ skillId, outcome: 'f'|'r'|'g' })`. Skipped passes emit nothing. Stream: outcome from `wrongStreak` at catch time (0→`f`, 1→`r`, ≥2→`g`).

**Saved data (D1–D3) — highest-risk area:**
- Only `platform/storage.js` touches `localStorage`. Keys: `ftl:<channel>:save`, backup `ftl:<channel>:backup:v<N>`; `channel` is `'live'|'next'` from `platform/channel.js`.
- Write only via `store.update(fn)` (gets a clone, normalizes, writes). `store.get()` returns a frozen snapshot.
- **Preserve unknown fields on write** (makes rollback safe). Additive changes → defaults in `normalize()`, no `v` bump. Reshaping → bump `v` + pure migration + fixture test + backup before migrating.
- Parse failure or `v > CURRENT_VERSION` → read-only mode: play normally, NEVER write or "reset to recover". Notice only in the Grown-up Area.
- Write at events (Round end, Sticker, setting, landing), never per frame. Preview copies the live save once, never writes the live key.
- Stickers keyed by stable ids (`trex`), not emoji. Shipped ids are never renamed without a migration.

**Session/screens (D6):** states `start → picker → mission → sticker → (landing → book) → picker` via `show(id)`. Session timer counts visible play time, in memory only. Write `lock.landed = true` BEFORE the landing animation.

**Service worker (D9):** never `skipWaiting()` outside the start-screen, pre-Play update path. Don't register on `localhost`/`127.0.0.1`. Every new shipped file goes in `precache.json`. Note: `audio.js` fetches clips as `audio/<id>.mp3?v=<version>` — SW cache matching must account for the query (e.g. `ignoreSearch`) or offline voice breaks.

**Canvas/perf:** smooth on an older iPad: no per-frame allocations of big arrays, no DOM writes per frame beyond the HUD, keep `dt`-based motion and the existing `rescaleWorld` on resize.

### Testing Rules

- **`test/missions.test.js` is NEVER edited**, and it must keep passing against unchanged `js/missions.js` / `js/lines.js` exports. It's the prototype regression gate (FR-18).
- Files: flat `test/<module>.test.js` (must match `node --test test/*.test.js`). Shared code in `test/helpers/` and fixtures in `test/fixtures/` (not matched by the glob, so they are never run as tests).
- Use `node:test` (`test`) + `node:assert/strict`. No third-party test/mock libraries.
- **Determinism:** use the shared seeded LCG from `test/helpers/seeded.js` (create it by copying the `seeded()` in `missions.test.js`; don't import from the frozen test file). Pass `rng` and `today`/`now` explicitly. No real time, no real randomness.
- **Generators are property-tested:** loop many seeded rounds (e.g. 200 per round index) and assert invariants: exactly one right answer, distinct options, ranges, and answers not revealed by size/position/order (FR-3).
- **Test surface = pure modules** (`js/logic/*`, `js/content/*`, Mission defs, registry). No DOM, canvas or browser in tests. Storage is tested with a fake `localStorage` object injected into the store.
- **Saved-data tests are mandatory for any schema touch:** fixtures `test/fixtures/saves/` (`v1-empty.json`, `v1-typical.json`, `corrupt.txt`, `v99-future.json`, plus one per past version). Assert: unknown fields round-trip, read-only never writes, backup written before migration.
- **Integrity tests:** `registry.test.js` checks every `MissionDef` satisfies the contract and every referenced line id exists in `LINES`. `release.test.js` checks `precache.json` ↔ shipped files (both directions), `RELEASE` == top `CHANGELOG.md` entry, CSP meta present.
- Feel/UX (flight, audio, timing) isn't unit-tested: it's covered by Matt's Preview playtest. Don't add browser automation (Playwright etc.) without asking.

### Code Quality & Style Rules

- **No linter/formatter configured** — match existing style by hand: 2-space indent, single quotes, semicolons, trailing commas in multiline literals, arrow functions for small helpers, ~100–120 col lines.
- **Every module starts with a short header comment** stating its purpose and any guarantees (see `audio.js`, `missions.js`, `lines.js`). Exported functions get a one-line `/** … */` explaining behaviour/why, not restating code.
- **Files:** kebab-case (`sticker-book.js`, `run-column.js`). Existing single-word files keep their names.
- **Identifiers:** functions/vars `camelCase`; module constants `UPPER_SNAKE` (`ROUNDS_PER_MISSION`); JSDoc typedefs `PascalCase`; DOM ids kebab-case matching overlay names (`#sticker-book`, `#grownup`, `#gate`).
- **Id casing by type:**

  | Thing | Case | Examples |
  |---|---|---|
  | Mission id | kebab-case | `bird-count`, `color-catch` |
  | Skill id | `track.skill` | `count.groups10`, `sort.color`, `sound.m` |
  | Track id | lowercase word | `counting`, `sorting`, `sounds` |
  | Sticker id | lowercase word | `trex`, `rocket` |
  | Voice line id | snake_case | `color_catch_intro`, `correct_3` |

- **Voice line ids = filenames** (`audio/<id>.mp3`). Existing ids are frozen (clips exist; e.g. never rename `intro_count`). New lines: `<mission_snake>_<purpose>[_<n>]`; random variants `_1.._n` picked with `pick(prefix)` — so a prefix must not accidentally match other ids. Lines speaking the Co-pilot Name start with `name_`. Letter sounds: `sound_<letter>_{held,ask,praise,slow}`.
- **Saved-data fields:** `camelCase`; days as local `'YYYY-MM-DD'`, instants as ISO 8601 strings; never epoch numbers.
- Keep modules small and single-concern; `js/main.js` (934 lines) is slated for a behaviour-preserving split in Release 4 — don't grow it with new Mission logic.

### Development Workflow Rules

- **Commits:** Conventional-style lowercase prefix + short imperative summary: `feat: …`, `fix: …`, `docs: …`, `refactor: …`, `test: …`. Commit/push only when Matt asks.
- **Branch flow (D10):** feature branch → merge to `next` (auto-deploys Preview at `/flyingtolearn/next/`) → Matt playtests on his own device → fast-forward `main ← next` → tag `r<N>`. Never commit straight to `main`. Rollback = reset `main` to the previous tag.
- **One feature per Release (FR-15).** Don't bundle unrelated changes into a story/branch.
- **Release checklist (every merge to `next`):**
  1. `npm test` green (incl. precache-drift and RELEASE/CHANGELOG tests).
  2. Bump `RELEASE = 'r<N>'` in `sw.js`; add `## r<N>: <title>` to the top of `CHANGELOG.md` with "what changed / what to watch for".
  3. New shipped assets added to `precache.json` (and to the start-screen preload if they're images).
  4. Saved-data change is additive, or has `v` bump + migration + fixture test.
- **CI (D8):** `.github/workflows/pages.yml` tests BOTH `main` and `next`; a red test on either blocks deploy. The only CI file transformation is replacing `__BUILD__` in `sw.js` with the commit sha. CI excludes `scripts/ test/ _bmad-output/ audition/ *.md` (except CHANGELOG) from the site — don't make game code depend on them.
- **Voice/art assets:** edit text in `js/lines.js` → `npm run voice` (only changed lines regenerate, tracked in `audio/manifest.json`) → Matt approves by ear → commit MP3s + manifest. Candidates/auditions go to git-ignored `audition/`. Agents can't approve audio/art themselves; flag new lines needing generation.
- **Dev:** `npm start`, open `http://127.0.0.1:4173`. SW is not registered on localhost, so dev always hits the network.
- **Planning artifacts** live in `_bmad-output/` (PRD, architecture, epics, specs). Architecture changes are recorded in `architecture.md` and the adopting Release's CHANGELOG entry.

### Critical Don't-Miss Rules

**Child-facing UX (the Pilot is 5 and can't read) — every screen and Mission:**
- Every screen/state change has a spoken line; every button has a picture + `aria-label`. No text the Pilot must read (only exception: the Grown-up Gate).
- NO negative sfx, buzzers, countdowns, timers on screen, lives, or failure states. Non-matches just drift away. Misses get gentle retry → Guided Answer; a Star is always earned.
- Hit-testing is generous: use `chooseCloud` reach / magnet pull, never exact collision.
- Never reveal the answer by size, position or order of options (FR-3).
- No spinners/progress bars for the Pilot; keep the ≤3 s preload with instant sparkle.
- Touch and keyboard parity for everything (arrows / W-S / number keys 1–6 in picker).

**Privacy & safety (treat as COPPA):**
- No network calls at runtime beyond same-origin static files. No analytics, error reporting, fonts/CDNs or third-party scripts. The CSP meta (`default-src 'self'; img-src 'self' data:; media-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'`) must stay and must not be loosened.
- Never call OpenAI (or any AI) from game code. Keys only in `.env.local`, read only by `scripts/`.
- Nothing identifying in the public repo (incl. committed MP3s — public audio can't be un-published). Check with Matt before generating any line containing a personal name.

**Anti-patterns (seen as tempting, all forbidden):**
- `localStorage.setItem(...)` anywhere but `platform/storage.js` — bypasses versioning and channel isolation.
- Resetting/overwriting a save that failed to parse "to recover".
- Dropping unknown fields when writing the save.
- `Math.random()` / `Date.now()` inside `js/logic/*`.
- Copying retry/Guided-Answer logic into a Mission instead of using a runner.
- Renaming an existing voice line id or Sticker id "for consistency".
- Editing `test/missions.test.js` or changing `js/missions.js` / `js/lines.js` exports to make a new test pass.
- `skipWaiting()` / `clients.claim()` mid-Session.
- Adding a dependency, build tool, framework or external URL without asking Matt.

**Edge cases to handle:**
- Audio: missing clip → speech fallback → reading-time timer; AudioContext `'interrupted'` (Safari) and `'suspended'` (Chrome) both need `resume()`; never block gameplay on audio.
- Storage: quota/private mode write failures → continue on in-memory state silently. Safari may evict non-installed sites' storage (request `navigator.storage.persist()` on first Play).
- Mission abort (🏠 mid-Mission): every pending `await` must be `guard()`ed so stale callbacks never touch the next Mission's state.
- Runner throws → catch at `startMission`, log, `abortMission()`, return to picker with a friendly line. Never a blank screen.
- A mid-landing close must still reopen locked (write the lock first).

---

## Usage Guidelines

**For AI Agents:**

- Read this file before implementing any code; read `_bmad-output/planning-artifacts/architecture.md` for the full decisions (D1–D11).
- Follow ALL rules exactly as documented. Parts of the target structure (`js/logic/`, `js/platform/`, `sw.js`, …) don't exist yet; create them as the architecture describes when a story needs them.
- When in doubt, prefer the more restrictive option, or ask Matt.
- Update this file if new patterns emerge.

**For Humans:**

- Keep this file lean and focused on agent needs.
- Update when the stack, layers or release process change.
- Review periodically and remove rules that become obvious or outdated.

Last Updated: 2026-11-21
