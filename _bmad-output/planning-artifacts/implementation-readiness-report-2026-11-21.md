---
stepsCompleted: [1, 2, 3, 4, 5, 6]
filesIncluded:
  - prds/prd-flyingtolearn-2026-11-11/prd.md
  - prds/prd-flyingtolearn-2026-11-11/addendum.md
  - prds/prd-flyingtolearn-2026-11-11/.decision-log.md
  - architecture.md
  - epics.md
status: 'complete'
readiness: 'ready-after-fixes'
---

# Implementation Readiness Assessment Report

**Date:** 2026-11-21
**Project:** Flying to Learn

## Document Inventory

| Type | File(s) | Used |
|---|---|---|
| PRD | `prds/prd-flyingtolearn-2026-11-11/prd.md` + `addendum.md` + `.decision-log.md` | ✅ |
| Architecture | `architecture.md` | ✅ |
| Epics & Stories | `epics.md` (5 epics, 29 stories) | ✅ |
| UX Design | none (intentional; PRD §5 guardrails + architecture child-facing UX rules stand in) | ⚠️ |
| Context only | `briefs/brief-flyingtolearn-2026-11-11/*`, `../implementation-artifacts/spec-prototype-flight-missions.md`, `../project-context.md` | — |

No duplicates.

## PRD Analysis

### Functional Requirements

- **FR1 Shared Round flow:** every Mission uses prompt → choice → resolution; first Miss → retry, second Miss → Guided Answer, a Star for every completed Round, no penalty or negative sound. Each new Mission gets the same kind of logic tests as Bird Count / Round Things. No failure state, timer pressure or "wrong" sound.
- **FR2 Mission Picker for six Missions:** choose any of six Missions without reading; each card has a picture and the Co-pilot says its name when focused or tapped. All six reachable by touch and keyboard. Other Regions shown as "coming soon", not selectable; tapping plays a friendly line.
- **FR3 Counting Missions:** Bird Count (exists, N = 1–10). Adding Clouds (new): addition shown with visible birds, within 5; answer clouds show numerals 1–10. Neither gives the answer away by size or position.
- **FR4 Sorting Missions:** Round Things (exists). Color Catch (new): one named target color per Mission. Odd One Out (new): group of 3–4 flies by, fly through the one that doesn't belong; groups cover shape, color and category (farm, ocean, sky, animals that fly). Non-matches drift away, no penalty.
- **FR5 Sound Clouds:** "Which letter makes the *mmm* sound?" Letters m, s, a, ē only. Sounds held with no added "uh"; every clip approved by Matt. Letters printed as in the book (ē with macron). Single editable sound list (no code change to add). Second Miss: Guided Answer repeats the sound slowly and flies him to the letter.
- **FR6 Eagle Co-pilot art:** original, Grown-up-approved art in ≥3 poses (talking, cheering, thinking/counting), shown during prompts and reactions. No emoji eagle remains. All poses from one approved reference. Looks at home next to jet/clouds/emoji.
- **FR7 Co-pilot Name:** spoken in greeting and landing line. Name lines pre-generated; a name change only regenerates those lines.
- **FR8 Saved Sticker Book:** every Sticker kept across Sessions and Releases; closing, iPad restart or a Release never removes Stickers. Openable from the start screen without reading.
- **FR9 Sticker variety:** award an unowned Sticker until all are owned; then duplicates show a count (×2). ~30 Stickers.
- **FR10 Grown-up Gate:** required to open the Grown-up Area and to unlock after landing; a non-reading 5-year-old can't pass ("Tap the number seventeen" + numeral choices). Entry small and out of the way but findable. Failure: no lockout, no sound, just closes.
- **FR11 Session Timer:** Off/10/15/20/30 min, saved. On expiry: current Mission finishes and its Sticker is awarded, landing line, jet lands, Sticker Book shows this Session's Stickers. Play stays locked (even after reopen) until the Gate is passed. No countdown/warning shown to the Pilot.
- **FR12 Progress summary:** per-Skill first-try accuracy over the last 7 days and since starting, plus Rounds played, in the Grown-up Area.
- **FR13 Record every Round:** Skill, date, outcome (first-try / retry / Guided Answer). Persists like the Sticker Book. Never changes gameplay.
- **FR14 Preview before live:** Matt plays each Release in a Preview that doesn't affect the Live Game; it goes live only after his check.
- **FR15 One feature per Release:** each Release has a short note on what changed / what to watch for.
- **FR16 Saved data survives upgrades:** Sticker Book, Skill Records, settings and Co-pilot Name carry over to every Release; unreadable data is kept untouched, never reset.
- **FR17 No mid-Session updates:** a Release applies the next time the game starts.
- **FR18 Regression gate:** no publish unless all automated tests pass, including the unchanged prototype tests.

