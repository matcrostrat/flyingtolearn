---
stepsCompleted: [1, 2, 3, 4, 5, 6, 7, 8]
inputDocuments:
  - _bmad-output/planning-artifacts/prds/prd-flyingtolearn-2026-11-11/prd.md
  - _bmad-output/planning-artifacts/prds/prd-flyingtolearn-2026-11-11/addendum.md
  - _bmad-output/planning-artifacts/prds/prd-flyingtolearn-2026-11-11/.decision-log.md
  - _bmad-output/planning-artifacts/briefs/brief-flyingtolearn-2026-11-11/brief.md
  - _bmad-output/planning-artifacts/briefs/brief-flyingtolearn-2026-11-11/addendum.md
  - _bmad-output/implementation-artifacts/spec-prototype-flight-missions.md
workflowType: 'architecture'
lastStep: 8
status: 'complete'
completedAt: '2026-11-19'
project_name: 'Flying to Learn'
user_name: 'Matt'
date: '2026-11-12'
---

# Architecture Decision Document

_This document builds collaboratively through step-by-step discovery. Sections are appended as we work through each architectural decision together._

## Project Context Analysis

### Requirements Overview

**Functional Requirements:** 18 FRs in 7 groups.
- **Core loop (FR-1):** the Round flow (prompt → choice → resolution; 1st Miss retry, 2nd Miss Guided Answer, Star always) is the shared contract every Mission must reuse. Architecturally: one Round/Miss state machine, pure and unit-tested, used by every Mission.
- **Missions (FR-2–FR-5):** a Mission Picker for 6 Missions in 3 Tracks. 2 exist (Bird Count, Round Things) and 4 are new (Adding Clouds, Color Catch, Odd One Out, Sound Clouds). They have two interaction shapes: *answer-column* Missions (pick one cloud/item: Bird Count, Adding Clouds, Odd One Out, Sound Clouds) and *stream-catch* Missions (catch matching items: Round Things, Color Catch). Content must be data-driven: the letter-sound list is a single editable list (FR-5). Missions need a registry and a pluggable Mission module shape.
- **Co-pilot (FR-6, FR-7):** static PNG art assets (≥3 poses) replace the emoji. The name is baked into pre-generated voice clips, so a name change is a content/asset regeneration, not code.
- **Rewards (FR-8, FR-9):** a saved Sticker Book (about 30 Stickers, prefer unowned, then count duplicates). This is the first saved data in the product.
- **Grown-up Area (FR-10–FR-12):** a reading-based Gate, a Session Timer (Off/10/15/20/30, saved), a landing lock that survives a reopen, and a per-Skill accuracy table (7-day and all-time).
- **Skill Records (FR-13):** an append-only per-Round log (Skill, date, outcome). It doesn't affect gameplay. It's read only by FR-12.
- **Safe Releases (FR-14–FR-18):** Preview separate from Live, one feature per Release with a note, saved data that survives upgrades and is never reset, no mid-Session updates, and a test gate before publish. These are release-pipeline and runtime-update requirements, not gameplay.

**Non-Functional Requirements:**
- **Reliability/data durability:** zero data loss across Releases (SM-4). Unknown data versions are left untouched, with a backup before migrating.
- **Availability:** the Live Game must always be playable. It's used daily.
- **Offline/PWA:** installable to the home screen and playable offline after the first load. The service worker must not take over mid-Session.
- **Performance:** smooth canvas animation on an older iPad in Safari and on a laptop. Small assets suited to offline caching.
- **Audio:** unlock on the first gesture, recover after sleep, pre-generated clips with a speech fallback.
- **Accessibility for a non-reader:** everything is spoken and shown as pictures except the Gate. Touch and keyboard parity.
- **Privacy/safety (treat as COPPA):** on-device only, no network calls during play, no accounts, no identifying data in the public repo, no live AI.
- **Maintainability:** one builder plus AI agents. Pure logic is unit-tested. Existing tests stay passing unchanged (FR-18).

**Scale & Complexity:**
- Primary domain: client-only browser game / PWA (static hosting, no backend)
- Complexity level: low (one user, no integrations, small data), with a high bar for release safety
- Estimated architectural components: about 10 (game loop/renderer, input, audio, content/lines, Round engine, Mission modules and registry, persistence/migrations, session/lock controller, Grown-up Area UI, service worker/update control, release pipeline/CI, offline asset pipelines for voice and art)

### Technical Constraints & Dependencies
- **Brownfield:** extend the existing prototype (D14). No rebuild. Current stack: plain HTML/CSS/ES modules, canvas, no build step, no runtime dependencies. The prototype spec says "Ask first" before adding any dependency or build tool.
- **Hosting:** GitHub Pages from `matcrostrat/flyingtolearn`, currently deploying straight from `main`. No CI, service worker or persistence exists yet.
- **Superseded addendum suggestion:** the PRD addendum suggests adding new Mission logic to `js/missions.js` with tests in `test/missions.test.js`. That is superseded by this document: new logic goes in `js/logic/`, new tests in their own `test/<module>.test.js`, and `test/missions.test.js` is never edited (FR-18).
- **Testing:** `node --test test/*.test.js` (Node 25 needs the glob). `js/missions.js` holds the pure logic. `js/main.js` (934 lines) mixes loop, rendering and Mission scripts and is a candidate for splitting before Mission 4.
- **Authoring-time AI only:** OpenAI TTS (`gpt-4o-mini-tts`, `shimmer`) and image generation run from local Node scripts with the key in git-ignored `.env.local`. Outputs are committed as static assets after Matt approves them.
- **Platform:** iPad Safari (a few years old) is the primary target. Safari may evict storage for sites not installed to the home screen. iOS audio-unlock rules apply.
- **Deadline:** MVP by 2026-11-30, shipped as about 8 sequential Releases in the PRD order (saved data and release safety first).

