---
stepsCompleted: [1, 2, 3, 4]
status: 'complete'
completedAt: '2026-11-21'
updatedAt: '2026-11-25'
updateNote: 'readiness review fixes (implementation-readiness-report-2026-11-21.md): 1.1 deploy setup, start-screen input, r4 split, Epic 4 release stories, minor AC tweaks; no music; single-tap picker'
inputDocuments:
  - _bmad-output/planning-artifacts/prds/prd-flyingtolearn-2026-11-11/prd.md
  - _bmad-output/planning-artifacts/prds/prd-flyingtolearn-2026-11-11/addendum.md
  - _bmad-output/planning-artifacts/architecture.md
  - _bmad-output/planning-artifacts/briefs/brief-flyingtolearn-2026-11-11/addendum.md
---

# Flying to Learn - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for Flying to Learn, decomposing the requirements from the PRD and Architecture requirements into implementable stories. There is no UX Design document; the PRD's cross-cutting guardrails (§5) and the architecture's child-facing UX rules stand in for it.

## Requirements Inventory

### Functional Requirements

FR1: Every Mission uses the same Round flow (prompt → choice → resolution): first Miss → retry, second Miss → Guided Answer, a Star for every completed Round (including Guided Answers), and no penalty, failure state, timer pressure or "wrong" sound. Each new Mission has logic tests of the same kind as Bird Count and Round Things.
FR2: The Mission Picker offers six Missions in Eagle Peaks as big picture cards, all available from the start. The Co-pilot says a card's name when it is focused or tapped. All six cards are reachable by touch, by arrow keys + Enter, and by pressing 1–6. Other Regions appear as "coming soon", can't be selected, and play a friendly line when tapped.
FR3: Counting Missions. Bird Count (exists): fly through the cloud with N birds, N = 1–10. Adding Clouds (new): "Two birds… plus one more! How many?", addition shown with visible birds, sums within 5, answer clouds show numerals 1–10. Neither Mission gives the answer away by size or position (existing column-size rule).
FR4: Sorting Missions. Round Things (exists): catch only round things. Color Catch (new): catch only things of the named color, one target color per Mission. Odd One Out (new): a group of 3–4 things flies by and he flies through the one that doesn't belong; groups cover shape, color and category (farm, ocean, sky, animals that fly). Non-matching things always drift away with no penalty.
FR5: Sound Clouds (Letter Sounds): "Which letter makes the *mmm* sound? Fly to it!" Clouds carry letters; MVP uses only m, s, a, ē. Sounds are held with no added "uh" ("mmmm", "ssss", "aaa" as in *and*, "eeee" as in *eat*), and every clip is approved by Matt before release. Letters look as the book prints them (ē with macron). The sound list is a single editable list (adding a sound needs no code change). On a second Miss, the Guided Answer says the sound again slowly and flies him to the correct letter.
FR6: The emoji Co-pilot is replaced by original, Grown-up-approved cartoon bald-eagle art (white head, brown body, yellow beak; young and cute with the adult white head) in at least three poses: talking, cheering, thinking/counting, all drawn from one approved reference image and matching the game's bright, simple, emoji-like look. No emoji eagle remains.
FR7: The Co-pilot Name (chosen by the Pilot) is spoken in the greeting and the landing line. Name lines are pre-generated; changing the name only requires regenerating those lines, not code.
FR8: Every Sticker earned is kept in the Sticker Book between Sessions and across Releases. Closing the game, restarting the iPad, or a new Release never removes Stickers. He can open the Sticker Book from the start screen without reading.
FR9: Each Mission completion awards a Sticker he doesn't have yet until he has them all; after that, duplicates show as a count (×2). About 30 Stickers.
FR10: Opening the Grown-up Area, or unlocking after landing, requires passing the Grown-up Gate, which a non-reading five-year-old can't pass (a written instruction such as "Tap the number seventeen" with numeral choices). The entry point is small and out of the way but findable. Failing the Gate causes no lockout and plays no sound; it simply closes.
FR11: A Grown-up can set the Session Timer to Off, 10, 15, 20 or 30 minutes; the setting is saved. When time runs out, the current Mission finishes and its Sticker is awarded, then the landing line plays, the jet lands, and the Sticker Book shows the Stickers earned this Session. After landing, Play stays locked (even after reopening) until a Grown-up passes the Gate. No countdown or warning is shown to the Pilot.
FR12: In the Grown-up Area, a Grown-up can see first-try accuracy per Skill over the last 7 days and since starting, plus the number of Rounds played.
FR13: Every Round saves a Skill Record (Skill, date, first-try correct / needed a retry / needed a Guided Answer). Records persist like the Sticker Book and never change gameplay in the MVP.
FR14: Matt can play each Release in a Preview that doesn't affect the Live Game. A Release reaches the Live Game only after Matt has checked it.
FR15: Features ship one at a time; each Release has a short note on what changed and what to watch for.
FR16: Saved data (Sticker Book, Skill Records, settings, Co-pilot Name) carries over to every future Release. If a Release can't read the saved data, it keeps the data untouched rather than resetting it.
FR17: A Release never interrupts a Session in progress; it applies the next time the game starts.
FR18: A Release can't be published unless all automated tests pass, including the existing prototype tests, unchanged.

### NonFunctional Requirements

NFR1: No reading required: every instruction, card and reward is spoken and shown as a picture (only exception: the Grown-up Gate).
NFR2: Runs smoothly on the family iPad (a few years old) in Safari and on a laptop.
NFR3: Installable to the home screen and playable offline after the first load; home-screen install is the recommended setup to protect saved data.
NFR4: Audio starts from the first tap, recovers after the iPad sleeps, and stays pleasant in a shared room (soft sfx, no grating loops). No background music in the MVP (decided by Matt, 2026-11-25).
NFR5: Privacy: only the Co-pilot Name, progress and settings are kept, all on the device. No accounts; no data leaves the device; nothing identifying the child goes in the public repo.
NFR6: Safety: no ads, purchases, external links, streaks or dark patterns. No live AI interaction with the Pilot; all voice, art and text are generated at authoring time and approved by a Grown-up.
NFR7: Feel: forgiving and juicy. Generous hit zones with a gentle pull toward choices; every success gets a sparkle, a sound and praise.
NFR8: Voice: every line uses the OpenAI `shimmer` voice, generated ahead of time; no API calls during play.
NFR9: Tone and art: calm, kind, silly, nothing scary. The jet stays navy and gold with no real insignia or lettering. All art and characters are original.
NFR10: Reliability: zero Releases that break the Live Game or lose saved data (SM-4). The Live Game is always playable.
NFR11: Content difficulty is not lowered to hit accuracy targets: counting stays up to 10, adding up to 5 (SM-C2). Stickers reward Mission completion only; no extra Sticker triggers (SM-C3).

### Additional Requirements

From `architecture.md` (decisions D1–D11, patterns, structure, validation):