**Total FRs: 18**

### Non-Functional Requirements

- **NFR1 No reading required:** every instruction, card and reward spoken and pictured; only the Gate needs reading.
- **NFR2 Device/performance:** smooth on a few-years-old iPad in Safari and on a laptop.
- **NFR3 Offline/PWA:** installable to the home screen and playable offline after first load; home-screen install recommended to protect saved data.
- **NFR4 Audio:** starts from the first tap, recovers after sleep, pleasant in a shared room — quiet music, no grating loops.
- **NFR5 Privacy:** only Co-pilot Name, progress and settings kept, on-device; no accounts, no data leaves the device; nothing identifying in the public repo.
- **NFR6 Safety:** no ads, purchases, external links, streaks or dark patterns; no live AI; all voice/art/text generated at authoring time and Grown-up-approved.
- **NFR7 Feel:** forgiving and juicy — generous hit zones with gentle pull, sparkle + sound + praise on every success.
- **NFR8 Voice:** every line in the OpenAI `shimmer` voice, pre-generated; no API calls during play.
- **NFR9 Tone & art:** calm, kind, silly, nothing scary; jet stays navy and gold, no real insignia or lettering; all art and characters original.

**Total NFRs: 9**

### Additional Requirements & Constraints

- **Deadline:** MVP due 2026-11-30.
- **Brownfield:** every requirement extends the working prototype; Flight & Core Loop (§4.1) must be protected unchanged.
- **Release order (§7):** 8 Releases — (1) Sticker Book + safe releases, (2) Gate + Timer, (3) Co-pilot + name, (4) Color Catch, (5) Adding Clouds, (6) Odd One Out, (7) Sound Clouds, (8) Skill Records + progress.
- **Eagle art direction (addendum, P7):** clearly a bald eagle (white head, brown body, yellow beak), young and cute with adult white head, goggles + navy-and-gold scarf, flat bright style; no studio/franchise names in prompts.
- **Open question:** Co-pilot Name and eagle choice — Pilot decides; blocks FR6/FR7 only.
- **Counter-metrics:** don't make content easier to hit 80% (counting stays to 10, adding to 5); don't add Sticker triggers.
- **Non-goals (§6):** no hangar, dashboard, adaptive difficulty, backend, profiles, extra Regions, speech input, letters beyond those learned.

### PRD Completeness Assessment

The PRD is final, clear and well-bounded: 18 numbered FRs with acceptance bullets, glossary terms used consistently, success and counter-metrics tied to FRs, and every open assumption confirmed (P1–P7). Two items to carry into coverage checks:

1. **NFR4 "quiet music"** — the prototype has sfx and voice but no background music; check whether any story delivers it.
2. **PRD addendum vs architecture conflict:** the addendum suggests adding new Mission logic to `js/missions.js` with tests in `test/missions.test.js`; the architecture (and FR18 "unchanged prototype tests") forbids editing that test file and puts new logic in `js/logic/`. The architecture supersedes the addendum's suggestion — stories must follow the architecture.

## Epic Coverage Validation

### Coverage Matrix