### Cross-Cutting Concerns Identified
- **Release safety:** Preview isolation, the test gate, release notes, and update timing affect every story.
- **Saved data schema and migrations:** the Sticker Book, Skill Records, settings, the Co-pilot Name and the landing lock all go through one versioned store. Every later feature touching saved data must follow the migration rules.
- **Session lifecycle:** Play → Missions → timer expiry → finish the Mission → land → lock that survives a reopen → unlock through the Gate. It touches the picker, Mission end, start screen and Grown-up Area.
- **The Round-flow contract:** every Mission uses the same Miss/Guided Answer/Star semantics and emits a Skill Record for each Round.
- **Content as data:** voice lines, the letter-sound list, Sticker set, Mission definitions and Skills. Adding content shouldn't need logic changes, and voice regeneration depends on the line IDs.
- **Audio and asset loading/caching:** voice clips, eagle art and the offline cache list must stay in sync with the content.
- **No-reading and forgiving-feel guardrails:** generous hit zones, magnet pull, no negative feedback, spoken prompts. These apply to every Mission's UI.
- **Privacy:** no network at runtime and nothing identifying in the repo. That includes the Co-pilot Name if it's identifying, and voice files that speak it.

## Starter Template Evaluation

### Primary Technology Domain
Client-only browser game / installable PWA, served as static files from GitHub Pages. Brownfield: the prototype is the foundation (D14).

### Starter Options Considered
- **Vite (vanilla or TS template) + vite-plugin-pwa:** rejected. It adds a build output between source and what ships, needs an Actions build for Pages, and conflicts with the prototype's "Ask first" rule on build tools. Its benefits (bundling, types) aren't needed at this size: about 20 modules, one user.
- **Phaser / other game frameworks:** rejected. It would be a rebuild of working flight/feel code, and it adds runtime weight on an older iPad.
- **Workbox for the service worker:** rejected for the MVP. The SW needs are small (precache a versioned asset list, no mid-Session takeover) and fit in a hand-written file with no build step.
- **`// @ts-check` + `tsc --noEmit`:** considered and declined. The pure-logic unit tests and JSDoc typedefs (as documentation only) give enough safety at this size, and the project stays at zero dependencies.

### Selected Starter: none. Keep the existing prototype foundation

**Rationale for Selection:**
The source files are the deployed files, so what Matt plays in Preview is exactly what ships. This removes a whole class of release failures, which matters more than any build-time convenience (FR-14–FR-18, SM-4).

**Initialization Command:** none. The repo is already initialized. The first implementation story extends it (persistence + release safety, per the PRD release order).

**Architectural Decisions Provided by the Foundation:**

**Language & Runtime:** modern JavaScript ES modules (`"type": "module"`), loaded directly by the browser. Node (current, 25.x locally) is for tests and authoring scripts only. Shared data shapes (saved data, Mission interface, Skill Record) are documented with JSDoc `@typedef`s. Nothing type-checks them.

**Styling Solution:** one hand-written `css/style.css`. DOM overlays for menus and HUD, `<canvas>` 2D for the game world.

**Build Tooling:** none. GitHub Pages serves the repo as-is (`.nojekyll`).

**Testing Framework:** Node's built-in test runner, `node --test test/*.test.js`. Pure, DOM-free logic modules are the test surface.

**Code Organization:** `js/` modules by concern (`main`, `missions`, `audio`, `input`, `lines`). `scripts/` for authoring-time Node tools (OpenAI voice/art). `audio/` and (new) image assets committed as static files.

**Development Experience:** `npm start` (python http.server on :4173), `npm test`, `npm run voice` / `voice:audition`. Zero dependencies (runtime or dev).

**Note:** there's no project-initialization story. Story 1 is the first MVP Release (saved Sticker Book + safe-release basics).

## Core Architectural Decisions

### Decision Priority Analysis

**Critical (block Release 1):** D1 saved-data store · D2 schema & migrations · D3 channel isolation · D8 deploy pipeline & test gate · D9 service worker & update timing
**Important (shape the code):** D4 Skill Record format · D5 Mission module structure · D6 app/session state · D7 Grown-up Gate & CSP · D10 release flow & rollback · D11 Co-pilot Name privacy
**Deferred (post-MVP):** save export/import (manual backup file), IndexedDB (only if Skill Records outgrow localStorage), multiple Pilot profiles (the schema leaves room: see D2), adaptive difficulty reading Skill Records, Workbox/build tooling, a Session Timer that persists across a close/reopen.

### Data Architecture

**D1. Store: `localStorage`, one JSON record per channel.**
Data is tiny (≈30 Sticker counts, settings, a Skill Record log). localStorage is synchronous, simple to test and well within its limit (est. <1 MB after a year of daily play). `navigator.storage.persist()` is requested on first Play. Home-screen install stays the recommended setup.
- Keys: `ftl:<channel>:save`, plus `ftl:<channel>:backup:v<N>` written before any migration. `<channel>` is `live` or `next` (D3).
- All access goes through one module (`js/platform/storage.js`). No other module touches `localStorage`.

**D2. Schema, migrations and the never-destroy rule (FR-16).**
- Shape (v1):
  `{ v: 1, stickers: { [stickerId]: count }, skills: [[day, skillId, outcome], …], settings: { timerMin: 0|10|15|20|30 }, copilotName: string|null, lock: { landed: boolean, at: ISO|null }, profile: 'pilot1' }`
