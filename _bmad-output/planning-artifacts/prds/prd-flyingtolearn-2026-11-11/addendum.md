---
title: "Addendum: Flying to Learn PRD"
created: 2026-11-12
updated: 2026-11-12
---

# Addendum: Flying to Learn PRD

Technical approaches for Winston and Amelia. These are suggestions, not requirements. For the art and letter-sound pipelines, see the brief addendum (`../../briefs/brief-flyingtolearn-2026-11-11/addendum.md`).

## Saved data (FR-8, FR-13, FR-16)
- Use `localStorage` (or IndexedDB) with a single versioned record, e.g. `{ version: 1, stickers: [...], skillRecords: [...], settings: {...}, copilotName }`.
- Migrations run forward only. Unknown or newer versions are **left untouched**, and the game runs without saving rather than overwriting anything.
- Keep a backup copy of the last good record under a second key before each migration.
- Recommend installing to the home screen: Safari may clear storage for sites that aren't installed.

## Releases (FR-14 to FR-18)
- **Preview options:** a `/next/` folder on GitHub Pages built from a `next` branch, or a preview flag such as `?preview=1`. The folder is simpler to reason about and keeps the Live Game fully separate.
- **Update timing:** a service worker that installs the new version but doesn't take over until the next start (no `skipWaiting` mid-session).
- **Gate:** `npm test` must pass before a push to `main`, using a pre-push hook or a GitHub Action that blocks the Pages deploy.
- **Release note:** a short `CHANGELOG.md` entry per Release.

## Existing code to reuse
- `js/missions.js` holds the pure, tested logic for the Round flow (`evaluateCount`, `retryCountRound`, `evaluateSort`). New Missions should add pure functions here, with tests in `test/missions.test.js`.
- `js/audio.js` prefers `audio/<id>.mp3` and falls back to browser speech. New voice lines go in `js/lines.js`, and `npm run voice` generates them.
- `js/main.js` (about 930 lines) holds the game loop and Mission scripts. With six Missions it will probably need splitting into one script module per Mission. Winston should check this before Mission 4.

## Eagle art direction (FR-6, P7)
- The prompt should describe an original cartoon **bald eagle**: white head, brown body, yellow hooked beak and feet. Drawn young and cute (big head, big kind eyes, rounded shapes) but with the adult white head. Small aviator goggles and a navy-and-gold scarf to match the jet.
- To match the rest of the game: flat, bright, simple shapes with thick soft outlines, so it sits comfortably next to emoji. No painterly or 3D-rendered style.
- Never mention studios, franchises, artists or existing characters in prompts.
- This replaces the brief addendum's "fluffy baby eagle" wording.
