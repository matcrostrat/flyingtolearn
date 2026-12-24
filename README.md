# ✈️ Flying to Learn

A gentle side-scrolling flying game for a 5-year-old. Counting and sorting are woven into the flight. The plane can't crash, there are no "wrong!" buzzers, and every instruction is spoken aloud.

**Play:** https://matcrostrat.github.io/flyingtolearn/

> Mini-prototype. See `prototype-brief.md` for scope and `flyingtolearn.md` for the full vision.

## How to play

| | Keyboard | Mouse / iPad |
|---|---|---|
| Fly up / down | ↑ / ↓ (or W / S) | Point or drag where you want to go |
| Pick a mission | ← / → then Enter (or 1 / 2) | Tap a card |
| Back to missions | Esc | 🏠 button |
| Sticker Book | B (start screen or mission picker) | 📒 button |

**Missions**
- ☁️🐦 **Bird Count:** fly through the cloud with the right number of birds. The first miss gets a gentle retry. On a second miss, the co-pilot counts along with him and then flies him through the right cloud.
- ⚽🍊 **Round Things:** catch only the round things. Anything else tumbles away with no penalty.

Each mission has 6 rounds and ends with a sticker.

## Run locally

```bash
npm start        # serves on http://localhost:4173
npm test         # unit tests (node --test)
npm run precache # regenerate precache.json (see Releasing)
npm run icons    # regenerate img/icons/*.png (placeholder art)
```

No build step and no dependencies. It's plain HTML, CSS and ES modules. The service worker is not registered on `localhost`/`127.0.0.1`, so local play never caches.

## Install on the iPad

Open the game in Safari, tap Share → **Add to Home Screen**, and play from that icon. Do this before playing: the home-screen app and Safari keep separate saves. After one online load it works offline. Updates download quietly and apply the next time the game starts. iOS keeps a home-screen app suspended in memory, so "starting" means fully closing it (swipe it away in the app switcher) and reopening it.

## Releasing

Run `npm run precache` after adding, removing or regenerating any shipped file (`js/ css/ audio/ img/`, `index.html`, `manifest.webmanifest`); `npm test` fails if `precache.json` is out of date. The `RELEASE` in `sw.js` must match the top `CHANGELOG.md` heading. CI stamps `__BUILD__` in `sw.js` with each branch's short sha.

### Service worker kill switch

Never just delete `sw.js`: installed iPads would keep serving their last cached build forever. The deploy fails if a tree has no `sw.js` while its page still registers one, or while a real `sw.js` is being served at that path.

If the deployed service worker is broken or has to go:

1. `cp scripts/sw-kill-switch.js sw.js`, and set its `RELEASE` to the top `CHANGELOG.md` release (`npm test` checks this).
2. Commit and deploy as usual (to `next` first if the Preview is what needs it). Each device that next opens the game installs it; it takes over at once, deletes that channel's `ftl-*` caches and unregisters, so the game loads from the network.
3. To drop the service worker for good, also remove the `registerServiceWorker` call in `js/main.js` (and `js/platform/sw-register.js`). Leave the kill switch deployed for a few weeks so every device picks it up; only then can `sw.js` be deleted.

## Co-pilot voice

The co-pilot's voice is **AI-generated** (OpenAI TTS, voice `shimmer`). Clips are generated ahead of time into `audio/`, so the game never calls an API while he plays. If a clip is missing, the game falls back to the browser's built-in speech.

```bash
# one-time: put your key in .env.local (git-ignored)
#   OPENAI_API_KEY=sk-...
npm run voice              # (re)generate only the lines whose text changed
npm run voice:audition     # sample voices into audition/ (git-ignored)
node scripts/gen-voice.mjs --voice=nova --force   # switch voice, regenerate everything
```

To change what the co-pilot says, edit `js/lines.js` and re-run `npm run voice`.

## Deploying

Pushes to `main` or `next` run `.github/workflows/pages.yml`: it runs `npm test` on **both** branches (just `main` while `next` doesn't exist), and only if both are green does it publish one site, built from exactly the commits that were tested:

- **Live Game** (`main`): https://matcrostrat.github.io/flyingtolearn/
- **Preview** (`next`): https://matcrostrat.github.io/flyingtolearn/next/ (mirrors `main` until `next` exists)

A red test on either branch blocks the deploy, so the Live Game keeps serving the last good version. Tooling and planning files (`scripts/`, `test/`, `_bmad-output/`, `audition/`, `*.md` except `CHANGELOG.md`) are not published.

Branch flow: feature branch → `next` → play it on the Preview → fast-forward `main` → tag `r<N>`.

Because Live and Preview are one site, every run republishes both. Two consequences to keep in mind:

- A push to `next` runs **`next`'s copy** of `pages.yml`, and that run republishes the Live Game too. Review workflow changes on `next` as carefully as on `main`.
- A red test on `next` blocks deploys from `main` as well. To ship an urgent Live fix, fix or revert `next` first.

### One-time setup (do these in order)

1. Merge the workflow to `main` **first**. Until it is on `main`, the old branch deploy keeps serving, so there is no gap.
2. Then Settings → Pages → Source → **GitHub Actions**. Doing this before step 1 takes the Live Game down.
3. Settings → Environments → github-pages → Deployment branches → add `next`. Without this, pushes to `next` are rejected by the environment. The `github-pages` environment only appears after the first Actions deploy, so do this once step 2's first run has finished.

## Grown-up Area

On the start screen, tap the faint ⚙️ in the top-right corner, then tap the numeral for the written number. A wrong tap, ✕ or Esc closes it silently. The footer shows the release id (`dev` locally), channel (`live` / `next`), storage status, install status ("Not installed" warning if not on the Home Screen) and Sticker / Skill Record counts.

The Session Timer (Off, 10, 15, 20 or 30 minutes) is saved and counts only time the game is on screen, starting fresh at each Play; a change applies from the next Session. When it runs out, the current Mission finishes, the jet lands and Play stays locked (it shows the Sticker Book instead, also after closing and reopening) until a Grown-up passes the Gate; the next Play then starts a new Session. If saved data is read-only, the lock lasts only until the game is closed.

## Files

- `js/main.js`: game loop, flight, drawing, mission scripts
- `js/missions.js`: pure mission logic (unit-tested)
- `js/audio.js`: voice clips and speech fallback, plus synthesized sound effects
- `js/input.js`: keyboard and pointer steering
- `js/lines.js`: the co-pilot talk track
- `js/logic/session.js`: Session timer, landing decision and lock helpers (pure, unit-tested)
- `js/logic/gate.js`: pure Grown-up Gate (spelled-out teen number, four numerals; unit-tested)
- `js/platform/diagnostics.js`: release id, install and storage-persistence probes for the Grown-up Area footer
- `js/ui/gate.js`, `js/ui/grownup.js`: Gate and Grown-up Area views
- `js/platform/sw-register.js`: registers the service worker; applies updates only on the start screen
- `sw.js`, `precache.json`, `manifest.webmanifest`: offline cache, its file list, home-screen install
- `scripts/gen-precache.mjs`, `scripts/gen-icons.mjs`: generate `precache.json` and the placeholder icons
- `scripts/gen-voice.mjs`: generates the OpenAI voice clips
- `.github/workflows/pages.yml`: test-gated deploy (Live + Preview)
- `CHANGELOG.md`: release notes, newest first