| FR | Requirement (short) | Epic / Stories | Status |
|---|---|---|---|
| FR1 | Shared Round flow | E4: 4.1 (enabler), 4.2 runners; each Mission story 4.4–4.8 | ✓ Covered |
| FR2 | Six-card Mission Picker | E4: 4.3 | ✓ Covered |
| FR3 | Bird Count + Adding Clouds | E4: 4.2 (Bird Count as def), 4.5 | ✓ Covered |
| FR4 | Round Things, Color Catch, Odd One Out | E4: 4.2, 4.4, 4.6 | ✓ Covered |
| FR5 | Sound Clouds (m, s, a, ē) | E4: 4.7 clips, 4.8 Mission | ✓ Covered |
| FR6 | Eagle Co-pilot art, ≥3 poses | E3: 3.1, 3.2, 3.3 | ✓ Covered |
| FR7 | Co-pilot Name in greeting + landing | E3: 3.4 | ✓ Covered |
| FR8 | Saved Sticker Book, opens from start | E1: 1.2, 1.3 | ✓ Covered |
| FR9 | ~30 Stickers, unowned first, ×N | E1: 1.3 | ✓ Covered |
| FR10 | Grown-up Gate | E2: 2.1, 2.3 (unlock) | ✓ Covered |
| FR11 | Session Timer, land, lock survives reopen | E2: 2.2, 2.3 | ✓ Covered |
| FR12 | Per-Skill progress table | E5: 5.1 | ✓ Covered |
| FR13 | Skill Record per Round | E1: 1.4 (moved from PRD item 8 to r1, approved 2026-11-19); E4 runners | ✓ Covered |
| FR14 | Preview before live | E1: 1.1, 1.6; release stories 2.4, 3.5, r4–r7 blocks, 5.2 | ✓ Covered |
| FR15 | One feature per Release + note | E1: 1.1 (CHANGELOG), every release story | ✓ Covered |
| FR16 | Saved data survives, never reset | E1: 1.2; 3.4 (copilotName) | ✓ Covered |
| FR17 | No mid-Session updates | E1: 1.5 | ✓ Covered |
| FR18 | Test gate, prototype tests unchanged | E1: 1.1; asserted again in 1.4, 4.1, 4.2 | ✓ Covered |

No FRs appear in the epics that aren't in the PRD. The epics add two derived NFRs (NFR10 reliability from SM-4, NFR11 difficulty/sticker counter-metrics from SM-C2/SM-C3) — consistent with the PRD.

### Missing Requirements

**No FR is missing.** Findings at the NFR level, carried forward:

- **NFR4 "quiet music" — not covered (minor).** No story, architecture decision or brief item adds background music; the prototype has voice + sfx only. Either it's an implicit constraint ("if music is ever added, keep it quiet, no grating loops") or a dropped requirement. **Recommendation:** Matt decides — reword NFR4 as a constraint, or add a small optional story (post-r8 or in Epic 3's art Release).
- **FR13 for stream Missions:** "Guided Answer" outcome `g` for stream Missions is derived from the wrong-touch streak (architecture I2, accepted 2026-11-19). Not a gap, but the PRD's FR1 Guided Answer doesn't literally exist in stream Missions — the existing reminder stands in.

### Coverage Statistics

- Total PRD FRs: 18
- FRs covered in epics: 18
- Coverage: **100%**
- NFRs: 9 in PRD (+2 derived in epics); 8 of 9 PRD NFRs traceable to stories or architecture; NFR4 partially (music element uncovered)

## UX Alignment Assessment

### UX Document Status

**Not found.** This is intentional (`epics.md` overview): PRD §5 guardrails (NFR1, NFR7, NFR9) and the architecture's child-facing UX rules stand in. UX is heavily implied — a touch-first game for a non-reader with ~6 new screens (Sticker Book, Grown-up Gate, Grown-up Area, landing, locked start, six-card picker).

### Alignment Issues

Checked against the current prototype code (`js/main.js` start/picker handlers) as well as the documents:

1. **Start screen "tap anywhere / any key = Play" collides with the new start-screen buttons (Stories 1.3, 2.1, 2.3).** Today `#start` starts the game on a click *anywhere* on the overlay and on *any* key. Story 1.3 adds a Sticker Book button (and "or uses the keyboard") and Story 2.1 a Grown-up entry on the same screen. Without a spec, a tap on either button bubbles to `#start` and starts the game, and no key is free to open the Sticker Book. **Needs a decision:** e.g. Play only via the big button / Enter / Space; Sticker Book via its button or `B`; Grown-up entry via its button only.
2. **Audio isn't unlocked before Play, but the Sticker Book speaks (Story 1.3) and the locked state speaks (Story 2.3).** `unlockAudio()` + `preloadVoice()` run only inside `begin()`. Opening the Sticker Book from the start screen must also unlock audio synchronously in that gesture and cope with clips not preloaded yet (speech fallback). Not stated in any AC.
3. **Picker interaction changes for the Pilot (Story 4.3).** Today one tap starts a Mission; Story 4.3 makes the first tap speak the name and a second tap start. FR2 implies this, but it changes a habit he has from daily play, and `pointerenter` focus doesn't exist on iPad touch. Flag for Matt to confirm (the r4 watch-for already notes it).
4. **Landing animation has no home.** Story 2.3 says "the jet lands"; architecture maps landing to `ui/landing.js` (DOM), but the descent is canvas/engine work (`engine/plane.js` is only created in Story 4.1, after r2). Minor: specify that 2.3 adds the landing motion inside the current `main.js` and 4.1 moves it.
5. **Layout of six cards + four "coming soon" Regions** must fit iPad landscape *and* portrait without scrolling (Story 4.3) — no sizing guidance, and cards must stay "big". Minor; Matt's playtest covers it.

### Warnings

- ⚠️ No UX spec for new screens. Acceptable for this scale *if* items 1–2 are resolved in the story specs before Story 1.3 is implemented; they affect r1.
- Architecture supports the UX needs otherwise: no-reading rules, generous hit zones (`chooseCloud`/magnet), spoken lines for every state, touch + keyboard parity, performance (no framework, canvas).

## Epic Quality Review

### Epic Structure

| Epic | User value | Independence | Verdict |
|---|---|---|---|
| E1 Stickers that are kept forever | ✓ Pilot keeps Stickers; Builder's safe releases are PRD FRs (FR14–18) | Stands alone | ✓ (infra-heavy but legitimately required in r1) |
| E2 Time to land | ✓ Grown-up's stated need | Uses E1 store + Sticker Book only | ✓ |
| E3 Meet the Co-pilot | ✓ | Uses E1/E2 (landing line); nothing depends on it | ✓ — external dependency on the Pilot's choice |
| E4 Six Missions in Eagle Peaks | ✓ | Uses E1 (store, Skill Records); 4.1 is a technical enabler | ✓ with note |
| E5 Is it working? | ✓ | Reads records written since r1 | ✓ |

No technical-milestone epics. No circular or forward epic dependencies. Brownfield handled well: no init story, integration with the prototype is explicit, `test/missions.test.js` frozen throughout. The upfront v1 schema in 1.2 includes fields used later (settings, lock, copilotName) — harmless with localStorage and additive normalize; not a violation.

### 🔴 Critical Violations

None.

### 🟠 Major Issues

1. **Story 1.1 can't "land on `next`" as the Epic 1 intro says.** The Pages workflow only deploys Live if it is on `main`, and the moment Matt switches the Pages source to "GitHub Actions", `main` stops deploying unless `pages.yml` is already there. So 1.1 must be merged to `main` directly (behaviour-preserving: same prototype at the root) *before or together with* the settings switch, and only then does `next` exist.
   **Fix:** state in 1.1 that it ships straight to `main` as a no-visible-change deploy, with the settings switch done right after merge; the "all stories land on `next`" rule starts at 1.2.
2. **GitHub Pages environment protection will block deploys from `next`.** By default the `github-pages` environment only allows deployments from the default branch, so a push to `next` fails at the deploy job ("Branch next is not allowed to deploy to github-pages due to environment protection rules"). No AC covers this.
   **Fix:** add to 1.1 the manual step "Settings → Environments → github-pages → Deployment branches: add `next`" and an AC that a push to `next` deploys the Preview.
