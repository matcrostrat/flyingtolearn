---
baseline_commit: 89248eafe5a6aadea83c25c260084441842b0ca1
---

# Story 1.4: Every Round is recorded

Status: done

<!-- Note: Validation is optional. Run validate-create-story for quality check before dev-story. -->

## Story

As a Grown-up,
I want each Round's result recorded per Skill from the very first MVP Session,
so that there is a baseline to measure learning against later.

## Acceptance Criteria

1. **Bird Count records each Round.** Given Bird Count, when a Round completes, a Skill Record `[YYYY-MM-DD (local), 'count.groups10', outcome]` is appended through `store.update`, with outcome `'f'` (correct first try), `'r'` (correct after one Miss) or `'g'` (Guided Answer). A pass with no choice records nothing.
2. **Round Things records each catch.** Given Round Things, when the Pilot catches a round thing, a Skill Record `[day, 'sort.shape', outcome]` is appended with outcome from the current wrong-touch streak: 0 → `'f'`, 1 → `'r'`, 2 or more → `'g'`.
3. **Gameplay unchanged.** Given either Mission, when Records are written, gameplay, timing, sounds and Stars are exactly as before, and `test/missions.test.js` passes unchanged.
4. **Pure logic, content and tests.** The outcome mapping lives in pure `js/logic/round.js` with `test/round.test.js`, and `js/content/skills.js` lists the Skill ids with Grown-up labels.

## Tasks / Subtasks

- [x] Task 0: Branch (prereq)
  - [x] `next` is clean at `89248ea` (1.3 merged and done). Create `feat/1-4-skill-records` from `next`. Never commit to `main`. Commit/push only when Matt asks.

- [x] Task 1: Skill content `js/content/skills.js` (AC: 4)
  - [x] Data only. Named export `SKILLS`: an ordered array of `{ id, track, label }` (the order is the row order for the Story 5.1 table). Also export `SKILL_IDS = SKILLS.map((s) => s.id)`.
  - [x] Header comment: Skill ids are permanent once shipped, because saved Skill Records are keyed by them (D4). Never rename or reuse one. Labels are Grown-up-facing and may change freely.
  - [x] Use exactly these 9 (D4 lists them all; listing them now pins the ids before any Mission ships):

    | id | track | label |
    |---|---|---|
    | `count.groups10` | `counting` | `Counting groups to 10` |
    | `count.add5` | `counting` | `Adding within 5` |
    | `sort.shape` | `sorting` | `Sorting by shape` |
    | `sort.color` | `sorting` | `Sorting by color` |
    | `sort.odd` | `sorting` | `Odd one out` |
    | `sound.m` | `sounds` | `Letter sound m` |
    | `sound.s` | `sounds` | `Letter sound s` |
    | `sound.a` | `sounds` | `Letter sound a` |
    | `sound.e` | `sounds` | `Letter sound ē` |

    Only `count.groups10` and `sort.shape` are recorded in r1. The rest are recorded from their Missions' first Releases (Epic 4).