- **No starter template.** The prototype is the foundation (no build step, zero runtime/dev dependencies). There is no project-initialization story; the first story is the first MVP Release.
- **Release 1 infrastructure (D8–D10):** switch GitHub Pages source to "GitHub Actions"; add `.github/workflows/pages.yml` that tests both `main` and `next`, stamps each branch's short commit sha into its `sw.js` (`__BUILD__`), assembles `site/` (main) + `site/next/` (next, falling back to main if absent), excludes non-shipping files, and deploys with upload-pages-artifact v5 / deploy-pages v5 (checkout v6). A red test on either branch blocks deploy. Add `dependabot.yml` for actions. Create the `next` branch.
- **Release flow (D10):** feature branch → `next` (Preview at `/flyingtolearn/next/`) → Matt playtests on his device → fast-forward `main` → tag `r<N>`. `CHANGELOG.md` entry `## r<N>: <title>` per Release; rollback = reset `main` to previous tag.
- **Saved-data store (D1–D2):** `localStorage`, key `ftl:<channel>:save` + `ftl:<channel>:backup:v<N>` before migrations; all access via `js/platform/storage.js` (`load/get/update/isReadOnly`). Schema v1 `{ v, stickers{id:count}, skills[[day,skillId,outcome]], settings{timerMin}, copilotName, lock{landed,at}, profile }`. Pure `normalize`/`migrate` in `js/logic/save.js`; unknown fields preserved on write; unreadable/newer data → read-only mode (play continues, nothing written, notice in Grown-up footer). `navigator.storage.persist()` on first Play. Fixture saves in `test/fixtures/saves/`.
- **Channel isolation (D3):** `js/platform/channel.js` derives `live|next` from the path; drives storage keys, cache names and SW scope. Preview copies the live save on first start if it has none (read-only on the live key).
- **Service worker (D9):** one hand-written `sw.js` for both channels, `precache.json` list, cache `ftl-<channel>-<RELEASE>-<BUILD>`, cache-first, live SW ignores `/next/`, `updateViaCache:'none'`, not registered on localhost. Waiting worker is activated only on the start screen before Play (`SKIP_WAITING` → reload once). `manifest.webmanifest` + home-screen icons.
- **Drift/consistency tests (D9):** `test/release.test.js` checks `precache.json` ↔ shipped files, `RELEASE` == top CHANGELOG entry, CSP present.
- **CSP meta tag (D7):** `default-src 'self'; img-src 'self' data:; media-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'`.
- **iOS storage separation (validation I1):** Release 1 note says install to home screen before playing; Grown-up footer shows install status and warns when running in a browser tab.
- **Grown-up footer diagnostics (D10):** release id, channel, storage status (persisted / read-only), record counts.
- **Session state machine (D6):** pure `js/logic/session.js`; timer counts visible play time from Play, in memory only, fresh each Session; `lock.landed = true` written before the landing animation; Gate clears the lock.
- **Gate (D7):** pure `js/logic/gate.js`, number 11–19 spelled out, 4 numeral choices incl. digit-swap distractor.
- **Mission refactor before Mission 4 (D5):** split `js/main.js` into `js/engine/*`, `js/missions/registry.js` + one def per Mission, shared runners `run-column.js` / `run-stream.js`; behaviour-preserving; `js/missions.js` and `js/lines.js` keep their paths and exports; `test/missions.test.js` never edited.
- **Skill Records (D4):** tuples `[YYYY-MM-DD, skillId, 'f'|'r'|'g']`; skill ids `count.groups10`, `count.add5`, `sort.shape`, `sort.color`, `sort.odd`, `sound.m|s|a|e`; emitted only by runners via `ctx.recordRound`; skipped Rounds record nothing. Stream Missions: a Round = one catch, outcome from the existing `wrongStreak` (0→f, 1→r, ≥2→g), no gameplay change (validation I2).
- **Content as data:** `js/content/stickers.js` (~30, stable ids), `skills.js`, `sounds.js` (the editable letter list), `colors.js`, `odd-groups.js`.
- **Voice/art pipelines:** `scripts/gen-voice.mjs` gains `--only=<prefix>` and `--takes=N`; name lines prefixed `name_`; letter-sound lines `sound_<letter>_held|ask|praise|slow`. New `scripts/gen-art.mjs` generates 3–4 eagle candidates to `audition/` and poses from approved `img/copilot/ref.png`. Prompts never reference studios, franchises, artists or existing characters.
- **Co-pilot Name privacy (D11):** name treated as non-identifying ("Captain Feathers" working candidate; Pilot makes the final choice). Steer away from identifying names before generating clips.
- **Naming/patterns:** kebab-case files and Mission ids; snake_case line ids (existing ids frozen); pure `js/logic/*` with injected `rng`/time; no `console.log` in shipped code; per-Release checklist (tests green, bump RELEASE, CHANGELOG, precache updated, additive data changes or migration + fixture).

### UX Design Requirements

No UX Design document exists. Child-facing UX constraints are captured in NFR1, NFR7, NFR9 and the architecture's Process Patterns (every screen change has a spoken line; every button has a picture and `aria-label`; no negative sfx, countdowns or failure states; answers never revealed by size/position/order).

### FR Coverage Map

FR1: Epic 4 - Shared Round flow (runners)
FR2: Epic 4 - Six-card Mission Picker
FR3: Epic 4 - Bird Count (kept) + Adding Clouds
FR4: Epic 4 - Round Things (kept) + Color Catch + Odd One Out
FR5: Epic 4 - Sound Clouds
FR6: Epic 3 - Eagle Co-pilot art
FR7: Epic 3 - Co-pilot Name lines
FR8: Epic 1 - Saved Sticker Book
FR9: Epic 1 - ~30 Stickers, unowned first, then ×N
FR10: Epic 2 - Grown-up Gate
FR11: Epic 2 - Session Timer and landing lock
FR12: Epic 5 - Progress table in the Grown-up Area
FR13: Epic 1 - Skill Records recorded from r1 (Bird Count, Round Things); every Epic 4 Mission records from its first Release
FR14: Epic 1 - Preview channel at /next/
FR15: Epic 1 - One feature per Release + CHANGELOG note
FR16: Epic 1 - Saved data survives upgrades; never reset
FR17: Epic 1 - Updates apply only at next start
FR18: Epic 1 - Test gate blocks deploy

Sequencing note: FR13 moved from PRD release item 8 into Epic 1 (r1) so SM-3 has a baseline from the first MVP Sessions (approved by Matt, 2026-11-19).

Sequencing note (readiness review, 2026-11-25): the Epic 4 engine split and shared runners ship as their own behaviour-preserving Release (r4) before any new Mission, so a regression in flight feel can be traced to one change. The PRD's 8 Releases become 9: r4 refactor, r5 Color Catch (with the new picker), r6 Adding Clouds, r7 Odd One Out, r8 Sound Clouds, r9 progress table.

**Story → FR traceability:**

| Story | FRs |
|---|---|
| 1.1 Test-gated deploy with a Preview channel | FR14, FR15, FR18 |
| 1.2 Saved data that is never lost | FR16 (FR8 foundation) |
| 1.3 A Sticker Book he keeps | FR8, FR9 |
| 1.4 Every Round is recorded | FR13 |
| 1.5 Installs, plays offline, updates only at start | FR17 (NFR3, NFR5) |
| 1.6 Release r1 | FR14, FR15 |
| 2.1 Grown-up Gate and Grown-up Area | FR10 |
| 2.2 Session Timer setting | FR11 |
| 2.3 The jet lands and Play stays locked | FR11, FR10 |
| 2.4 Release r2 | FR14, FR15 |
| 3.1 The Pilot picks his eagle | FR6 |
| 3.2 Co-pilot poses from the reference | FR6 |
| 3.3 The eagle flies with him | FR6 |
| 3.4 The Co-pilot says its name | FR7, FR16 |
| 3.5 Release r3 | FR14, FR15 |
| 4.1 Split the game engine out of main.js | FR1 (enabler), FR18 |
| 4.2 Shared Round runners and a Mission registry | FR1, FR13 |
| 4.3 Release r4 (refactor, no visible change) | FR14, FR15, FR18 |
| 4.4 Mission Picker for six Missions | FR2 |
| 4.5 Color Catch | FR4, FR1 |
| 4.6 Release r5 | FR14, FR15 |
| 4.7 Adding Clouds | FR3, FR1 |
| 4.8 Release r6 | FR14, FR15 |
| 4.9 Odd One Out | FR4, FR1 |
| 4.10 Release r7 | FR14, FR15 |
| 4.11 Letter-sound clips | FR5 |
| 4.12 Sound Clouds | FR5, FR1 |
| 4.13 Release r8 | FR14, FR15 |
| 5.1 Progress table | FR12 |
| 5.2 Release r9 | FR14, FR15 |

