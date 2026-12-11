# Story 1.6: Release r1 to the Live Game

Status: done

## Story

As the Pilot,
I want the update with my saved Sticker Book to reach the game I play,
so that from today my Stickers are kept.

## Acceptance Criteria

1. **Preview checked.** Given Stories 1.1–1.5 are on `next` and CI is green, when Matt plays the Preview on his own device, then he confirms: Stickers persist after closing and reopening, Skill Records appear in the saved data (laptop dev tools on the Preview), offline play works, and an update published mid-flight applies only at the next start.
2. **Promotion.** Given the Preview is checked, when Matt promotes it, then `main` is fast-forwarded to `next`, tagged `r1`, and the Live Game serves r1.
3. **iPad.** Given the iPad, when the Grown-up follows the r1 note, then the game is installed to the home screen **before** the first saved Sticker is earned, and the Pilot's first Sticker survives an iPad restart.
4. **Docs.** The `CHANGELOG.md` r1 entry lists what changed and what to watch for, including the install-first instruction and the note that a suspended home-screen app only counts as "starting" once fully closed or reloaded; the README documents the Preview URL, the release flow and the home-screen install.

## Tasks / Subtasks

- [x] **Task 1: Preview checks on the laptop** (AC: 1). Matt, 2026-12-10, as Story 1.5's Task 10: Stickers persist, Skill Records grow, offline play with voice, update applies only at next start. All passed.
- [x] **Task 2: iPad checks** (AC: 1, 3). Run by Matt on the iPad after promotion (2026-12-10), all passing; Matt chose to promote before the iPad playtest. Install the Preview to the home screen, earn a Sticker, close the app and restart the iPad, then airplane mode → still plays with voice.
- [x] **Task 3: Docs** (AC: 4). r1 heading finalized ("in progress" removed), suspended-app note added to CHANGELOG and README, Sticker Book row added to the controls table.
- [x] **Task 4: Promote** (AC: 2). Fast-forward `main` to `next`, tag `r1`, push; deploy green; Live `sw.js` stamped with the r1 sha.
- [x] **Task 5: Live on the iPad** (AC: 3). Done by Matt 2026-12-10: installed before the first Sticker; Sticker survived app close + iPad restart; plays in airplane mode with voice. Install the Live Game (`/flyingtolearn/`) to the home screen **before** he earns a Sticker; confirm his first Sticker survives an iPad restart.

## Dev Agent Record

### Completion Notes List

- Promoted on Matt's instruction before the iPad playtest; the iPad checks (Tasks 2 and 5) then passed. If the iPad shows a problem, the fix ships as a normal update; if the service worker itself is the problem, use the kill switch (README → "Service worker kill switch").
- Extra changes in r1 beyond Stories 1.1–1.5: Sticker Book reachable from the Mission Picker (📒 or B); SW kill switch and deploy guard.