- Stickers are keyed by stable **ids** (e.g. `trex`), not emoji, so art can change without losing the collection.
- **Additive changes never bump `v`:** new optional fields get defaults in `normalize()`. **Unknown fields are always preserved on write**, so an older Release (after a rollback) round-trips newer data safely.
- **Reshaping bumps `v`** and adds a pure forward migration `migrations[N] (data) → data` with a test. Before migrating, the raw string is copied to the backup key.
- **Unreadable or newer data** (JSON parse failure, or `v` > the code's `CURRENT_VERSION`): the game enters **read-only mode**. It plays normally, saves nothing, never overwrites the key, and shows a notice in the Grown-up Area only.
- Write failures (quota/private mode) are caught: the game continues on in-memory state.
- Writes happen at events (Round end, Sticker award, setting change, landing), not per frame.
- `migrate`/`normalize` are pure functions in `js/logic/save.js`, unit-tested with fixture saves for every past version.

**D3. Channel isolation (Live vs Preview).**
`channel = location.pathname.includes('/next/') ? 'next' : 'live'`, computed once in `js/platform/channel.js`. It drives the storage keys, the cache names and the SW scope. On first start, Preview **copies** the live save into its own key if it has none, reading the live key only and never writing it. Matt's Preview then exercises migrations against realistically shaped data without risk.

**D4. Skill Records: append-only per-Round tuples.**
`[day 'YYYY-MM-DD' (local), skillId, 'f'|'r'|'g']` (first-try / retry / Guided Answer). Compact (~35 bytes), lossless for FR-12/13, and future-proof for Phase 2. Skill ids are namespaced by Track: `count.groups10`, `count.add5`, `sort.shape`, `sort.color`, `sort.odd`, `sound.m` / `sound.s` / `sound.a` / `sound.e`. A skipped Round (nothing chosen) records nothing. The progress table is a pure aggregation (`js/logic/progress.js`).

### Authentication & Security

**D7. No auth. The Grown-up Gate is a UX lock, not security.**
- Gate (pure `js/logic/gate.js`): a random number 11–19 spelled out ("Tap the number seventeen"), with 4 numeral choices including the digit-swap (71) as a distractor. Any wrong tap simply closes it (no sound, no lockout).
- **Content-Security-Policy meta tag** enforces the "no data leaves the device" guardrail technically: `default-src 'self'; img-src 'self' data:; media-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'`. A future accidental external call fails visibly in Preview.
- No analytics, no error reporting, no third-party scripts.

**D11. Co-pilot Name privacy.**
The Co-pilot Name is treated as non-identifying and may appear in `js/content/lines.js` and committed MP3s. "Captain Feathers" is the working candidate. The Pilot still makes the final choice (PRD open question 1). If he picks something identifying (his own or a family member's name), steer him toward an eagle-ish name before generating clips: public MP3s can't be made private.

### API & Communication Patterns

There's no network API. The contracts are **internal module interfaces** (pinned in Implementation Patterns):
- **Mission definition** (D5), **Mission ctx** (`say`, `spawnColumn`, `spawnStream`, `recordRound`, `addStar`, `guard`…), **save store** (`load()`, `get()`, `update(fn)`, `isReadOnly()`).
- Error handling: nothing throws at the Pilot. A failed Mission script is caught, logged with `console.error`, and returns to the Mission Picker quietly. `say()` always resolves (existing behaviour).

### Frontend Architecture

**D5. Mission modules and two shared runners (before Mission 4, i.e. in Release 4).**
`js/main.js` is split by concern, keeping behaviour identical:
- `js/engine/`: loop, world/parallax, plane physics, rendering, particles/fx
- `js/missions/`: `registry.js` plus one definition file per Mission. Each exports `{ id, track, skills, card, kind: 'column'|'stream', …round generators }`
- two runners hold the shared Round flow: **column** (choose one cloud: Bird Count, Adding Clouds, Odd One Out, Sound Clouds) and **stream** (catch matches: Round Things, Color Catch). The FR-1 retry → Guided Answer → Star logic lives once, in the runner, using the existing pure state machine.
- `js/logic/`: pure, DOM-free, tested: save, session, gate, progress, stickers, plus the new per-Mission round generators
- `js/content/`: letter sounds (the single editable list, FR-5), stickers, skills. The talk track stays in `js/lines.js` (the tests and `gen-voice.mjs` import it)
- `js/ui/`: DOM overlays: start, picker, Sticker Book, Grown-up Area, Gate
- **`js/missions.js` and `js/lines.js` stay at their paths with their current exports**, so the prototype tests pass unchanged (FR-18).

**D6. App and Session state: a small explicit state machine.**
- Screen states: `start → picker → mission → sticker → (landing → book) → picker`. Overlays are shown via the existing `show(id)` pattern. No framework.
- Session logic is pure (`js/logic/session.js`): the timer counts **visible play time** from Play (paused while the page is hidden). It is **in memory only and starts fresh each Session**, so closing and reopening resets it (accepted by Matt, 2026-11-15). When it expires, `timeUp` is set. The next Mission completion triggers landing instead of the picker. Landing writes `lock.landed = true` **before** the landing animation, so a mid-landing close still reopens locked. Start screen: if `lock.landed`, Play shows the Sticker Book and the Gate entry instead. Passing the Gate clears the lock.

### Infrastructure & Deployment

**D8. GitHub Pages via a GitHub Actions workflow (Pages source switches from "branch" to "GitHub Actions").**
`.github/workflows/pages.yml`, on push to `main` or `next`:
1. **test** job: checks out **both** branches, runs `npm test` on each (Node LTS via `actions/setup-node`).
2. **deploy** job (`needs: test`): assembles `site/` = `main` at the root + `next` at `site/next/` (falls back to `main` when `origin/next` doesn't exist), replaces `__BUILD__` in each branch's `sw.js` with that branch's short commit sha (the only CI file transformation), excluding `scripts/ test/ _bmad-output/ audition/ *.md` except the CHANGELOG. Then `actions/upload-pages-artifact@v5` → `actions/deploy-pages@v5`. `concurrency: pages` (no cancel-in-progress).
- A red test on **either** branch blocks the deploy, so the Live Game stays on the last good version (FR-18).
- Action versions: `actions/checkout@v6`, `actions/setup-node` current major, upload-pages-artifact v5, deploy-pages v5 (verified Nov 2026; Dependabot keeps them current).

**D9. Service worker: hand-written, versioned precache, update only at start.**
- `sw.js` per channel. Live: `/flyingtolearn/sw.js`, scope `/flyingtolearn/`; its fetch handler **ignores `/next/` URLs**. Preview: `/flyingtolearn/next/sw.js`, scope `/flyingtolearn/next/`.
- `RELEASE = 'r<N>'` and `BUILD = '__BUILD__'` (stamped by CI) constants in `sw.js`, cache name `ftl-<channel>-<RELEASE>-<BUILD>`, so every deploy of a branch triggers an update, and a deploy that only changes `next` leaves the live `sw.js` byte-identical. Cache-first for the precache list. Activate deletes only its own channel's old caches. Registered with `updateViaCache: 'none'`. **Not registered on `localhost`/`127.0.0.1`** (dev always hits the network).
- **No `skipWaiting()` during a Session (FR-17).** On page load, while still on the start screen and before Play, if a waiting worker exists: `postMessage('SKIP_WAITING')` → reload once on `controllerchange`. Updates therefore apply exactly "the next time the game starts".
- **Drift guard tests:** every shipped file under `js/ css/ audio/ img/` must be in the precache list and vice versa, and `RELEASE` must match the top `CHANGELOG.md` entry.

**D10. Release flow, notes and rollback.**
- Work happens on feature branches → merge to `next` → auto-deploys the Preview → Matt plays it on **his own device** → promote with a fast-forward `main ← next` → tag `r<N>`.
- One feature per Release (FR-15). Each Release adds a `CHANGELOG.md` entry `## r<N>: <title>` with "what changed / what to watch for".
- Rollback = reset `main` to the previous tag and push. The data rules in D2 (keep unknown fields; read-only when `v` is newer) make an older Release safe on newer data.
- No monitoring (privacy). The Grown-up Area footer shows the release id, channel, storage status (persisted / read-only) and record counts, for on-device diagnosis.

### Decision Impact Analysis

**Implementation sequence:** Release 1 = D1–D3 + D8–D10 (store, schema, channel isolation, pipeline, SW, CHANGELOG) + Sticker Book on the new store. Release 2 = D6 + D7 (session, lock, Gate, timer). Release 3 = Co-pilot art and name lines (D11). **Release 4 is the D5 split + runners on their own** (behaviour-preserving refactor, existing tests green, no visible change). Release 5 adds the six-card picker + Color Catch; Releases 6–8 add Adding Clouds, Odd One Out and Sound Clouds as definition files. Release 9 = D4 aggregation and the progress table. Skill Records are recorded from r1 (Story 1.4). (Updated 2026-11-25 after the readiness review: the PRD's 8 Releases became 9 so the refactor ships alone.)

**Cross-component dependencies:** D3 feeds D1 (keys) and D9 (scope/caches). D2's preserve-unknown-fields rule is what makes D10 rollback safe. D9's precache list must change with every new asset (enforced by the drift test inside the D8 gate). D5's runners are the only producers of D4 records and Stars.

## Implementation Patterns & Consistency Rules

### Pattern Categories Defined

**Critical conflict points identified:** 12. They are file/id naming, voice-line ids, saved-data access, the Mission contract, pure-vs-DOM placement, randomness/time injection, test placement, the release checklist, assets/precache, error surfacing, child-facing UX rules, and dependencies.

### Naming Patterns

**Saved data (the "database"):**
- JSON fields are `camelCase` (`timerMin`, `copilotName`). Booleans are `true`/`false`. Absent means `null`, never `undefined` and never a missing key after `normalize()`.
- Days: local `'YYYY-MM-DD'` (Skill Records). Instants: ISO 8601 strings (`lock.at`). Never epoch numbers in saved data.
- Ids inside saved data are never renamed once shipped. If one must change, that's a `v` bump with a migration (D2).

**Ids (pick the right case per id type):**

| Thing | Case | Examples |
|---|---|---|
| Mission id | kebab-case | `bird-count`, `round-things`, `color-catch`, `odd-one-out`, `adding-clouds`, `sound-clouds` |
| Skill id | `track.skill` | `count.groups10`, `count.add5`, `sort.shape`, `sort.color`, `sort.odd`, `sound.m` |
| Sticker id | lowercase word | `trex`, `rocket`, `volcano` |
| Voice line id | snake_case | `color_catch_intro`, `correct_3` |
| Track id | lowercase word | `counting`, `sorting`, `sounds` |

**Voice line ids (they are also filenames: `audio/<id>.mp3`):**
- Existing ids are frozen (clips exist). New lines: `<mission_snake>_<purpose>[_<n>]`, e.g. `odd_one_out_intro`, `odd_one_out_praise_2`.
- Random variants use a `_<n>` suffix starting at 1 and are picked with `pick(prefix)`.
- Every line that speaks the Co-pilot Name starts with `name_` (`name_hello`, `name_landing`), so a rename regenerates exactly `name_*`.
- Letter-sound clips: `sound_<letter>_held`, `sound_<letter>_ask`, `sound_<letter>_praise`, `sound_<letter>_slow` (the Guided Answer). `<letter>` is the content-list key (`m`, `s`, `a`, `e`). The macron is display-only.

**Code:**
- Files are kebab-case (`sticker-book.js`, `color-catch.js`). Existing single-word files stay as they are.
- Functions/variables `camelCase`, module constants `UPPER_SNAKE` (`ROUNDS_PER_MISSION`), JSDoc typedefs `PascalCase` (`SaveData`, `MissionDef`).
- Named exports only, no default exports.
- DOM ids are kebab-case and match the overlay names (`#sticker-book`, `#grownup`, `#gate`).

### Structure Patterns

- **`js/logic/` is pure:** no `window`, `document`, `localStorage`, `Audio`, `Date.now()` or `Math.random` *calls*. Randomness comes in as `rng = Math.random` and time as `now = Date.now()` / `today` parameters (the existing `rng` convention, extended to time).
- **`js/platform/`** is the only place that touches browser APIs that can fail (`storage.js`, `channel.js`, `sw-register.js`). `audio.js` and `input.js` stay where they are.
- **`js/ui/`** builds and wires DOM overlays. It holds no game rules. **`js/engine/`** draws and moves things. It holds no learning logic.
- **`js/missions/<mission-id>.js`** holds one definition per Mission. Shared Round flow is only in `js/missions/run-column.js` and `js/missions/run-stream.js`.
- **Content is data:** new letters, Stickers, Skills and lines are added in `js/content/*` or `js/lines.js` only, never inside logic or runners.
- **Tests:** `test/<module>.test.js`, using `node:test` + `node:assert/strict`, with the seeded RNG helper. **`test/missions.test.js` is never edited.**
- **Assets:** `audio/<lineId>.mp3` (flat), `img/copilot/<pose>.png` (`talk`, `cheer`, `think`, plus `ref.png` as the approved reference), `img/stickers/<stickerId>.png` only if a Sticker isn't an emoji. Generated-but-unapproved candidates go to git-ignored `audition/`.
- **Authoring scripts** live in `scripts/`. They are Node ESM, read `.env.local`, and are never imported by game code.

### Format Patterns

**Mission definition contract (`MissionDef`):**

```js
export const colorCatch = {
  id: 'color-catch', track: 'sorting', kind: 'stream',
  skills: ['sort.color'],
  card: { art: '🎨', sub: '🔴🟡🔵', line: 'card_color_catch' },
  intro: 'color_catch_intro', complete: 'color_catch_complete',
  setup(rng) { /* → per-Mission state, e.g. { color: 'red' } */ },
  nextItem(state, recent, rng) { /* pure */ },
  isMatch(state, item) { /* pure */ },
};
```

`kind: 'column'` defs instead provide `newRound(i, rng)`, `retryRound(round, i, rng)`, `evaluate(round, chosen)`, `promptLine(round)`, `guide(round, ctx)` (the Guided Answer sequence). Runners call these. Defs never touch the engine directly.

**Round result (the only input to Stars and Skill Records):** `{ skillId, outcome: 'f'|'r'|'g' }`, emitted once per completed Round by the runner via `ctx.recordRound(result)`. Skipped passes emit nothing.

**Store API:** `store.get()` returns a frozen snapshot. `store.update(fn)` gives `fn` a structured clone to mutate, then normalizes and writes (unless read-only). No other write path exists.

### Communication Patterns

- **No event bus.** Flow is direct calls: UI → app controller → runner → `ctx` callbacks. The app controller (`js/main.js`) is the one place that wires Session, store, Stickers and screens together.
- **State ownership:** saved state is owned by `store`, Session state by `session` (pure reducer: `session = tick(session, dtVisible)`, `onMissionComplete(session) → 'picker'|'land'`), and per-frame world state by `engine`. Nobody mutates another owner's state.
- **Mission cancellation:** keep the existing `missionId` + `guard()` abort pattern. Every `await` in a runner is wrapped in `guard()`.
- **Logging:** `console.error('[ftl]', context, err)` for caught failures, `console.info('[ftl]', …)` for SW/update/storage lifecycle. No `console.log` left in shipped code.

### Process Patterns

**Errors and degraded modes (never visible to the Pilot):**
- Missing clip → speech fallback → reading-time timer (existing `say()`). Never block on audio.
- Storage unavailable/corrupt/newer → read-only mode (D2). Play continues, and the notice appears only in the Grown-up Area footer.
- A runner throws → catch at `startMission`, log, `abortMission()`, back to the picker with a friendly line. Never a blank screen.
- SW registration fails → the game still runs online. Log only.

**Loading:** no spinners or progress bars for the Pilot. The start screen keeps the existing ≤3 s clip preload with an instant sparkle. New images are preloaded with the start-screen preload and are also in the precache list.

**Child-facing UX rules (every new screen and Mission):**
- Every screen/state change has a spoken line, and every button has a picture and an `aria-label`. No text the Pilot must read (except the Gate).
- No negative sfx, timers, countdowns or failure states. Non-matches drift away.
- Answer hit-testing uses `chooseCloud` reach / magnet, never exact collision.
- Answers are never revealed by size, position or order (the column-size rule, FR-3).

**Release checklist (every change merged to `next`):**
1. `npm test` green, including the precache-drift and RELEASE/CHANGELOG tests.
2. Bump `RELEASE` in `sw.js`, and add the `## r<N>: <title>` CHANGELOG entry (what changed / what to watch for).
3. New assets added to the precache list. New lines generated with `npm run voice` and approved by ear.
4. Any saved-data change is additive, or it comes with a `v` bump + migration + fixture test.
5. One feature per Release.

### Enforcement Guidelines

**All AI agents MUST:**
- Keep `test/missions.test.js`, `js/missions.js` exports and `js/lines.js` exports passing unchanged.
- Touch `localStorage` only through `js/platform/storage.js`, and never delete or overwrite a save they couldn't parse.
- Put learning logic in pure, tested modules with injected `rng`/time.
- Add no runtime or dev dependency, build step, external URL or network call without asking Matt first.
- Never call OpenAI (or anything) at runtime. Keep keys in `.env.local` only.
- Never call `skipWaiting()` outside the start-screen update path.

**Verification:** the CI test gate (D8) enforces tests, precache drift and RELEASE/CHANGELOG sync. The CSP (D7) makes stray network calls fail in Preview. Matt's Preview playtest covers feel and the UX rules. Changes to these patterns are recorded here and in the CHANGELOG entry of the Release that adopts them.

### Pattern Examples

**Good:**
- `newOddRound(i, rng)` in `js/logic/odd-one-out.js`, tested with `seeded(3)`. The def in `js/missions/odd-one-out.js` just wires it.
- Adding the letter **d** later: one entry in `js/content/sounds.js` + four `sound_d_*` lines + clips approved. No code change.
- `store.update(d => { d.stickers.trex = (d.stickers.trex ?? 0) + 1; })`

**Anti-patterns:**
- `localStorage.setItem('stickers', …)` in a UI file. Bypasses versioning and channel isolation.
- `if (wrong) sfx.buzz()`. No negative sounds, ever.
- Copying the retry/Guided-Answer logic into a new Mission instead of using a runner.
- Renaming `intro_count` "for consistency". Breaks the existing clip.
- `Math.random()` inside `js/logic/*`. Untestable.
- Resetting the save "to recover" from a parse error.

## Project Structure & Boundaries

### Complete Project Directory Structure

Legend: (exists) unchanged · (edit) existing file modified · (new) · (split) moved out of `js/main.js` in Release 4

```
flyingtolearn/
├── index.html                    (edit) CSP meta, manifest link, new overlays (sticker-book, grownup, gate, landing)
├── manifest.webmanifest          (new)  name, icons, display: standalone, start_url "./"
├── sw.js                         (new)  one file for both channels; RELEASE const; reads precache.json
├── precache.json                 (new)  relative paths of every shipped file
├── CHANGELOG.md                  (new)  "## r<N>: <title>" per Release, newest first
├── README.md                     (edit) Preview URL, release flow, home-screen install note
├── package.json                  (exists) scripts: test, start, voice, voice:audition (+ art, art:audition)
├── .gitignore                    (exists) .env.local, audition/ …
├── .nojekyll                     (exists)
├── .env.local                    (exists, git-ignored) OPENAI_API_KEY
├── .github/
│   ├── workflows/pages.yml       (new)  test both branches → assemble site/ (+ site/next/) → deploy
│   └── dependabot.yml            (new)  github-actions ecosystem only
├── css/
│   └── style.css                 (edit) new overlay styles
├── img/
│   ├── icons/                    (new)  icon-180.png, icon-512.png (home-screen)
│   ├── copilot/                  (new)  ref.png, talk.png, cheer.png, think.png
│   └── stickers/                 (new, optional) <stickerId>.png for non-emoji Stickers
├── audio/                        (exists) <lineId>.mp3, flat
├── audition/                     (exists, git-ignored) voice takes, eagle candidates
├── js/
│   ├── main.js                   (edit) app controller only: boot, screen state machine, wires store/session/runners/ui
│   ├── missions.js               (exists, frozen exports) Bird Count + Round Things pure logic
│   ├── lines.js                  (exists, frozen exports) talk track; new lines appended
│   ├── audio.js                  (exists) say(), sfx, unlock
│   ├── input.js                  (exists) steering intent
│   ├── engine/                   (split)
│   │   ├── loop.js               frame loop, dt, resize
│   │   ├── world.js              scroll, parallax peaks, clearWorld
│   │   ├── plane.js              physics, auto-level, soft bounds, magnet, trail
│   │   ├── column.js             answer-cloud column spawn/draw/hit (generalized from count)
│   │   ├── stream.js             flying-object spawn/draw/catch (generalized from sort)
│   │   ├── fx.js                 particles, burst, confetti, floaters
│   │   └── copilot.js            Co-pilot sprite poses (talk/cheer/think) in the bubble
│   ├── missions/                 (new; from Release 4)
│   │   ├── registry.js           ordered list of MissionDefs; lookup by id
│   │   ├── run-column.js         shared column Round flow (prompt → fly → evaluate → retry → Guided Answer)
│   │   ├── run-stream.js         shared stream flow (catch matches until goal)
│   │   ├── bird-count.js         wraps js/missions.js count logic
│   │   ├── round-things.js       wraps js/missions.js sort logic
│   │   ├── color-catch.js
│   │   ├── adding-clouds.js
│   │   ├── odd-one-out.js
│   │   └── sound-clouds.js
│   ├── logic/                    (new) pure, DOM-free, tested
│   │   ├── save.js               CURRENT_VERSION, normalize, migrations, isReadable
│   │   ├── session.js            timer reducer, timeUp, onMissionComplete → 'picker'|'land'
│   │   ├── stickers.js           award(stickersOwned, set, rng) → id (unowned first, then dup)
│   │   ├── gate.js               newGate(rng) → { word, numeral, choices }, check
│   │   ├── progress.js           aggregate Skill Records → per-Skill 7-day / all-time
│   │   ├── round.js              outcome code from miss count ('f'|'r'|'g')
│   │   ├── color-catch.js        round generators per new Mission
│   │   ├── adding-clouds.js
│   │   ├── odd-one-out.js
│   │   └── sound-clouds.js
│   ├── content/                  (new) data only
│   │   ├── stickers.js           ~30 { id, art } (emoji or img path)
│   │   ├── skills.js             { id, track, label } (labels for the Grown-up table)
│   │   ├── sounds.js             the editable letter-sound list: { key, glyph: 'ē', lines }
│   │   ├── colors.js             Color Catch palette + names
│   │   └── odd-groups.js         Odd One Out groups (shape, color, category)
│   ├── platform/                 (new) browser APIs that can fail
│   │   ├── channel.js            'live' | 'next', base path
│   │   ├── storage.js            store: load/get/update/isReadOnly; backup; persist(); preview copy
│   │   └── sw-register.js        register, start-screen update check, SKIP_WAITING + reload
│   └── ui/                       (new) DOM overlays
│       ├── start.js              Play button, locked state
│       ├── picker.js             6 cards + "coming soon" Regions; touch/arrows/1–6
│       ├── sticker-reveal.js     reveal + confetti (from existing completeMission)
│       ├── sticker-book.js       grid with ×N counts; "today" highlight after landing
│       ├── landing.js            landing sequence → Sticker Book
│       ├── gate.js               Grown-up Gate overlay
│       └── grownup.js            timer setting, progress table, footer (release/channel/storage)
├── scripts/
│   ├── gen-voice.mjs             (edit) --only=<prefix> (e.g. name_), --takes=N for sound clips
│   └── gen-art.mjs               (new)  eagle candidates → audition/; poses from approved ref.png
└── test/
    ├── missions.test.js          (exists, never edited)
    ├── helpers/seeded.js         (new)  shared seeded RNG for new tests
    ├── fixtures/saves/           (new)  v1-empty.json, v1-typical.json, corrupt.txt, v99-future.json
    ├── save.test.js              normalize, migrations, read-only on newer/corrupt, unknown fields kept
    ├── storage.test.js           store with a fake localStorage: never writes when read-only, backup key
    ├── session.test.js           timer expiry → finish Mission → land; lock semantics
    ├── stickers.test.js          unowned-first, then duplicates
    ├── gate.test.js              numbers 11–19, distractors, word spelling
    ├── progress.test.js          7-day / all-time aggregation
    ├── <mission-id>.test.js      one per new Mission: generators + FR-3/FR-4 rules
    ├── registry.test.js          every def satisfies MissionDef; every line id exists in LINES
    └── release.test.js           precache.json ↔ files drift; RELEASE == top CHANGELOG entry; CSP present
```

### Architectural Boundaries

**API boundaries:** none external. The only network traffic is same-origin static file loads (enforced by CSP). OpenAI is reached only from `scripts/` on Matt's machine.

**Component boundaries:**
- `ui/*` → calls into `main.js` handlers only. It never imports `logic/save.js` or `platform/storage.js` directly. It receives snapshots to render.
- `missions/run-*.js` → receive a `ctx` from `main.js` (engine + audio + `recordRound` + `addStar` + `guard`). Definitions in `missions/<id>.js` call only `logic/*` and `content/*`.
- `engine/*` → knows geometry and drawing, not learning rules or saved data.
- `logic/*` and `content/*` → import nothing from `engine/`, `ui/`, `platform/`, `audio.js`.

**Service boundaries:** `sw.js` is isolated per channel by scope and cache prefix. The page talks to it only via `sw-register.js` (`SKIP_WAITING` message, `controllerchange`).

**Data boundaries:** `platform/storage.js` is the only reader/writer of `localStorage`, and the only writer of the live key is the live channel. `logic/save.js` defines the shape. Everything else sees frozen snapshots or `update(fn)`.

### Requirements to Structure Mapping

| FR | Lives in | Tests |
|---|---|---|
| FR-1 Shared Round flow | `missions/run-column.js`, `run-stream.js`, `logic/round.js`, `js/missions.js` | `missions.test.js`, `<mission-id>.test.js` |
| FR-2 Mission Picker | `ui/picker.js`, `missions/registry.js`, `lines.js` (`card_*`) | `registry.test.js` |
| FR-3 Counting | `missions/bird-count.js`, `adding-clouds.js`, `logic/adding-clouds.js` | `adding-clouds.test.js` |
| FR-4 Sorting | `missions/round-things.js`, `color-catch.js`, `odd-one-out.js`, `logic/*`, `content/colors.js`, `odd-groups.js` | `color-catch.test.js`, `odd-one-out.test.js` |
| FR-5 Sound Clouds | `missions/sound-clouds.js`, `logic/sound-clouds.js`, `content/sounds.js`, `audio/sound_*` | `sound-clouds.test.js` |
| FR-6 Eagle art | `img/copilot/*`, `engine/copilot.js`, `scripts/gen-art.mjs` | `release.test.js` (precached) |
| FR-7 Co-pilot Name | `lines.js` (`name_*`), `scripts/gen-voice.mjs --only=name_` | `registry.test.js` (line ids) |
| FR-8 Sticker Book | `ui/sticker-book.js`, `platform/storage.js`, `logic/save.js` | `save.test.js`, `storage.test.js` |
| FR-9 Sticker variety | `logic/stickers.js`, `content/stickers.js` | `stickers.test.js` |
| FR-10 Gate | `logic/gate.js`, `ui/gate.js` | `gate.test.js` |
| FR-11 Session Timer | `logic/session.js`, `ui/landing.js`, `ui/start.js`, `ui/grownup.js` | `session.test.js` |
| FR-12 Progress summary | `logic/progress.js`, `ui/grownup.js`, `content/skills.js` | `progress.test.js` |
| FR-13 Skill Records | `ctx.recordRound` in `main.js` → `store.update` | `storage.test.js`, runner tests |
| FR-14 Preview | `.github/workflows/pages.yml`, `platform/channel.js`, `sw.js` | manual Preview playtest |
| FR-15 One feature + note | `CHANGELOG.md` | `release.test.js` |
| FR-16 Data survives | `logic/save.js`, `platform/storage.js`, `test/fixtures/saves/` | `save.test.js`, `storage.test.js` |
| FR-17 No mid-Session update | `sw.js`, `platform/sw-register.js` | manual check in Preview |
| FR-18 Regression gate | `pages.yml` test job | the whole suite |

**Cross-cutting:** channel isolation → `platform/channel.js` (used by storage + sw). Privacy → CSP in `index.html`, no `fetch` outside `sw.js`. Child UX rules → `ui/*`, `missions/run-*.js`, `lines.js`.

### Integration Points

**Internal communication (one Round):** `run-column` asks the def for a Round → `ctx.say(promptLine)` → engine spawns the column → the plane picks a cloud (`chooseCloud`) → `def.evaluate` → retry / Guided Answer / correct → `ctx.recordRound({ skillId, outcome })` → `main.js`: `store.update(push Skill Record)` + `addStar()`.

**Mission end:** the runner resolves → `main.js` picks a Sticker (`logic/stickers.award`) → `store.update` → `ui/sticker-reveal` → `session.onMissionComplete` → `'picker'`, or `'land'` (`store.update(lock.landed = true)` → `ui/landing` → `ui/sticker-book`).

**Boot:** `channel` → `store.load()` (normalize/migrate/read-only) → `sw-register` (apply a waiting update, reload if needed) → `ui/start` (locked or Play).

**External integrations:** authoring-time only: OpenAI TTS (`gen-voice.mjs`) and images (`gen-art.mjs`). The outputs are committed after approval. GitHub Actions/Pages handle deploy.

### File Organization Patterns

- **Config:** root-level only (`package.json`, `manifest.webmanifest`, `precache.json`, `.github/`). No env config at runtime. The channel is derived from the URL.
- **Source:** by layer (`engine`, `missions`, `logic`, `content`, `platform`, `ui`). The prototype's top-level modules stay put.
- **Tests:** flat `test/*.test.js` (matches the `node --test test/*.test.js` glob), with `test/helpers/` and `test/fixtures/` not matched by the glob.
- **Assets:** `audio/` flat by line id. `img/` by kind. Everything shipped is listed in `precache.json`.

### Development Workflow Integration

- **Dev server:** `npm start` (python http.server :4173) serves the repo root, which is the Live layout. To test the Preview path locally, serve a parent folder or copy into `next/`. Not needed day to day: the channel only changes keys and scope.
- **Build:** none. `site/` is assembled in CI by copying files (no transformation).
- **Deploy:** push `next` → Preview at `/flyingtolearn/next/`. Fast-forward `main` → Live. Both are gated by the test job.

## Architecture Validation Results

### Coherence Validation ✅

**Decision compatibility:** no-build static ES modules + hand-written SW + localStorage + Actions-assembled Pages are mutually consistent. The only versioned dependencies are GitHub Actions (checkout v6, upload-pages-artifact v5, deploy-pages v5, setup-node with Node LTS). The CSP allows everything the game uses (same-origin scripts/media, data: favicon, inline style mutation, the SW via default-src 'self').

**Pattern consistency:** naming extends the prototype's existing conventions (snake_case line ids with `_n` variants, injected `rng`). Pure/DOM separation matches the existing `missions.js` / `main.js` split.

**Structure alignment:** every decision D1–D11 has a home in the tree. The layer import rules (logic/content import nothing impure) are checkable.

### Requirements Coverage Validation ✅

**FR coverage:** FR-1 to FR-18 each map to files and tests (Requirements to Structure Mapping). FR-1's Guided Answer applies to column Missions. For stream Missions it is the existing reminder (see I2).

**NFR coverage:** durability (D2/D3, fixtures), availability (test gate, rollback by tag), offline (D9), performance (no framework, canvas, ~10 MB precache), audio (existing iOS handling preserved), privacy (CSP, on-device only, D11), non-reader UX (process patterns).

### Implementation Readiness Validation ✅

Decisions carry rationale and the only external versions. The MissionDef/ctx/store contracts have examples. The release checklist and anti-patterns are explicit.

### Gap Analysis Results

- **Critical:** C1 Preview stale cache within a Release (resolved).
- **Important:** I1 iOS home-screen storage separation (resolved in Release 1 note + footer warning). I2 stream-Mission Skill Record outcome (resolved: derived from the existing `wrongStreak`, no gameplay change). I3 missing `next` branch (resolved: fallback to `main`).
- **Minor:** suspended-PWA update latency (accepted, fits FR-17). Lock not persisted in read-only mode (accepted, visible in footer). Icon source (`gen-art.mjs` or derived from `img/copilot/ref.png`).

### Validation Issues Addressed

- **C1:** CI replaces `__BUILD__` in each branch's `sw.js` with that branch's short commit sha. Cache name `ftl-<channel>-<RELEASE>-<BUILD>`. SW not registered on `localhost`/`127.0.0.1`. This is the only CI file transformation. (Folded into D8/D9.)
- **I1:** Release 1 CHANGELOG instructs "install to home screen before playing". The Grown-up footer shows install status (`navigator.standalone` / display-mode).
- **I2:** stream Round = one catch. Outcome = `f` (wrongStreak 0), `r` (1), `g` (≥2), read from the `evaluateSort`-style state at catch time. The existing `remind` line serves as the Guided Answer. Gameplay is unchanged. (Accepted by Matt, 2026-11-19.)
- **I3:** the deploy job uses `main` for `site/next/` when `origin/next` doesn't exist. (Folded into D8.)

### Architecture Completeness Checklist

**Requirements Analysis**

- [x] Project context thoroughly analyzed
- [x] Scale and complexity assessed
- [x] Technical constraints identified
- [x] Cross-cutting concerns mapped

**Architectural Decisions**

- [x] Critical decisions documented with versions
- [x] Technology stack fully specified
- [x] Integration patterns defined
- [x] Performance considerations addressed

**Implementation Patterns**

- [x] Naming conventions established
- [x] Structure patterns defined
- [x] Communication patterns specified
- [x] Process patterns documented

**Project Structure**

- [x] Complete directory structure defined
- [x] Component boundaries established
- [x] Integration points mapped
- [x] Requirements to structure mapping complete

### Architecture Readiness Assessment

**Overall Status:** READY FOR IMPLEMENTATION

**Confidence Level:** high. Small surface, one user, and the riskiest parts (data durability, release safety) are guarded by tests in the deploy gate.

**Key Strengths:** what's tested is what ships (no build); the never-destroy data rules make rollback safe; Preview is fully isolated (storage, SW scope, caches); the Round flow is written once and shared; content-as-data keeps letters/Stickers/lines out of code.

**Areas for Future Enhancement:** save export/import; IndexedDB if records grow; multiple profiles (`profile` field reserved); adaptive difficulty from Skill Records; automated browser smoke test of the Preview (e.g. Playwright) if manual playtests start missing regressions.

### Implementation Handoff

**AI Agent Guidelines:**

- Follow all architectural decisions (D1–D11) exactly as documented
- Use implementation patterns consistently across all components; treat the Enforcement Guidelines as hard rules
- Respect project structure and layer boundaries
- Refer to this document for all architectural questions; when in doubt, ask Matt rather than add a dependency or change the saved-data shape

**First Implementation Priority:** Release 1: switch Pages source to GitHub Actions; add `pages.yml` (test both branches, stamp BUILD, assemble `site/` + `site/next/`); `platform/channel.js`, `logic/save.js`, `platform/storage.js` with fixtures and tests; `sw.js` + `precache.json` + `sw-register.js` + `manifest.webmanifest`; `CHANGELOG.md` with `r1`; the Sticker Book saved through the store. Create the `next` branch and ship r1 through it.