## Epic List

### Epic 1: Stickers that are kept forever
The Pilot's Stickers survive closing the game, restarting the iPad and every future Release. He opens his Sticker Book from the start screen and collects from about 30 Stickers. Every Round he plays is quietly recorded for later progress. Matt plays every change in a Preview before it reaches the Live Game; Releases are test-gated, never interrupt a flight, and the game installs to the home screen and plays offline.
**FRs covered:** FR8, FR9, FR13, FR14, FR15, FR16, FR17, FR18 · **Release r1**

### Epic 2: Time to land
A Grown-up sets a Session Timer behind the Grown-up Gate. When it runs out, the Pilot finishes his Mission, gets his Sticker, hears the landing line and sees today's Stickers; Play stays locked, even after reopening, until a Grown-up unlocks it.
**FRs covered:** FR10, FR11 · **Release r2**

### Epic 3: Meet the Co-pilot
An original bald-eagle Co-pilot, chosen by the Pilot from 3–4 candidates and named by him, replaces the emoji. It appears talking, cheering and thinking, and its name is spoken in the greeting and the landing line.
**FRs covered:** FR6, FR7 · **Release r3**

### Epic 4: Six Missions in Eagle Peaks
The Pilot picks any of six Missions across Counting, Sorting and Letter Sounds from a picture-card picker with "coming soon" Regions. Every Mission uses the same gentle Round flow and records Skill Records from day one.
**FRs covered:** FR1, FR2, FR3, FR4, FR5 · **Releases r4–r8**

### Epic 5: Is it working?
A Grown-up sees first-try accuracy for each Skill over the last 7 days and since starting, plus the number of Rounds played.
**FRs covered:** FR12 · **Release r9**

## Epic 1: Stickers that are kept forever

The Pilot's Stickers survive closing the game, restarting the iPad and every future Release; he opens his Sticker Book from the start screen; every Round is recorded for later progress; Matt previews every change, Releases are test-gated and never interrupt a flight, and the game installs to the home screen and plays offline. Story 1.1 is merged straight to `main` (the deploy pipeline must be on `main` before Pages switches to it; the Pilot sees no change). From Story 1.2 on, all stories land on `next`; the Live Game is promoted once, in Story 1.6 (r1).

### Story 1.1: Test-gated deploy with a Preview channel

As Matt (the Builder),
I want every push to be tested and deployed to a separate Preview before it can reach the Live Game,
So that nothing I build can break the game the Pilot plays every day.

**Acceptance Criteria:**

**Given** the repo currently deploys Pages straight from `main`
**When** `.github/workflows/pages.yml` is merged to `main` first, and only then Matt switches the Pages source to "GitHub Actions" (manual repo-settings step, documented in the README)
**Then** the Live Game never has a gap in deploys: the old branch deploy keeps serving until the workflow is present, and the first Actions run serves the same prototype
**And** a push to `main` or `next` runs a test job that checks out both branches and runs `npm test` on each, and a deploy job (`needs: test`) assembles `site/` from `main` and `site/next/` from `next`
**And** when `origin/next` doesn't exist, `site/next/` is built from `main`
**And** `scripts/`, `test/`, `_bmad-output/`, `audition/` and `*.md` (except `CHANGELOG.md`) are excluded from `site/`
**And** deploy uses `actions/checkout@v6`, `actions/upload-pages-artifact@v5`, `actions/deploy-pages@v5` with `concurrency: pages` and no cancel-in-progress.

**Given** the `github-pages` environment only allows deploys from the default branch by default
**When** Matt adds `next` under Settings → Environments → github-pages → Deployment branches (manual step, documented in the README next to the Pages-source switch)
**Then** a push to `next` deploys successfully instead of being rejected by environment protection rules.

**Given** a failing test on either branch
**When** the workflow runs
**Then** the deploy job does not run and the Live Game keeps serving the last good version.

**Given** the first successful run
**When** the Pilot opens `https://matcrostrat.github.io/flyingtolearn/`
**Then** the prototype plays exactly as before
**And** `https://matcrostrat.github.io/flyingtolearn/next/` serves the `next` branch.

**Given** the release notes requirement (FR15)
**When** this story is done
**Then** `CHANGELOG.md` exists with an `## r1: …` entry in progress, `.github/dependabot.yml` covers the `github-actions` ecosystem, the `next` branch exists on origin, and `test/missions.test.js` is unchanged and passing.

### Story 1.2: Saved data that is never lost

As a Grown-up,
I want the game to keep its saved data safe across every Release and never reset it,
So that the Pilot never loses his Stickers.

**Acceptance Criteria:**

**Given** `js/logic/save.js` (pure) and `js/platform/channel.js` + `js/platform/storage.js`
**When** the game boots
**Then** the store loads key `ftl:<channel>:save` (`live` at `/flyingtolearn/`, `next` under `/next/`), normalizes it to schema v1 `{ v, stickers, skills, settings{timerMin:0}, copilotName:null, lock{landed:false,at:null}, profile:'pilot1' }`, and exposes `load()`, `get()` (frozen snapshot), `update(fn)` and `isReadOnly()`
**And** no other module reads or writes `localStorage`.

**Given** a save containing fields this code doesn't know
**When** `update(fn)` writes
**Then** the unknown fields are preserved unchanged.

**Given** a save that fails to parse, or has `v` greater than `CURRENT_VERSION`
**When** the game boots
**Then** the store is read-only: the game plays normally, nothing is ever written to that key, and `isReadOnly()` is true.

**Given** a save at an older `v` (exercised with a test-only migration)
**When** it is migrated
**Then** the raw string is first copied to `ftl:<channel>:backup:v<old>` and the forward migration is pure and unit-tested.

**Given** `localStorage` throws on write (quota or private mode)
**When** `update(fn)` is called
**Then** the error is caught, logged with `console.error('[ftl]', …)`, and play continues on in-memory state.

**Given** the Preview channel has no save of its own
**When** it boots on a device that has a live save
**Then** it copies the live save into `ftl:next:save` without ever writing the live key.

**Given** the first press of Play
**When** `navigator.storage.persist` exists
**Then** it is requested once (best effort, failure ignored).

**And** `test/save.test.js` and `test/storage.test.js` (fake localStorage) cover normalize, unknown-field preservation, read-only on corrupt/newer data (fixtures `v1-empty.json`, `v1-typical.json`, `corrupt.txt`, `v99-future.json`), backup-before-migrate, write-failure tolerance and preview copy.

### Story 1.3: A Sticker Book he keeps