- [x] Task 2: Pure logic `js/logic/round.js` (AC: 1, 2, 4)
  - [x] Header comment: pure, DOM-free; the outcome codes are the saved-data contract (`'f'|'r'|'g'`, D4); no clock or randomness *calls*; time comes in as a `Date` parameter.
  - [x] `export const OUTCOMES = ['f', 'r', 'g'];`
  - [x] `outcomeFromMisses(misses)` → `'f'` for 0, `'r'` for 1, `'g'` for ≥ 2. Anything that is not a number ≥ 1 (negative, `NaN`, `undefined`) → `'f'`. Implement as `misses >= 2 ? 'g' : misses >= 1 ? 'r' : 'f'`. Used by both Missions, and by the Story 4.2 runners later.
  - [x] `streamTouch(misses, matched)` → `{ misses, outcome }`. This is the stream-Mission tally:
    - matched → `{ misses: 0, outcome: outcomeFromMisses(misses) }`
    - not matched → `{ misses: misses + 1, outcome: null }`

    **Why this exists, and why `evaluateSort`'s `wrongStreak` must NOT be used:** `evaluateSort` (frozen in `js/missions.js`) resets `wrongStreak` to 0 when it plays the reminder (the 3rd non-round touch in a row), and the state it returns after a catch is also 0. Reading it would record a catch right after a reminder as `'f'`, when the reminder is the Guided Answer for stream Missions (architecture I2). That should be `'g'`, and "2 or more → `'g'`" in AC 2 only holds if the count does not reset at the reminder. So keep a separate tally that resets **only on a catch**. Gameplay (the reminder timing) stays on `evaluateSort`, unchanged.
  - [x] `localDay(date)` → `'YYYY-MM-DD'` from the **local** calendar: `date.getFullYear()`, `date.getMonth() + 1`, `date.getDate()`, zero-padded. **Never `toISOString().slice(0, 10)`**: that is the UTC day, so an evening Session in the US would be recorded under tomorrow. No `padStart` concerns (Safari 10+), but plain string concat is fine too.
  - [x] `skillRecord(date, skillId, outcome)` → `[localDay(date), skillId, outcome]`, the D4 tuple. Returns `null` if `skillId` isn't a non-empty string or `outcome` isn't in `OUTCOMES` (so a bug can never write junk into the save; the caller skips `null`).
  - [x] One-line `/** */` per export. Imports nothing. No `Date.now()`, `new Date()`, `Math.random()`, DOM or storage.
  - [x] Add a JSDoc `@typedef {[string, string, 'f'|'r'|'g']} SkillRecord` here and point `SaveData.skills` in `js/logic/save.js` at it (`@property {Array<SkillRecord|unknown>} skills`, comment-only edit; see Task 4 for why "unknown" stays).