3. **r4 bundles four stories, including the riskiest change in the MVP** (4.1 split of the 934-line `main.js`, 4.2 runners re-hosting the two existing Missions, 4.3 a new picker interaction, 4.4 Color Catch). This strains FR15 (one feature per Release) and SM-4 (never break the Live Game): if r4 regresses flight feel, it's hard to tell which change did it.
   **Fix:** ship 4.1 + 4.2 as their own behaviour-preserving Release (no visible change; the Pilot's play confirms nothing broke), then 4.3 + 4.4 as r4/r5. Release numbers shift by one; or keep numbering and call it `r3.5`.
4. **Start-screen interaction is unspecified for the new buttons** (UX items 1–2): Stories 1.3, 2.1 and 2.3 add controls to a screen where any tap or key starts the game, and the Sticker Book speaks before audio is unlocked.
   **Fix:** add ACs to 1.3: Play starts only via the Play button / Enter / Space (or "tap empty space"), button taps don't bubble to Play, the Sticker Book button calls `unlockAudio()` synchronously, and a defined key (e.g. `B`) opens the Sticker Book.

### 🟡 Minor Concerns

- **Story 2.3 creates a new landing line** with the same text as the existing `refuel` line. Reuse `refuel` (frozen id, clip already approved) until 3.4 replaces it with `name_landing`.
- **Story 2.3 "the jet lands"** has no engine home before 4.1 — say the descent is added in `main.js` and moved to `engine/plane.js` in 4.1 (4.1's AC should then list landing among the moved behaviours).
- **Story 4.1 is a technical story** ("As Matt…"). Acceptable as a brownfield enabler and it's behaviour-preserving, but its AC "identical to the current Live release" is verified only by playtest — add a short manual checklist (auto-level, soft-bounce boing, magnet, together sequence, sort reminder) so "identical" is concrete.
- **Story 4.3 changes the tap-to-start habit** (first tap speaks, second starts) and relies on `pointerenter` focus, which doesn't exist on iPad touch. Confirm with Matt; consider first-tap-speaks-and-starts-after-the-name as a gentler alternative.
- **Release steps are inline paragraphs in 4.4–4.8** but separate stories in Epics 1–3 and 5 (1.6, 2.4, 3.5, 5.2). Sprint planning will miss them as trackable items; make them consistent.
- **Story 1.6 checks Skill Records "in dev tools"** — not practical on the iPad; specify the laptop Preview, or defer the check to the 2.1 footer counts.
- **Story 5.1 "without noticeable delay"** isn't measurable; say e.g. "aggregates 365 days × 60 Records in < 50 ms in Node".
- **Story 4.4 color targets via emoji:** emoji colors vary by platform (Apple vs others); the "no ambiguous items" test can't check rendering. Note that items are checked by eye on the iPad during the Preview playtest.
- **Mid-flight update check (1.6, FR17)** on a suspended home-screen PWA: "next start" may be much later if iOS keeps it in memory. Already accepted in the architecture; mention it in the r1 CHANGELOG so the test isn't misread.

### Best Practices Checklist

| | E1 | E2 | E3 | E4 | E5 |
|---|---|---|---|---|---|
| Delivers user value | ✓ | ✓ | ✓ | ✓ | ✓ |
| Functions independently | ✓ | ✓ | ✓ | ✓ | ✓ |
| Stories sized appropriately | ✓ | ✓ | ✓ | ⚠ r4 bundle | ✓ |
| No forward dependencies | ⚠ 1.1 vs `next` | ✓ | ✓ | ✓ | ✓ |
| Data created when needed | ✓ | ✓ | ✓ | ✓ | ✓ |
| Clear acceptance criteria | ⚠ start screen | ⚠ landing | ✓ | ⚠ 4.1 "identical" | ⚠ perf wording |
| FR traceability | ✓ | ✓ | ✓ | ✓ | ✓ |

## Summary and Recommendations

### Overall Readiness Status

**NEEDS WORK — small, targeted edits; no re-planning.** Requirements coverage is complete (18/18 FRs), the architecture is consistent with the PRD, and the epics are user-value-shaped with no forward dependencies. The issues are concentrated in the first and riskiest stories (deploy setup, start screen, the r4 refactor) and can be fixed in `epics.md` in one pass. Story 1.1 can start as soon as major issues 1–2 are written into it.

### Critical Issues Requiring Immediate Action

Before Story 1.1:
1. **1.1 ships to `main`, not `next`** — the workflow must be on `main` before the Pages source switch, or Live stops deploying.
2. **Allow `next` in the `github-pages` environment's deployment branches** — otherwise every Preview deploy is rejected.

Before Story 1.3:
3. **Specify start-screen input** — Play only from its button/Enter/Space, other buttons don't bubble to Play, Sticker Book unlocks audio in its own gesture, and has a key.

Before Epic 4:
4. **Split r4** — ship the 4.1 + 4.2 refactor as a behaviour-preserving Release of its own before the new picker and Color Catch.

### Recommended Next Steps

1. Update `epics.md`: majors 1–4 into Stories 1.1, 1.3 and the Epic 4 release plan; minors as one-line AC tweaks (reuse `refuel`, landing motion home, 4.1 feel checklist, release steps as separate stories in Epic 4, 1.6 check on laptop, 5.1 measurable perf).
2. Decide two product questions: **NFR4 music** (constraint only, or a story?) and **the picker's two-tap interaction** (keep, or speak-then-start on one tap?).
3. Note in `architecture.md` that the PRD addendum's "add logic to `js/missions.js` / tests to `test/missions.test.js`" is superseded (already implied, make it explicit to stop agents following the addendum).
4. Run `/bmad-sprint-planning`, then `/bmad-create-story 1.1`.
5. Schedule risk: 29 stories and 8 Live Releases (9 with the r4 split) by 2026-11-30, with Epic 3 waiting on the Pilot's choices. Protect Epic 1 and 2; trim Epic 4 Missions first if time runs short.

### Final Note

This assessment identified **15 issues** across **4 categories**: 4 major (deploy setup ×2, start-screen input, r4 bundling), 9 minor story/AC concerns, and 2 PRD-level items (NFR4 music, addendum vs architecture). No critical violations. Address the four majors before the stories they touch; the rest can be fixed as each story is created, or accepted as-is.

**Assessed:** 2026-11-21 · PM readiness review (BMad `bmad-check-implementation-readiness`)

## Resolution (2026-11-25)

Matt's decisions: **no background music** in the MVP (NFR4 reworded); **keep single-tap** picker (Story 4.4: one tap speaks the name and starts).

Applied to `epics.md`:
- Major 1–2 → Story 1.1 merges to `main` before the Pages switch; `next` added to the `github-pages` environment's deployment branches (manual step + AC).
- Major 3 → Epic 4 now ships as r4 (refactor alone, Story 4.3) → r5 picker + Color Catch → r6–r8 Missions; Epic 5 → r9. Release steps are separate stories (4.3, 4.6, 4.8, 4.10, 4.13). Stories renumbered 4.1–4.13.
- Major 4 → Story 1.3 start-screen input AC (Play via button/empty space/Enter/Space; no bubbling; `B` opens the Sticker Book; Sticker Book unlocks audio).
- Minors → 2.3 reuses `refuel` and puts the landing descent in `main.js`; 4.1 side-by-side feel checklist (incl. landing); 1.6 dev-tools check on laptop + suspended-PWA note; 4.5 emoji colors checked by eye; 5.1 perf < 50 ms; 3.4 `name_landing` replaces `refuel`.

Applied to `architecture.md`: implementation sequence updated to 9 Releases; PRD addendum's `js/missions.js` / `test/missions.test.js` suggestion marked superseded.

**Status after fixes: READY** for sprint planning.