As the Pilot,
I want every Sticker I earn to stay in my Sticker Book and to keep getting new ones,
So that my collection grows every time I fly.

**Acceptance Criteria:**

**Given** `js/content/stickers.js` with about 30 Stickers, each with a stable lowercase id (e.g. `trex`) and emoji art
**When** a Mission completes
**Then** `logic/stickers.award(owned, set, rng)` returns a Sticker he doesn't have yet, or, once he owns them all, any Sticker (duplicate), and the store records `stickers[id] += 1`
**And** the existing sticker reveal and confetti play as before.

**Given** the start screen now has more than one control (today any tap or any key starts the game)
**When** this story is done
**Then** Play starts only from the big Play button, a tap on empty space, Enter or Space; a tap on any other start-screen button never also starts Play (no bubbling to the `#start` handler); and `B` opens the Sticker Book
**And** the Sticker Book button calls `unlockAudio()` synchronously in its own gesture and starts the voice preload, so its line plays (via the speech fallback if clips aren't loaded yet), and a later Play doesn't unlock or preload twice.

**Given** the start screen
**When** the Pilot taps the Sticker Book button (a picture button with an `aria-label`, no text to read) or presses `B`
**Then** the Sticker Book overlay shows every owned Sticker, duplicates with a ×N badge, and unowned slots as soft blank outlines
**And** the Co-pilot says a Sticker Book line, and any tap or key returns to the start screen.

**Given** he has earned Stickers
**When** the game is closed and reopened, or the iPad is restarted
**Then** all his Stickers are still in the Sticker Book.

**Given** the store is read-only
**When** he earns a Sticker
**Then** the reveal still plays and the Sticker shows for the rest of the Session, but nothing is written.

**And** `test/stickers.test.js` covers unowned-first, duplicates after completion, and never awarding an id not in the set; new voice lines are added to `js/lines.js` and generated with `npm run voice`.

### Story 1.4: Every Round is recorded

As a Grown-up,
I want each Round's result recorded per Skill from the very first MVP Session,
So that there is a baseline to measure learning against later.

**Acceptance Criteria:**

**Given** Bird Count
**When** a Round completes
**Then** a Skill Record `[YYYY-MM-DD (local), 'count.groups10', outcome]` is appended through `store.update`, with outcome `'f'` (correct first try), `'r'` (correct after one Miss) or `'g'` (Guided Answer)
**And** a pass with no choice records nothing.

**Given** Round Things
**When** the Pilot catches a round thing
**Then** a Skill Record `[day, 'sort.shape', outcome]` is appended with outcome from the current wrong-touch streak: 0 → `'f'`, 1 → `'r'`, 2 or more → `'g'`.

**Given** either Mission
**When** Records are written
**Then** gameplay, timing, sounds and Stars are exactly as before, and `test/missions.test.js` passes unchanged.

**And** the outcome mapping lives in pure `js/logic/round.js` with `test/round.test.js`, and `js/content/skills.js` lists the Skill ids with Grown-up labels.

### Story 1.5: Installs to the home screen, plays offline, updates only at start

As a Grown-up,
I want the game installed on the iPad home screen, working offline, and updating only when it next starts,
So that saved data is protected and an update never interrupts the Pilot mid-flight.

**Acceptance Criteria:**

**Given** `manifest.webmanifest` (name, `display: standalone`, `start_url: "./"`, navy-and-gold jet placeholder icons `img/icons/icon-180.png` and `icon-512.png`) linked from `index.html`
**When** a Grown-up uses "Add to Home Screen" on the iPad
**Then** the game opens full-screen from its own icon.

**Given** `sw.js` with `RELEASE = 'r1'` and `BUILD = '__BUILD__'`, and `precache.json` listing every shipped file
**When** the game has loaded once and the device goes offline
**Then** the game starts and plays fully offline, including voice clips
**And** the cache is named `ftl-<channel>-<RELEASE>-<BUILD>`, and activation deletes only that channel's old caches.

**Given** the deploy workflow
**When** a branch is assembled into `site/`
**Then** `__BUILD__` in that branch's `sw.js` is replaced with that branch's short commit sha, so each deploy triggers an update and a `next`-only deploy leaves the live `sw.js` byte-identical.

**Given** a new version is waiting
**When** the Pilot is in a Session
**Then** nothing changes until the game next starts.
**And when** the game next loads and is still on the start screen, before Play
**Then** `js/platform/sw-register.js` sends `SKIP_WAITING` and reloads once on `controllerchange`.

**Given** the live SW (scope `/flyingtolearn/`)
**When** a `/flyingtolearn/next/` URL is fetched
**Then** the live SW ignores it, and the Preview uses its own `sw.js` at `/flyingtolearn/next/`.

**Given** `localhost` or `127.0.0.1`
**When** the page loads
**Then** no service worker is registered.

**Given** `index.html`
**When** this story is done
**Then** it carries the CSP meta tag `default-src 'self'; img-src 'self' data:; media-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'` and the game runs with no CSP violations in the console.

**And** `test/release.test.js` fails if any shipped file under `js/ css/ audio/ img/` (plus `index.html`, `manifest.webmanifest`) is missing from `precache.json` or vice versa, if `RELEASE` doesn't match the top `CHANGELOG.md` entry, or if the CSP meta tag is missing.

### Story 1.6: Release r1 to the Live Game

As the Pilot,
I want the update with my saved Sticker Book to reach the game I play,
So that from today my Stickers are kept.

**Acceptance Criteria:**

**Given** Stories 1.1–1.5 are on `next` and CI is green
**When** Matt plays the Preview on his own device
**Then** he confirms: Stickers persist after closing and reopening, Skill Records appear in the saved data (inspected in the laptop browser's dev tools on the Preview), offline play works, and an update published mid-flight applies only at the next start.

**Given** the Preview is checked
**When** Matt promotes it
**Then** `main` is fast-forwarded to `next`, tagged `r1`, and the Live Game serves r1.

**Given** the iPad
**When** the Grown-up follows the r1 note
**Then** the game is installed to the home screen **before** the first saved Sticker is earned (iOS keeps home-screen and Safari storage separate), and the Pilot's first Sticker survives an iPad restart.

**And** the `CHANGELOG.md` r1 entry lists what changed and what to watch for, including the install-first instruction and a note that a home-screen app iOS keeps suspended in memory only counts as "starting" once it is fully closed or reloaded; the README documents the Preview URL, the release flow and the home-screen install.

## Epic 2: Time to land

A Grown-up sets a Session Timer behind the Grown-up Gate. When it runs out, the Pilot finishes his Mission, gets his Sticker, hears the landing line and sees today's Stickers; Play stays locked, even after reopening, until a Grown-up unlocks it. Builds on Epic 1's store (settings, lock) and Sticker Book.

### Story 2.1: Grown-up Gate and Grown-up Area

As a Grown-up,
I want a small, out-of-the-way Grown-up Area protected by a check the Pilot can't pass,
So that settings and progress are mine to manage without him changing them.

**Acceptance Criteria:**

**Given** the start screen
**When** a Grown-up looks for the entry point
**Then** there is a small, low-contrast button in a corner (with an `aria-label`), away from Play and the Sticker Book button, that opens the Grown-up Gate.

**Given** the Gate opens
**When** it is shown
**Then** it displays a written instruction "Tap the number <word>" for a random number 11–19 (`js/logic/gate.js`, injected `rng`) and four numeral choices that include the correct numeral and its digit-swap (e.g. 17 and 71)
**And** nothing about the Gate is spoken.

**Given** the Gate
**When** the correct numeral is tapped
**Then** the Grown-up Area opens.
**When** any wrong numeral is tapped, or the Gate is dismissed
**Then** it simply closes, with no sound, no message and no lockout, and can be reopened immediately with a new number.

**Given** the Grown-up Area
**When** it is open
**Then** it shows a close button, a placeholder section for settings, and a footer with the release id (read from the active cache name via `caches.keys()`, e.g. `ftl-live-r2-<sha>`, or "dev" when no service worker is active), channel (`live`/`next`), storage status (persisted / not persisted / read-only), install status with a warning "Not installed – progress may be lost. Add to Home Screen." when not running standalone, and counts of Stickers and Skill Records
**And** when the store is read-only the footer says so plainly.

**And** `test/gate.test.js` covers the number range, correct spelling of eleven–nineteen, four distinct choices, and inclusion of the correct numeral and its digit-swap.

### Story 2.2: Session Timer setting

As a Grown-up,
I want to set how long a Session lasts,
So that the game, not me, decides when it's time to stop.

**Acceptance Criteria:**

**Given** the Grown-up Area
**When** a Grown-up chooses the Session Timer
**Then** the options are Off, 10, 15, 20 and 30 minutes, the current choice is clearly marked, and the choice is saved to `settings.timerMin` through the store
**And** the saved choice is shown again after the game is closed and reopened.

**Given** `js/logic/session.js` (pure)
**When** the Pilot presses Play
**Then** a new Session starts with the saved limit, and `tick(session, dtVisible)` accumulates only visible play time (paused while the page is hidden)
**And** the Session is in memory only and starts fresh each time the game is opened.

**Given** the setting is changed mid-Session
**When** the Grown-up closes the Grown-up Area
**Then** the new limit applies from the next Session.

**Given** the timer is Off
**When** the Pilot plays
**Then** the Session never expires.

**And** no countdown, clock, progress bar or warning is ever shown or spoken to the Pilot; `test/session.test.js` covers visible-time accumulation, expiry, Off, and setting changes applying next Session.

### Story 2.3: The jet lands and Play stays locked

As the Pilot,
I want my flight to end with my Sticker and a happy landing,
So that stopping feels like part of the game, not like being cut off.

**Acceptance Criteria:**

**Given** the Session Timer has expired while a Mission is in progress
**When** that Mission completes
**Then** its Sticker reveal plays as normal, then the Co-pilot says the existing `refuel` line ("Our plane needs to land and refuel. Great flying today, pilot!", clip already approved), the jet lands, and the Sticker Book opens with the Stickers earned this Session highlighted
**And** the landing descent is canvas motion added alongside the plane code in `js/main.js` (`engine/` doesn't exist until Story 4.1, which moves it).

**Given** the Session Timer expires while the Pilot is in the Mission Picker or on the Sticker screen
**When** the next screen transition happens
**Then** the landing sequence plays instead of starting another Mission.

**Given** the Pilot leaves a Mission early (Home/Esc) after the timer has expired
**When** he returns to the picker
**Then** the landing sequence plays (no Sticker for the abandoned Mission).

**Given** landing begins
**When** the landing line starts
**Then** `lock = { landed: true, at: <ISO> }` is already written to the store, so closing the game mid-landing still reopens locked.

**Given** the game is locked
**When** it is opened (or reopened) and Play is tapped
**Then** Play shows the Sticker Book instead of the Mission Picker, with a friendly spoken line, and the Grown-up Gate entry is still available.

**Given** the game is locked
**When** a Grown-up passes the Gate
**Then** the lock is cleared and Play starts a new Session.

**Given** the store is read-only
**When** landing happens
**Then** the game locks for the rest of the open Session (the lock can't persist, which is the accepted limitation) and the footer notes read-only.

**And** the landing reuses `refuel` (no duplicate line); the locked-Play line is a new entry in `js/lines.js`, generated with `npm run voice`; `test/session.test.js` covers `onMissionComplete` → `'land'` after expiry, landing from the picker, and lock set/clear.

### Story 2.4: Release r2 to the Live Game

As a Grown-up,
I want the Gate and Session Timer live on the iPad,
So that Sessions end without a fight.

**Acceptance Criteria:**

**Given** Stories 2.1–2.3 are on `next` and CI is green, with `RELEASE = 'r2'` and a `## r2:` CHANGELOG entry
**When** Matt plays the Preview with a short timer
**Then** he confirms: the Gate can't be passed by tapping randomly without reading, the Mission finishes before landing, the game stays locked after closing and reopening, the Gate unlocks it, and r1's saved Stickers are all still there.

**Given** the Preview is checked
**When** Matt promotes it
**Then** `main` is fast-forwarded to `next`, tagged `r2`, and the iPad picks it up at its next start without losing Stickers or Skill Records.

**And** the r2 CHANGELOG entry says what to watch for: whether he accepts the landing happily, and whether the Grown-up can find the Gate entry.

## Epic 3: Meet the Co-pilot

An original bald-eagle Co-pilot, chosen by the Pilot from 3–4 candidates and named by him, replaces the emoji avatar. It appears talking, cheering and thinking, and its name is spoken in the greeting and the landing line. Depends on the Pilot's choices (PRD open question 1); nothing else depends on this epic.

### Story 3.1: The Pilot picks his eagle

As the Pilot,
I want to choose my Co-pilot from a few eagle pictures,
So that the eagle in my game is the one I picked.

**Acceptance Criteria:**

**Given** `scripts/gen-art.mjs` (Node ESM, reads `OPENAI_API_KEY` from `.env.local`, same style as `gen-voice.mjs`)
**When** Matt runs `npm run art:audition`
**Then** 3–4 candidate images are written to git-ignored `audition/` from a prompt describing an original cartoon bald eagle: white head, brown body, yellow hooked beak and feet, young and cute (big head, big kind eyes, rounded shapes) but with the adult white head, small aviator goggles and a navy-and-gold scarf, drawn as flat, bright, simple shapes with thick soft outlines on a transparent background
**And** the prompt never names studios, franchises, artists or existing characters, and never uses "in the style of".

**Given** the candidates
**When** the Pilot chooses one and Matt approves it (nothing scary, no real insignia, reads clearly as a bald eagle, sits comfortably next to emoji)
**Then** the chosen image is committed as `img/copilot/ref.png`, sized for 2x on iPad with a small file size.

**And** the script never runs in the game, and no key or generated candidate is committed.

### Story 3.2: Co-pilot poses from the reference

As the Pilot,
I want my eagle to talk, cheer and think,
So that it feels like a real friend flying with me.

**Acceptance Criteria:**

**Given** the approved `img/copilot/ref.png`
**When** Matt runs `npm run art` (`gen-art.mjs` in pose mode, using the reference as the image input)
**Then** candidates for the `talk`, `cheer` and `think` poses are written to `audition/`.

**Given** the pose candidates
**When** Matt approves one per pose
**Then** they are committed as `img/copilot/talk.png`, `cheer.png` and `think.png` with transparent backgrounds, 2x iPad size and small files, and every pose is clearly the same character as `ref.png`.

**And** any pose that drifts from the reference is regenerated, not accepted.

### Story 3.3: The eagle flies with him

As the Pilot,
I want to see my eagle next to everything the Co-pilot says,
So that the voice and the character are one friend.

**Acceptance Criteria:**

**Given** the approved poses
**When** the Co-pilot speaks a prompt, greeting, intro or instruction
**Then** the speech bubble shows the `talk` pose instead of the 🧑‍✈️ emoji avatar.

**Given** a correct answer, a catch, a Sticker reveal or the landing line
**When** the Co-pilot reacts
**Then** the `cheer` pose shows.

**Given** a "let's count together" / Guided Answer sequence
**When** it plays
**Then** the `think` pose shows.

**Given** the whole game
**When** this story is done
**Then** no emoji Co-pilot avatar remains in `index.html`, CSS or code, the pose images are preloaded at start and listed in `precache.json`, and the game still plays offline.

**And** if an image fails to load, the bubble still shows the text and the voice still plays (no broken-image icon); `engine/copilot.js` (or the bubble module) owns pose selection; optionally the home-screen icons are regenerated from `ref.png`.

### Story 3.4: The Co-pilot says its name

As the Pilot,
I want my Co-pilot to use the name I gave it,
So that it feels like mine.

**Acceptance Criteria:**

**Given** the Pilot has chosen the Co-pilot Name and Matt has confirmed it is non-identifying (not the Pilot's or a family member's name; D11)
**When** Matt sets it in one place (`js/content/copilot.js`, `COPILOT_NAME`)
**Then** `js/lines.js` gains `name_hello` (greeting, e.g. "Hi, pilot! It's me, <name>! Ready to fly?") and `name_landing` (e.g. "Our plane needs to land and refuel. Great flying today, pilot! Love, <name>"), built from that constant.

**Given** `scripts/gen-voice.mjs --only=name_`
**When** Matt runs it
**Then** only the `name_*` clips are regenerated in the `shimmer` voice, and Matt approves them by ear.

**Given** the game starts
**When** the greeting plays
**Then** `name_hello` is used, and the landing sequence from Story 2.3 uses `name_landing` in place of `refuel` (`refuel` stays in `LINES` unchanged)
**And** the store's `copilotName` is set from `COPILOT_NAME`, so it carries over with the saved data and shows in the Grown-up Area.

**And** changing the name later requires only editing `COPILOT_NAME` and re-running `--only=name_`, with no other code changes; a new `test/lines.test.js` confirms every `name_*` id used in code exists in `LINES`.

### Story 3.5: Release r3 to the Live Game

As the Pilot,
I want my eagle in the game I play,
So that I meet my Co-pilot the next time I fly.

**Acceptance Criteria:**

**Given** Stories 3.1–3.4 are on `next` and CI is green, with `RELEASE = 'r3'` and a `## r3:` CHANGELOG entry
**When** Matt plays the Preview
**Then** he confirms: every pose appears at the right moments, the eagle looks at home next to the jet, clouds and emoji, the name is spoken in the greeting and the landing line, offline play still works, and r1–r2 saved data is intact.

**Given** the Preview is checked
**When** Matt promotes it
**Then** `main` is fast-forwarded to `next`, tagged `r3`, and the Live Game serves r3 at the next start.

**And** the r3 CHANGELOG entry says what to watch for: whether he recognizes "his" eagle and reacts to hearing its name.

## Epic 4: Six Missions in Eagle Peaks

The Pilot picks any of six Missions across Counting, Sorting and Letter Sounds from a picture-card picker with "coming soon" Regions. Every Mission uses the same gentle Round flow and records Skill Records from day one. Ships as five Releases: r4 (engine split + runners, no visible change), r5 (six-card picker + Color Catch), r6 (Adding Clouds), r7 (Odd One Out), r8 (Sound Clouds). Each Release is its own story: Matt's Preview check and promotion.

### Story 4.1: Split the game engine out of main.js

As Matt (the Builder),
I want the flight, world, drawing and effects code in its own modules,
So that four new Missions can be added without growing one 900-line file.

**Acceptance Criteria:**

**Given** `js/main.js`
**When** this story is done
**Then** loop/resize, world and parallax, plane physics (auto-level, soft bounds, magnet, trail, and the Story 2.3 landing descent), answer-cloud column spawn/draw/hit, flying-object stream spawn/draw/catch, and particles/confetti/floaters live in `js/engine/loop.js`, `world.js`, `plane.js`, `column.js`, `stream.js` and `fx.js`
**And** `js/main.js` keeps boot, screens and the two existing Mission scripts, calling into `engine/*`.

**Given** the refactor
**When** Bird Count and Round Things are played on the Preview
**Then** flight feel, timing, visuals, sounds, Stars, Stickers and Skill Records are identical to the current Live release, checked side by side against Live with this list: auto-level when steering stops, soft-bounce "boing" at top and bottom, magnet pull toward answer clouds, trail and parallax, the count-together slow-down and autopilot, the sort reminder after three non-round touches, confetti and the Sticker reveal, Home/Esc abort mid-Mission, landing and the locked start screen.

**And** `js/missions.js` and `js/lines.js` keep their paths and exports, `test/missions.test.js` passes unchanged, `engine/*` imports no learning logic or saved data, new files are added to `precache.json`, and there is no `console.log` in shipped code.

### Story 4.2: Shared Round runners and a Mission registry

As the Pilot,
I want every Mission to treat my mistakes the same gentle way,
So that every new Mission feels safe from my first try.

**Acceptance Criteria:**

**Given** `js/missions/run-column.js`
**When** it runs a column Mission definition
**Then** it owns the FR1 flow once: prompt → fly → `def.evaluate` → correct (praise, Star) / first Miss (retry line, `def.retryRound`) / second Miss (`def.guide` Guided Answer, autopilot through the correct cloud, Star), a skipped pass re-asks without counting a Miss, and exactly one `ctx.recordRound({ skillId, outcome })` per completed Round.

**Given** `js/missions/run-stream.js`
**When** it runs a stream Mission definition
**Then** it owns catch-until-goal: matches give a pop and a Star, non-matches drift away with a soft whoosh and no penalty, the existing reminder plays after repeated non-matches, and each catch records one Round with outcome from the wrong-touch streak (0 → `f`, 1 → `r`, ≥2 → `g`).

**Given** `js/missions/registry.js`, `bird-count.js` and `round-things.js`
**When** Bird Count and Round Things are played
**Then** they run through the runners as `MissionDef`s (`{ id, track, kind, skills, card, intro, complete, … }`, ids `bird-count` and `round-things`) and behave exactly as before.

**Given** a runner throws
**When** the error is caught at `startMission`
**Then** it is logged with `console.error('[ftl]', …)`, the Mission is aborted, and the Pilot returns to the picker with a friendly line, never a blank screen.

**And** every `await` in a runner goes through `guard()`; `test/registry.test.js` checks every registered def has the required fields for its `kind` and that every line id it references exists in `LINES`; `test/missions.test.js` passes unchanged.

### Story 4.3: Release r4 to the Live Game (refactor, no visible change)

As the Pilot,
I want my game to keep flying exactly the same after the engine is rebuilt underneath,
So that the four new Missions arrive without ever breaking the two I love.

**Acceptance Criteria:**

**Given** Stories 4.1–4.2 are on `next` and CI is green, with `RELEASE = 'r4'` and a `## r4:` CHANGELOG entry
**When** Matt plays the Preview on the iPad and the laptop
**Then** he confirms the Story 4.1 side-by-side checklist passes for Bird Count and Round Things, Skill Records are still written, and r1–r3 saved data is intact.

**Given** the Preview is checked
**When** Matt promotes it
**Then** `main` is fast-forwarded to `next`, tagged `r4`, and the Live Game serves r4 at the next start.

**And** the r4 CHANGELOG entry says it has no visible change, and what to watch for: anything that feels different in flight, timing or sound (if so, roll back to `r3`).

### Story 4.4: Mission Picker for six Missions

As the Pilot,
I want big picture cards I can pick without reading,
So that I can choose any Mission myself.

**Acceptance Criteria:**

**Given** the registry
**When** the Mission Picker opens
**Then** it shows one big picture card per registered Mission (up to six), in registry order, each with a picture and an `aria-label`, all available with no unlocking.

**Given** a card
**When** it is tapped
**Then** one tap starts the Mission, as it does today: the Co-pilot says that Mission's name (`card_<mission_snake>` line) and the Mission's intro follows straight after (decided by Matt, 2026-11-25: keep single tap).
**When** it is focused with the arrow keys
**Then** the Co-pilot says that Mission's name, and Enter or Space starts it
**And** focus never depends on hover (`pointerenter`), which doesn't exist on iPad touch.

**Given** the keyboard
**When** the Pilot presses 1–6
**Then** the matching card starts; arrow keys move focus across all cards, wrapping at the ends.

**Given** the picker
**When** it is shown
**Then** the other Regions (Dino Valley, Volcano Island, Whirlwind Plains, Space Lagoon) appear as greyed "coming soon" pictures that can't be selected; tapping one plays a friendly line and does nothing else.

**And** the layout fits six cards plus the Regions on the iPad in landscape and portrait without scrolling; new lines are generated with `npm run voice`.

### Story 4.5: Color Catch

As the Pilot,
I want to catch only the things of the color the Co-pilot names,
So that I learn my colors while flying.

**Acceptance Criteria:**

**Given** `js/content/colors.js` (a small palette with spoken names, e.g. red, yellow, blue, green) and pure `js/logic/color-catch.js`
**When** Color Catch starts
**Then** one target color is picked for the whole Mission (`setup(rng)`), the Co-pilot names it ("Let's catch only the red things!"), and the stream mixes target-colored and other-colored emoji things.

**Given** the stream
**When** the Pilot catches a target-colored thing
**Then** it pops with a sparkle, a sound, praise and a Star, and a `sort.color` Skill Record is written.
**When** he touches a thing of another color
**Then** it drifts away with no penalty and no negative sound.

**Given** generated items
**When** tested
**Then** target items appear often enough that a Mission completes in about 1–3 minutes, no item's size or speed gives away whether it matches, and the same color is never both target and distractor
**And** because emoji colors vary by platform and the test can't see rendering, every emoji in `colors.js` is checked by eye on the iPad during the Preview playtest (Story 4.6).

**Given** 6 catches
**When** the Mission completes
**Then** the Sticker reveal plays and a Sticker is saved as in every Mission.

**And** `test/color-catch.test.js` covers single target color per Mission, a match/non-match mix, and no ambiguous items; the def is `kind: 'stream'`, id `color-catch`; lines (`color_catch_intro`, per-color prompts, `card_color_catch`) are generated and approved.

### Story 4.6: Release r5 to the Live Game

As the Pilot,
I want the new picker and Color Catch in the game I play,
So that I can start learning my colors.

**Acceptance Criteria:**

**Given** Stories 4.4–4.5 are on `next` and CI is green, with `RELEASE = 'r5'` and a `## r5:` CHANGELOG entry
**When** Matt plays the Preview
**Then** he confirms: Bird Count and Round Things unchanged, the picker works by single tap and by keyboard (arrows, Enter, 1–6), "coming soon" Regions only play their line, Color Catch completes, every color emoji reads clearly on the iPad, and saved data is intact.

**Given** the Preview is checked
**When** Matt promotes it
**Then** `main` is fast-forwarded to `next`, tagged `r5`, and the Live Game serves r5 at the next start.

**And** the r5 CHANGELOG entry says what to watch for: whether he names the colors back, and whether the new picker is still obvious to him.

### Story 4.7: Adding Clouds

As the Pilot,
I want to see some birds, then more birds join, and fly to how many there are,
So that I learn to add and to recognize numerals.

**Acceptance Criteria:**

**Given** pure `js/logic/adding-clouds.js`
**When** a Round is generated
**Then** it has addends `a ≥ 1`, `b ≥ 1` with `a + b ≤ 5`, and a column of answer clouds showing **numerals** (from 1–10) that includes the sum, with distinct options and, in early Rounds, easier non-adjacent distractors (same approach as Bird Count).

**Given** a Round
**When** it is prompted
**Then** `a` birds fly in and stay visible, the Co-pilot says "<a> birds… plus <b> more! How many?" as `b` more birds join them, and the answer clouds approach; all birds stay visible until the Round resolves.

**Given** the answer clouds
**When** they are drawn
**Then** every cloud is the same size and the correct cloud's position is random, so neither size nor position gives the answer away (column-size rule).

**Given** a first Miss
**When** it happens
**Then** the retry line plays and the same sum is re-asked with a new cloud set.
**Given** a second Miss
**When** it happens
**Then** the Guided Answer counts all the birds together one by one with spoken numbers, then autopilots through the correct numeral cloud, and he still gets a Star.

**And** each completed Round records `count.add5`; `test/adding-clouds.test.js` covers addend/sum bounds, numeral options in 1–10, distinct options including the sum, and the retry keeping the same sum; one prompt line per (a, b) pair (`adding_clouds_ask_<a>_<b>`) plus intro/complete/card lines are generated and approved.

### Story 4.8: Release r6 to the Live Game

As the Pilot,
I want Adding Clouds in the game I play,
So that I can start adding.

**Acceptance Criteria:**

**Given** Story 4.7 is on `next` and CI is green, with `RELEASE = 'r6'` and a `## r6:` CHANGELOG entry
**When** Matt plays the Preview
**Then** he confirms: Adding Clouds completes, earlier Missions are unchanged, and saved data is intact.

**Given** the Preview is checked
**When** Matt promotes it
**Then** `main` is fast-forwarded to `next`, tagged `r6`, and the Live Game serves r6 at the next start.

**And** the r6 CHANGELOG entry says what to watch for: whether he counts the birds or recognizes the numerals.

### Story 4.9: Odd One Out

As the Pilot,
I want to spot the thing that doesn't belong and fly through it,
So that I learn to sort by shape, color and kind.

**Acceptance Criteria:**

**Given** `js/content/odd-groups.js`
**When** it is defined
**Then** it holds curated groups across shape (round / not round), color, and category (farm, ocean, sky, animals that fly), each with a spoken "what they share" line and members that are unambiguous emoji.

**Given** pure `js/logic/odd-one-out.js`
**When** a Round is generated
**Then** it shows 3 or 4 things in one column, exactly one of which doesn't belong under that group's rule, and the odd one never also matches the others under that rule
**And** the odd one's position is random and every item is drawn the same size.

**Given** a Round
**When** it is prompted
**Then** the Co-pilot asks "Which one doesn't belong? Fly through it!" and the group flies in.

**Given** a first Miss
**When** it happens
**Then** the retry line plays and a new group of the same rule is shown.
**Given** a second Miss
**When** it happens
**Then** the Guided Answer says what the others share (e.g. "These all live in the ocean! The cow lives on a farm!"), highlights the odd one, autopilots through it, and he still gets a Star.

**And** each completed Round records `sort.odd`; `test/odd-one-out.test.js` covers exactly one odd item per Round, 3–4 items, random position, and that every group in content passes an unambiguity check; lines are generated and approved.

### Story 4.10: Release r7 to the Live Game

As the Pilot,
I want Odd One Out in the game I play,
So that I can practise spotting what doesn't belong.

**Acceptance Criteria:**

**Given** Story 4.9 is on `next` and CI is green, with `RELEASE = 'r7'` and a `## r7:` CHANGELOG entry
**When** Matt plays the Preview
**Then** he confirms: Odd One Out completes, every group is unambiguous on the iPad, earlier Missions are unchanged, and saved data is intact.

**Given** the Preview is checked
**When** Matt promotes it
**Then** `main` is fast-forwarded to `next`, tagged `r7`, and the Live Game serves r7 at the next start.

**And** the r7 CHANGELOG entry says what to watch for: which rule types (shape, color, category) he finds hard.

### Story 4.11: Letter-sound clips the way the book says them

As a Grown-up,
I want every letter sound held the way *100 Easy Lessons* teaches it, approved by ear,
So that the game reinforces the book instead of confusing it.

**Acceptance Criteria:**

**Given** `js/content/sounds.js`, the single editable list
**When** it is created
**Then** it has entries for `m`, `s`, `a` and `e`, each with `key`, display `glyph` (`'m'`, `'s'`, `'a'`, `'ē'` using the precomposed U+0113), Skill id (`sound.<key>`), and TTS text/instruction variants from the brief addendum's table.

**Given** `scripts/gen-voice.mjs --takes=4`
**When** Matt runs it for the held sounds
**Then** about 4 takes per `sound_<key>_held` and `sound_<key>_slow` are written to git-ignored `audition/`, varying the text and instructions (e.g. "hold the sound, no vowel after it"; for **a**, "the short a at the start of 'and', not the letter name").

**Given** the takes
**When** Matt picks one per clip by ear (held, no added "uh", sound not letter name)
**Then** the approved take is committed as `audio/sound_<key>_held.mp3` / `_slow.mp3`; if no take is right, Matt's own recording replaces the file.

**Given** the lead-in and praise lines
**When** `npm run voice` runs
**Then** `sound_<key>_ask` ("Which letter makes the…") and `sound_<key>_praise` ("Yes! That's the … sound!") are generated in `shimmer`, so the held sound is the only tricky clip.

**And** `test/release.test.js` fails if any entry in `sounds.js` is missing any of its four `sound_<key>_*` clips in `audio/` or `precache.json`.

### Story 4.12: Sound Clouds

As the Pilot,
I want to fly to the letter that makes the sound I hear,
So that I practise the sounds I'm learning in my book.

**Acceptance Criteria:**

**Given** pure `js/logic/sound-clouds.js`
**When** a Round is generated
**Then** the target is drawn from `sounds.js` (balanced across letters within a Mission), and the answer clouds carry distinct letters from the same list (2 options in early Rounds, up to 4 later), same size, random position.

**Given** a Round
**When** it is prompted
**Then** the Co-pilot plays `sound_<key>_ask` then `sound_<key>_held`, and the clouds show the letters as the book prints them (lowercase, simple shapes, **ē** with its macron rendering correctly on the iPad).

**Given** a correct choice
**When** he flies through it
**Then** `sound_<key>_praise` plays with a sparkle and a Star.
**Given** a first Miss
**When** it happens
**Then** the retry line plays, the held sound is repeated, and a new cloud set is shown.
**Given** a second Miss
**When** it happens
**Then** the Guided Answer plays `sound_<key>_slow`, highlights the correct letter and autopilots him through it, and he still gets a Star.

**Given** a new sound is added later
**When** an entry and its four approved clips are added
**Then** it appears in Sound Clouds with no code change (covered by a test with an extra fixture entry).

**And** each completed Round records `sound.<key>`; only sounds on the list are ever used; `test/sound-clouds.test.js` covers target-in-options, distinct letters, option counts by Round, balance across letters, and the data-only extension.

### Story 4.13: Release r8 to the Live Game

As the Pilot,
I want Sound Clouds in the game I play,
So that I can practise the sounds from my book.

**Acceptance Criteria:**

**Given** Stories 4.11–4.12 are on `next` and CI is green, with `RELEASE = 'r8'` and a `## r8:` CHANGELOG entry
**When** Matt plays the Preview
**Then** he confirms: every sound is correct, ē renders with its macron on the iPad, all six Missions are in the picker, and saved data is intact.

**Given** the Preview is checked
**When** Matt promotes it
**Then** `main` is fast-forwarded to `next`, tagged `r8`, and the Live Game serves r8 at the next start.

**And** the r8 CHANGELOG entry says what to watch for: which sounds he confuses, especially **a** and **ē**.

## Epic 5: Is it working?

A Grown-up sees first-try accuracy for each Skill over the last 7 days and since starting, plus the number of Rounds played, so SM-3 can be measured. Reads the Skill Records that Epics 1 and 4 have been writing since r1; nothing here changes gameplay.

### Story 5.1: Progress table in the Grown-up Area

As a Grown-up,
I want a simple table of how he's doing in each Skill,
So that I can see whether the game is actually teaching him.

**Acceptance Criteria:**

**Given** pure `js/logic/progress.js`
**When** it aggregates the saved Skill Records with an injected `today`
**Then** for each Skill it returns Rounds played and first-try accuracy (`f` ÷ all Rounds) for the last 7 days (today and the 6 previous local days) and for all time, plus total Rounds played.

**Given** the Grown-up Area (behind the Gate)
**When** it opens
**Then** it shows the table grouped by Track (Counting, Sorting, Letter Sounds), one row per Skill from `js/content/skills.js` with its Grown-up label, columns for 7-day accuracy, 7-day Rounds, all-time accuracy and all-time Rounds, and a total Rounds line
**And** accuracy is shown as a whole-number percentage.

**Given** a Skill with no Records in a period
**When** the table renders
**Then** that cell shows "—", not 0%.

**Given** a Skill id in the saved Records that isn't in `skills.js` (e.g. from a newer or removed Mission)
**When** the table renders
**Then** it is still shown under its raw id rather than dropped, and the saved Records are never modified.

**Given** the store is read-only
**When** the table renders
**Then** it shows the loaded Records normally.

**And** the table never appears outside the Grown-up Area and never changes gameplay; `test/progress.test.js` covers the 7-day window boundary (day 7 excluded), all-time totals, the empty-period "—", unknown Skill ids, and a year of fixture Records (365 days × 60 Records) aggregating in under 50 ms in Node.

### Story 5.2: Release r9 to the Live Game

As a Grown-up,
I want the progress table on the iPad,
So that I can track the ~80% first-try target for each Skill.

**Acceptance Criteria:**

**Given** Story 5.1 is on `next` and CI is green, with `RELEASE = 'r9'` and a `## r9:` CHANGELOG entry
**When** Matt opens the Preview's Grown-up Area with real-shaped data (the Preview's copy of the live save)
**Then** the numbers match a hand count from the saved Records for at least one Skill, and r1–r8 saved data is intact.

**Given** the Preview is checked
**When** Matt promotes it
**Then** `main` is fast-forwarded to `next`, tagged `r9`, and the MVP is complete.

**And** the r9 CHANGELOG entry notes the baseline: Records began in r1 for Bird Count and Round Things, and at each Mission's own Release for the others.