- [x] Task 3: Record Rounds in `js/main.js` (AC: 1, 2, 3)
  - [x] Imports: `outcomeFromMisses`, `streamTouch`, `skillRecord` from `./logic/round.js`. Don't import `content/skills.js` in `main.js` (nothing needs labels yet). Use two module constants for the ids: `const SKILL_COUNT = 'count.groups10';` `const SKILL_SORT = 'sort.shape';` (Story 4.2 moves these into the `MissionDef.skills`).
  - [x] One controller helper, shaped like the future `ctx.recordRound(result)` (architecture "Round result"):
    ```js
    // One Skill Record per completed Round (D4). Never affects gameplay; nothing throws at the Pilot.
    function recordRound({ skillId, outcome }) {
      if (!store) return; // store failed at boot: records are simply not kept
      const rec = skillRecord(new Date(), skillId, outcome);
      if (!rec) return console.error('[ftl]', 'bad round result', skillId, outcome);
      store.update((d) => {
        d.skills.push(rec);
      });
    }
    ```
    `store.update` already catches `fn` errors and write failures, and in read-only mode it keeps the Record in memory and writes nothing. **Do not add a read-only branch** (same rule as 1.3). `new Date()` is called in `main.js`, never in `js/logic/`.
  - [x] **Bird Count (`runCount`, `main.js:193`)**. Record at the same moment the Star is given, so Stars and Records stay 1:1 and a 🏠 abort during the praise line doesn't lose a finished Round:
    - `'correct'` branch: right after `celebrate(chosen, column);` and **before** `await guard(say(pick('correct_')))`, call `recordRound({ skillId: SKILL_COUNT, outcome: outcomeFromMisses(round.misses) })`. `evaluateCount` returns the round unchanged on `'correct'`, so `round.misses` is the Miss count *before* this choice: 0 → `'f'`, 1 → `'r'`.
    - `'together'` branch (second Miss → Guided Answer): the Star is given inside `countTogether` (`main.js:263`, `celebrate(chosen || cloud, col)`). Right after that line, call `recordRound({ skillId: SKILL_COUNT, outcome: 'g' })` (`countTogether` is only used by Bird Count). Don't record in the `'together'` branch of `runCount` *before* `countTogether`: an abort during the count-along would then record a Round that never finished.
    - `'skipped'` (flew past without choosing) and `'retry'` (first Miss): record nothing. They don't end the Round, and `'skipped'` doesn't add a Miss (`evaluateCount` already guarantees that).
    - Result: exactly 6 Records per completed Bird Count Mission. A Mission aborted with 🏠 keeps the Records for the Rounds already finished (correct; don't roll them back).
  - [x] **Round Things (`runSort` `main.js:278`, `updateSort` `main.js:315`)**:
    - Add `misses: 0` to the `sortActive` object created in `runSort` (`{ state: { caught: 0, wrongStreak: 0 }, recent: [], nextSpawn: 0.2, resolve, id, misses: 0 }`). Do **not** add fields to `sortActive.state`. That object is `evaluateSort`'s state, and `js/missions.js` is frozen.
    - In the touch branch of `updateSort` (where `evaluateSort` is called), add alongside it, not replacing it:
      ```js
      const tally = streamTouch(sortActive.misses, o.round === true);
      sortActive.misses = tally.misses;
      if (tally.outcome) recordRound({ skillId: SKILL_SORT, outcome: tally.outcome });
      ```
      Every catch is recorded, including the last one (`outcome === 'complete'`), so a completed Mission writes 6 Records. The existing `sortActive && !sortActive.finished` guard already stops touches after the last catch. Touch nothing else in `updateSort`: sounds, `sort_catch_` / `sort_remind` lines, Stars, progress dots and fling physics stay byte-for-byte in behaviour.
  - [x] Don't touch `startMission`, `completeMission`, the Sticker flow, keyboard handling or the engine code. `main.js` grows only by the helper, two constants, an import and about six call-site lines. The engine split is Release 4.

- [x] Task 4: Saved-data rules (AC: 1, 2, 3)
  - [x] **No schema change, no `v` bump, no `normalize` change.** `skills` is already in v1 as an array that `normalize` keeps opaque (`clone(src.skills)`). Appending tuples is additive.
  - [x] **Do not add validation/filtering of `skills` entries to `normalize`.** Existing saves may hold entries that aren't D4 tuples: the `test/fixtures/saves/v1-typical.json` fixture has `["count",3,1]`-shaped entries. Filtering them would (a) destroy saved data (FR16 / never-destroy rule) and (b) make `normalizeLosesData` true, which triggers a repair backup on every such save. Readers (Story 5.1) skip malformed entries instead; this story only appends.
  - [x] Leave `v1-typical.json` as is (other tests depend on it). It doubles as the "foreign entries are preserved" case.

- [x] Task 5: Tests `test/round.test.js` (AC: 1, 2, 3, 4)
  - [x] `node:test` + `node:assert/strict`. Helpers: `fakeStorage` from `test/helpers/fake-storage.js`, `seeded` from `test/helpers/seeded.js`, `createStore` from `js/platform/storage.js`, `saveKey` from `js/platform/channel.js`, fixtures read as in `test/stickers.test.js` (`readFileSync(new URL(...))`).
  - [x] `outcomeFromMisses`: 0 → `'f'`, 1 → `'r'`, 2 → `'g'`, 7 → `'g'`; `-1`, `NaN`, `undefined` → `'f'`.
  - [x] `streamTouch` sequences (fold a list of `matched` booleans from `misses: 0`, collect non-null outcomes):
    - `[T]` → `['f']`; `[F, T]` → `['r']`; `[F, F, T]` → `['g']`.
    - **Reminder case:** `[F, F, F, T]` → `['g']` (proves the tally does not reset on the 3rd wrong the way `evaluateSort` does). `[F, F, F, F, T]` → `['g']`.
    - Reset after a catch: `[F, T, T]` → `['r', 'f']`; `[F, F, T, F, T]` → `['g', 'r']`.
    - Cross-check with the frozen reducer: drive `evaluateSort` (import from `js/missions.js`, import only, no edits) and `streamTouch` side by side over many seeded random sequences of `SORT_OBJECTS`. Assert one outcome per `catch`/`complete`, and none for `pass`/`remind`. Assert the outcome is `'f'` exactly when the touch before the catch was also a catch, or there was none.
  - [x] Bird Count simulation through the frozen `evaluateCount` (import only): for seeded sequences of choices (correct / wrong / `null`), replay the `runCount` decision rules (correct → record `outcomeFromMisses(round.misses)`; together → record `'g'`; skipped/retry → nothing). Assert exactly one Record per Round, `null` choices never change the outcome, wrong → correct gives `'r'`, wrong → wrong gives `'g'`, wrong → `null` → correct gives `'r'`.
  - [x] `localDay`: build dates with the **local** constructor so the test is timezone-independent: `new Date(2026, 0, 5, 9, 0)` → `'2026-01-05'`; `new Date(2026, 11, 31, 23, 59, 59)` → `'2026-12-31'` (a UTC-slice bug fails this west of UTC) and `new Date(2027, 0, 1, 0, 0, 1)` → `'2027-01-01'` (fails it east of UTC); zero-padding for month/day < 10. Optionally run the file once locally with `TZ=America/Los_Angeles` and `TZ=Asia/Tokyo` (`TZ=… node --test test/round.test.js`) and note it in Completion Notes.
  - [x] `skillRecord`: returns the exact tuple; `null` for an outcome outside `OUTCOMES` (`'x'`, `'correct'`) or an empty/non-string `skillId`.
  - [x] Content integrity (`js/content/skills.js`): ids unique; each matches `/^(count|sort|sound)\.[a-z0-9]+$/`; `track` ∈ `{counting, sorting, sounds}` and consistent with the id prefix (`count`→`counting`, `sort`→`sorting`, `sound`→`sounds`); every label is a non-empty string; **frozen-ids guard**: `SKILL_IDS` deep-equals the literal 9-id list in Task 1 (renames fail the test).
  - [x] Store integration (fake storage, the `recordRound` body inlined as `store.update((d) => { d.skills.push(skillRecord(date, id, o)); })`):
    - From `v1-empty.json`: two updates → saved JSON `skills` equals the two tuples in order; `stickers` etc. unchanged.
    - From `v1-typical.json`: appending one tuple keeps the existing foreign-shaped entries byte-for-byte in front of it, and keeps `copilotName`, `lock` and `settings`.
    - Read-only (`corrupt.txt`, and `v99-future.json`): the Record appears in `get().skills`, `writes().length === 0`, and the raw key is byte-identical.
  - [x] **Performance guard:** build a save with 365 × 60 = 21,900 D4 tuples (the year of fixture data Story 5.1 also uses), `load()`, then time one `update` that pushes a Record. Assert it is under a generous 150 ms in Node. Each `update` clones and normalizes the whole save and re-serializes the full log, and the Round Things write happens inside the animation frame. The test is an early warning against accidental O(n²) work in `update`/`normalize`, not a tight budget. Report the measured time in Completion Notes.
  - [x] `npm test` green. `test/missions.test.js`, `js/missions.js` and `js/lines.js` untouched (no new voice lines in this story).

- [x] Task 6: Verify and record
  - [x] `grep -rn "localStorage" js/` → only `js/platform/storage.js`. `grep -rn "console.log" js/` → nothing. `grep -rn "Date\|Math.random" js/logic/round.js` → only the `@param`/doc mentions, no calls. `git diff --stat js/missions.js js/lines.js test/missions.test.js` → empty.
  - [x] Manual check (`npm start`, `http://127.0.0.1:4173`, laptop dev tools → Application → Local Storage → `ftl:live:save`):
    - Bird Count: answer right first try (`f`), wrong then right (`r`), wrong twice (count-along → `g`), and fly past a column once without choosing (no extra Record). After the Mission, `skills` has exactly 6 new `count.groups10` tuples with today's **local** date.
    - Round Things: catch one immediately (`f`), touch one square then catch (`r`), touch three squares until the reminder plays, then catch (`g`). 6 new `sort.shape` tuples after the Mission.
    - 🏠 mid-Mission: the finished Rounds' Records remain; nothing is recorded for the unfinished Round.
    - Gameplay feels identical: same lines, sounds, Stars, dots, confetti and Sticker.
    - Tick these only if actually done. If something isn't done, say so in Completion Notes and leave the subtask unticked (1.2's and 1.3's reviews both flagged unverified manual checks).
  - [x] `CHANGELOG.md`: under the in-progress `## r1:` entry (don't change the heading; 1.5's drift test parses it), add a bullet in the **What changed** list: "Skill Records: every Bird Count Round and every Round Things catch is now quietly saved (Skill, day, first try / after a retry / with help) as a baseline for the progress table later. Nothing changes in play." Add to **What to watch for**: "Nothing visible. On the Preview, check in the browser's dev tools that `skills` in the save grows by 6 per Mission with today's date."
  - [x] Note for Story 1.5 (Completion Notes): new shipped files `js/logic/round.js` and `js/content/skills.js` must be in `precache.json`.

### Review Findings

- [x] [Review][Decision] Close the story before the Preview playtest? — Task 6's manual check is unticked (disclosed in Completion Notes). AC 3 ("gameplay exactly as before") and the "6 Records per Mission" and 🏠-abort wiring are verified only by pure-logic simulations. 1.2 and 1.3 reviews flagged the same gap. Options: mark `done` and playtest on the Preview, or hold at `in-progress` until the manual check is ticked. **Resolved:** Matt had already completed the Preview playtest; Task 6 ticked.
- [x] [Review][Patch] The Bird Count seeded simulation asserts `<= 1` Record per Round, not exactly one. Also add the seeded property "removing `null` choices never changes the outcome" (Task 5) [test/round.test.js:116]
- [x] [Review][Patch] The seeded `evaluateSort` cross-check only tests `'f'`, so it can't tell `'r'` from `'g'`. Assert the full outcome from the number of wrong touches since the last catch [test/round.test.js:58]
- [x] [Review][Patch] `skillRecord` accepts an invalid Date and saves `'NaN-NaN-NaN'` permanently. Return null for an invalid Date (Story 4.2 will pass `ctx` dates in) [js/logic/round.js:29]
- [x] [Review][Patch] The `v1-typical` preservation test hard-codes the fixture length (`slice(0, 3)`, `skills[3]`). Use `before.skills.length` [test/round.test.js:156]
- [x] [Review][Patch] The `v1-empty` store test checks only `stickers` among the other fields. Also assert `settings`, `copilotName`, `lock` and `v` are unchanged [test/round.test.js:146]
- [x] [Review][Patch] Unused import `nextSortObject` in the test [test/round.test.js:6]
- [x] [Review][Defer] The save grows with no cap, every write clones and rewrites the whole save (in the animation frame for Round Things), and a full quota then fails every later write silently, Stickers included [js/main.js:36] — deferred: accepted in Dev Notes "Performance"; revisit on a Preview hitch or with the IndexedDB move
- [x] [Review][Defer] Two tabs can still overwrite each other: if the `storage` event arrives late, the second tab writes back its old copy and the first tab's Record is lost. This is the Sticker race from 1.3, now hit about 6× more often [js/platform/storage.js:105] — deferred, pre-existing

## Dev Notes

### Scope and what this story is NOT
- Recording only. No reading or aggregation of Records (that's `logic/progress.js`, Story 5.1). No Grown-up UI (Epic 2/5). No voice lines, art, CSS or HTML changes. No change to how the game plays.
- Don't start the runner/registry refactor (`ctx.recordRound`, `MissionDef.skills`: Story 4.2) or the engine split (4.1). Make the `recordRound({ skillId, outcome })` helper match the future `ctx` contract so 4.2 can just pass it through.
- No schema change, no migration, no new dependency, build step, external URL or network call.

### Current state of the code being modified (verified 2026-12-08, `next` @ `89248ea`)
- **`js/main.js` (1011 lines):**
  - Store created at boot (`:23-29`, `let store`, `null` if `getStore()` threw). Used today only for Stickers (`completeMission` `:369`, one `store.update` per Mission).
  - `runCount` (`:193-233`): per Round, `newCountRound(r)` → loop: `spawnColumn`, `say(count_prompt_N)`, `chosen = await guard(done)`, `evaluateCount(round, chosen ? chosen.count : null)`. `'correct'` → `celebrate` (Star) + praise → break. `'skipped'` → retry options, wait 0.6 s, continue. `'retry'` → whoosh + retry line + new options, continue. `'together'` → whoosh + `countTogether(target)` → break. Then progress dot, optional `free_` line, wait 4 s.
  - `countTogether` (`:235-263`): holds the single cloud, counts out loud, autopilots through it, `celebrate(chosen || cloud, col)` (always a Star), `together_praise`.
  - `celebrate` (`:265`): the Star (`addStar`), pop, sparkle, burst, `+⭐` floater.
  - `runSort` (`:278-293`): sets `sortActive = { state: { caught: 0, wrongStreak: 0 }, recent: [], nextSpawn: 0.2, resolve, id }` and polls until `finished` or abort.
  - `updateSort` (`:315-367`): runs per frame. A live object within `catchR` of the plane is passed to `evaluateSort`. If round: caught, pop, Star, progress, `'complete'` → finished + sparkle, else `sort_catch_` line. If not round: fling, whoosh, `'remind'` → `sort_remind`. **This is inside `requestAnimationFrame`**, so the Record write happens in a frame (see Performance).
  - `startMission` catches errors and ignores `ABORT` (it logs with plain `console.error(e)`; leave it, out of scope).
- **`js/missions.js` (frozen):** `evaluateCount` returns `{ outcome, round }` and increments `misses` only on a wrong choice (`'skipped'` doesn't). `evaluateSort` returns `{ outcome, state: { caught, wrongStreak } }`; `wrongStreak` resets on a catch **and** on the reminder (3rd wrong). That reset is why Task 2's `streamTouch` exists.
- **`js/platform/storage.js`:** `update(fn)` = JSON-clone → `fn(draft)` → `normalize` → (unless read-only) a repair backup if pending → `setItem(JSON.stringify)`. `fn` errors and write errors are caught and logged. Read-only still updates memory. `get()` is deep-frozen; never push into a snapshot.
- **`js/logic/save.js`:** `normalize` keeps `skills` as a cloned opaque array (`[]` if not an array). `SaveData.skills` is typed `Array<unknown>`.

### What must be preserved
- Flight feel, timing, every line and sound, Stars, progress dots, the reminder after 3 non-round touches, confetti, the Sticker reveal and auto-return, 🏠/Esc abort.
- `test/missions.test.js` unchanged and green. `js/missions.js` and `js/lines.js` unchanged.
- Existing saved data, including foreign-shaped `skills` entries and all other fields (never-destroy rule, unknown fields preserved).

### Architecture guardrails
- **D4:** tuple `[day 'YYYY-MM-DD' (local), skillId, 'f'|'r'|'g']`, append-only. Skill ids namespaced by Track. A skipped Round records nothing. Stream Round = one catch, outcome from the wrong-touch streak (I2: the reminder is the stream Guided Answer → `'g'`).
- **D2:** write only via `store.update(fn)`, at the event (Round end), never per frame (one write per catch is "at the event", even though the catch is detected in a frame). No `v` bump for this additive use.
- **Layers:** `logic/round.js` pure (time in as a `Date` param, no `new Date()`/`Date.now()` calls). `content/skills.js` data only. `main.js` is the only wiring point. No event bus.
- **Days:** local calendar day, never UTC. Instants (none here) would be ISO strings. Never epoch numbers in saved data.
- **Nothing throws at the Pilot:** `store` may be `null` → skip. `update` swallows its own failures.
- **Logging:** `console.error('[ftl]', context, …)`; no `console.log`.
- **Naming:** files kebab-case/single word (`round.js`, `skills.js`); constants `UPPER_SNAKE` (`SKILLS`, `SKILL_IDS`, `OUTCOMES`, `SKILL_COUNT`, `SKILL_SORT`); skill ids `track.skill`.
- **Old Safari:** no `Object.hasOwn`, `Array.prototype.at`, `structuredClone` or top-level `await`.

### Edge cases (easy to miss)
- **Reminder then catch** → `'g'`, not `'f'` (the `evaluateSort` reset trap; Task 2/5).
- **Reading `res.state.wrongStreak` after the catch** is always 0. Even without the reminder trap, the streak would have to be read *before* `evaluateSort`. `streamTouch` avoids both.
- **Skipped then correct** in Bird Count → still `'f'` (skips aren't Misses). **Retry → skipped → correct** → `'r'`.
- **Mission aborted** after some Rounds → those Records stay; the unfinished Round records nothing. In the count-along, record only after its Star (inside `countTogether`), so aborting mid-count-along records nothing.
- **Midnight crossing** mid-Session: each Record takes the day at the moment it's written (`new Date()` per Record), which is correct.
- **Read-only store:** Records held in memory for the Session, nothing written (store behaviour, no extra code).
- **`store === null`:** Records silently not kept; gameplay unaffected.
- **Two tabs (laptop Preview):** the 1.3 `storage`-event reload makes the next `update` start from the other tab's data, so Records from both tabs are kept (same mechanism as Stickers).
- **Final sort catch:** recorded (6 per Mission), and touches after `finished` are ignored by the existing guard.
- **Timezone in tests:** never assert a hard-coded day from a UTC timestamp; build dates with the local constructor.

### Performance (older iPad)
- Each `update` JSON-clones the save, `normalize` clones `skills` again, and the write stringifies everything. After a year (~22k Records, ~770 KB) that's several passes over the full log per Round. It's fine for Bird Count (between Rounds), but for Round Things it runs inside the frame that detects the catch and could cause a small hitch late in the year. This story keeps the simple write and adds the Task 5 perf guard. If Matt's Preview playtest ever shows a hitch on catches, the fix is outside this story (e.g. deferring the write with `setTimeout(…, 0)` or the deferred IndexedDB move, architecture "Deferred"). Don't pre-optimize here.
- Quota: ~35 bytes/Record ≈ <1 MB/year, within the D1 estimate.

### Testing standards
- `node --test test/*.test.js`, `node:test` + `node:assert/strict`, no mock libraries; seeded RNG `test/helpers/seeded.js`; fake storage `test/helpers/fake-storage.js` (`writes()`, `failSet`, `failGet`); fixtures `test/fixtures/saves/`. Importing (not editing) `js/missions.js` from a new test is fine.
- DOM/canvas/flight are not unit-tested (no browser automation without asking Matt). Covered by the Task 6 manual check and Matt's Preview playtest (Story 1.6 explicitly checks "Skill Records appear in the saved data").

### Project Structure Notes
- New: `js/logic/round.js`, `js/content/skills.js`, `test/round.test.js`. Edited: `js/main.js`, `js/logic/save.js` (JSDoc comment only), `CHANGELOG.md`, `_bmad-output/implementation-artifacts/sprint-status.yaml`, this story file.
- Paths match the architecture tree (`logic/round.js` "outcome code from miss count ('f'|'r'|'g')", `content/skills.js` "{ id, track, label }"). `streamTouch`, `localDay` and `skillRecord` are small additions to `round.js`'s stated purpose. Story 5.1 can import `localDay`/`OUTCOMES` from it rather than redefining day logic.
- `precache.json` doesn't exist yet (Story 1.5). No CI change needed.

### Previous story intelligence (1.3)
- Pattern to copy: content module with a frozen-ids guard test (`STICKER_IDS` literal list) → do the same for `SKILL_IDS`.
- `store.update` is the one write path; don't add a read-only branch (1.3 relied on the store's in-memory behaviour, and review accepted it).
- Both 1.2 and 1.3 reviews caught manual checks ticked or claimed without being done. Tick only what was actually run, and say what wasn't.
- 1.3 review fixes landed in `main.js` (bubble hide on `stopVoice`, `primeAudio` re-unlock, modifier keys). Don't disturb that code.
- CHANGELOG: add bullets in the right section, heading unchanged.
- Old-Safari constraints confirmed: JSON clone, no `Object.hasOwn`, no `.at()`.

### Git intelligence
- Recent: `65f542c feat: sticker book… (story 1.3)`, `eb6e0c0 fix: sticker book review fixes (story 1.3)`, merges into `next`. Style: lowercase conventional prefix + short summary, e.g. `feat: record every round as a skill record (story 1.4)`. Feature branch → merge to `next` (Preview). `main` gets r1 only in Story 1.6.
- 1.3 touched `main.js` imports (top of file), `completeMission`, start-screen handlers and `storage.js` `getStore`. This story touches `runCount`, `countTogether`, `runSort`, `updateSort` plus imports, so no overlap.

### Latest technical notes
- No libraries involved. `Date` local getters (`getFullYear/getMonth/getDate`) are universally supported. `String.prototype.padStart` is Safari 10+ (fine).
- `performance.now()` works in Node for the perf test (global since Node 16).

### Project Context Reference
All rules in `_bmad-output/project-context.md` apply: zero dependencies; pure logic with injected time/rng; storage only via `platform/storage.js`; never edit `test/missions.test.js` or change `js/missions.js`/`js/lines.js` exports; `[ftl]` logging; Skill Records emitted once per completed Round, skipped passes emit nothing, stream outcome from the wrong streak; commit only when Matt asks.

### References
- [Source: _bmad-output/planning-artifacts/epics.md#Story 1.4: Every Round is recorded] — ACs
- [Source: _bmad-output/planning-artifacts/epics.md#Requirements Inventory] — FR13 (records persist, never change gameplay), FR16; sequencing note moving FR13 into r1
- [Source: _bmad-output/planning-artifacts/architecture.md#D4] — tuple format, skill ids, skipped records nothing
- [Source: _bmad-output/planning-artifacts/architecture.md#Format Patterns] — Round result `{ skillId, outcome }`, `ctx.recordRound`
- [Source: _bmad-output/planning-artifacts/architecture.md#Validation Issues Addressed] — I2 stream outcome from wrongStreak; reminder = Guided Answer
- [Source: _bmad-output/planning-artifacts/architecture.md#Complete Project Directory Structure] — `logic/round.js`, `content/skills.js`
- [Source: _bmad-output/planning-artifacts/epics.md#Story 5.1] — future reader: labels, track grouping, unknown ids shown raw, 365×60 fixture
- [Source: _bmad-output/implementation-artifacts/1-3-a-sticker-book-he-keeps.md] — patterns, review learnings
- [Source: _bmad-output/project-context.md] — project rules

## Dev Agent Record

### Agent Model Used

Claude Sonnet 5.5

### Debug Log References

### Completion Notes List

- Added `js/content/skills.js` (9 pinned Skill ids), `js/logic/round.js` (`outcomeFromMisses`, `streamTouch`, `localDay`, `skillRecord`, `OUTCOMES`), and `recordRound` in `js/main.js`, called at the Star moment in Bird Count (correct and count-along) and on every Round Things catch (tally resets only on a catch, so reminder-then-catch is `'g'`).
- No schema change; `normalize` untouched. `missions.js`, `lines.js`, `missions.test.js` untouched.
- `npm test`: 73 pass, 0 fail (12 in `test/round.test.js`). Also ran `test/round.test.js` under `TZ=America/Los_Angeles` and `TZ=Asia/Tokyo`: all pass.
- Perf guard: one `update` on 21,900 Records measured about 6.5 ms in Node (limit 150 ms).
- Manual check: Matt completed the Preview playtest (confirmed during code review, 2026-12-08). Task 6 ticked.
- Grep checks: `localStorage` only in `platform/storage.js`; no `console.log`; no `Date`/`Math.random` calls in `round.js`.
- For Story 1.5: new shipped files `js/logic/round.js` and `js/content/skills.js` must be in `precache.json`.

### File List

- js/content/skills.js (new)
- js/logic/round.js (new)
- test/round.test.js (new)
- js/main.js
- js/logic/save.js (JSDoc only)
- CHANGELOG.md
- _bmad-output/implementation-artifacts/sprint-status.yaml
- _bmad-output/implementation-artifacts/1-4-every-round-is-recorded.md

### Change Log

- 2026-12-08: Record every Bird Count Round and Round Things catch as a Skill Record (story 1.4).
- 2026-12-08: Code review fixes: `skillRecord` rejects invalid Dates; tests tightened (exactly one Bird Count Record per Round, skip-invariance, full f/r/g cross-check, fixture-length independence, `v1-empty` fields unchanged, unused import removed). Status → done.
