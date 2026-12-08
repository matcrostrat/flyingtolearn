---
baseline_commit: 75581e99dfbec5ce997af9ffece4cde4e09f3b1d
---

# Story 1.1: Test-gated deploy with a Preview channel

Status: done

## Story

As Matt (the Builder),
I want every push to be tested and deployed to a separate Preview before it can reach the Live Game,
so that nothing I build can break the game the Pilot plays every day.

## Acceptance Criteria

1. **Pipeline lands before the Pages switch (no deploy gap).** Given the repo currently deploys Pages straight from `main`, when `.github/workflows/pages.yml` is merged to `main` first, and only then Matt switches the Pages source to "GitHub Actions" (manual repo-settings step, documented in the README), then the Live Game never has a gap in deploys: the old branch deploy keeps serving until the workflow is present, and the first Actions run serves the same prototype.
2. **Test job + deploy job.** A push to `main` or `next` runs a `test` job that checks out both branches and runs `npm test` on each, and a `deploy` job (`needs: test`) assembles `site/` from `main` and `site/next/` from `next`.
3. **`next` fallback.** When `origin/next` doesn't exist, `site/next/` is built from `main`.
4. **Exclusions.** `scripts/`, `test/`, `_bmad-output/`, `audition/` and `*.md` (except `CHANGELOG.md`) are excluded from `site/`.
5. **Action pins and concurrency.** Deploy uses `actions/checkout@v6`, `actions/upload-pages-artifact@v5`, `actions/deploy-pages@v5`, with `concurrency: pages` and no cancel-in-progress.
6. **Environment branch rule.** Given the `github-pages` environment only allows deploys from the default branch by default, when Matt adds `next` under Settings → Environments → github-pages → Deployment branches (manual step, documented in the README next to the Pages-source switch), then a push to `next` deploys instead of being rejected.
7. **Red test blocks deploy.** Given a failing test on either branch, when the workflow runs, the `deploy` job does not run and the Live Game keeps serving the last good version.
8. **First successful run.** The Pilot opening `https://matcrostrat.github.io/flyingtolearn/` sees the prototype playing exactly as before, and `https://matcrostrat.github.io/flyingtolearn/next/` serves the `next` branch.
9. **Release notes / hygiene (FR15).** `CHANGELOG.md` exists with an `## r1: …` entry "in progress"; `.github/dependabot.yml` covers the `github-actions` ecosystem; the `next` branch exists on origin; `test/missions.test.js` is unchanged and passing.

## Tasks / Subtasks

- [x] Task 1: Create `.github/workflows/pages.yml` (AC: 2, 3, 4, 5, 7)
  - [x] Triggers: `push` on `main` and `next` (add `workflow_dispatch` for manual re-runs). Top-level `permissions: contents: read`; deploy job gets `pages: write` + `id-token: write` and `environment: { name: github-pages, url: ${{ steps.deployment.outputs.page_url }} }`.
  - [x] `concurrency: { group: pages, cancel-in-progress: false }`.
  - [x] **test job**: `actions/checkout@v6` with `ref: main` into `main/`; if `git ls-remote --exit-code --heads origin next` succeeds, second checkout `ref: next` into `next/` (use a `fetch-depth: 1` shell `git fetch`/`git worktree`, or a conditional second `actions/checkout@v6` step gated on an earlier step's output). `actions/setup-node` (current major, `node-version: lts/*`). Run `npm test` in each present checkout; failure of either fails the job.
  - [x] **deploy job** (`needs: test`): re-checkout both branches, assemble `site/` = `main` tree at root + `next` tree at `site/next/` (fallback: copy `main` into `site/next/` when no `origin/next`). Use `rsync -a --exclude` (or `tar --exclude`) with the exclusion list: `.git/ .github/ scripts/ test/ _bmad-output/ audition/ node_modules/ .env* *.md` **but keep `CHANGELOG.md`** (`--include=CHANGELOG.md` before the `*.md` exclude). Also exclude `package.json`/`package-lock.json` only if desired; they are harmless, keep them out of the site for tidiness (the app never fetches them).
  - [x] **`__BUILD__` stamping (architecture D8/C1):** for each assembled tree, if `sw.js` exists, `sed -i "s/__BUILD__/$(git -C <tree> rev-parse --short HEAD)/g" sw.js` using that branch's own short sha. **`sw.js` does not exist yet in this story (it arrives in Story 1.5)** — the step MUST be a harmless no-op when the file is absent (`[ -f sw.js ] && …`). This is the only file transformation CI performs.
  - [x] `actions/upload-pages-artifact@v5` (`path: site`) then `actions/deploy-pages@v5` (`id: deployment`).
  - [x] Keep `.nojekyll` out of the way: it is a root dotfile and must be copied into `site/` (Pages artifact is served as-is; `.nojekyll` is harmless but keep it so `_`-prefixed paths never matter). Make sure the rsync does not drop it.
- [x] Task 2: Dependabot + changelog (AC: 9)
  - [x] `.github/dependabot.yml`: `version: 2`, one `updates` entry `package-ecosystem: "github-actions"`, `directory: "/"`, weekly schedule. No `npm` ecosystem (zero dependencies).
  - [x] `CHANGELOG.md` at repo root (newest first). Top entry: `## r1: Stickers that are kept forever (in progress)` with a short "what changed / what to watch for" stub (deploy pipeline + Preview channel are internal; the Pilot sees no change). Leave the stub easy for later stories to extend. NOTE: the Story-1.5 drift test requires `RELEASE` == top changelog entry, so keep the heading format exactly `## r<N>: <title>`.
- [x] Task 3: README documentation (AC: 1, 6, 8)
  - [x] Add a "Deploying" section: the workflow, the Live URL (`/flyingtolearn/`) and Preview URL (`/flyingtolearn/next/`), the branch flow (feature branch → `next` → Matt plays → fast-forward `main` → tag `r<N>`), and that a red test on either branch blocks deploy.
  - [x] Add the **two manual one-time steps in order**: (1) merge this story's workflow to `main` FIRST; (2) then Settings → Pages → Source → "GitHub Actions"; (3) Settings → Environments → github-pages → Deployment branches → add `next`. State clearly that switching Pages before the workflow is on `main` takes the Live Game down.
  - [x] Update the "Files" list sparingly; don't rewrite unrelated README parts. README stays excluded from `site/` (all `*.md` except CHANGELOG).
- [x] Task 4: Create the `next` branch on origin (AC: 9)
  - [x] `git branch next main && git push -u origin next` (only after Matt approves pushing; project rule: commit/push only when Matt asks). Per the epic, Story 1.1 itself is merged straight to `main`; everything after lands on `next`.
- [x] Task 5: Verify (AC: 1, 4, 7, 8)
  - [x] Run `npm test` locally: `test/missions.test.js` must pass and be byte-for-byte unchanged (`git diff --stat test/` empty).
  - [x] Dry-run the assembly script locally (a shell snippet in the workflow, or extracted to a small `scripts/` helper — but see note below) into a temp dir; confirm `site/` has `index.html`, `js/`, `css/`, `audio/`, `CHANGELOG.md`, `.nojekyll` and does NOT contain `scripts/ test/ _bmad-output/ audition/ README.md` etc., and `site/next/` mirrors it.
  - [x] Lint the YAML (e.g. `python3 -c "import yaml,sys;yaml.safe_load(open(...))"` if PyYAML present, or careful visual review; `actionlint` only if already installed — don't add tooling).
  - [x] After merge + manual Pages switch: confirm the first Actions run is green, Live URL plays as before, `/next/` serves. A deliberately failing test pushed to a throwaway branch is not possible (workflow only runs on `main`/`next`); instead confirm `needs: test` in YAML review. Matt performs the live checks (AC 1, 6, 8) — record results in Completion Notes.

### Review Findings

- [x] [Review][Decision] `next` can deploy the Live root, and a red `next` blocks Live hotfixes — resolved: accept as designed; document the risk in the README (patch below).
- [x] [Review][Decision] Dependabot policy vs the AC5 `checkout@v6` pin — resolved: keep the pins, close the Dependabot `checkout-7` PR (Matt), add `target-branch: "next"` (patch below).
- [x] [Review][Decision] CHANGELOG "(in progress)" suffix inside the title — resolved: keep it; strip the suffix when r1 releases (Story 1.6). No change now.
- [x] [Review][Patch] Document the combined-site risk: a push to `next` republishes the Live root using `next`'s workflow, and a red `next` blocks `main` deploys [README.md:48]
- [x] [Review][Patch] Dependabot PRs should target `next` — add `target-branch: "next"` [.github/dependabot.yml:3]
- [x] [Review][Patch] Deploy can publish untested commits — test and deploy jobs both check out branch names; pass tested SHAs (and the `next` exists flag) as `test` job outputs and check out those SHAs in `deploy` [.github/workflows/pages.yml:76]
- [x] [Review][Patch] `git ls-remote` failure silently treated as "no next" — fall back only on exit code 2; fail the run on any other error [.github/workflows/pages.yml:46]
- [x] [Review][Patch] `stamp()` masks errors with `|| true` — use `if [ -f ]; then …; fi`, and fail if the short sha is empty [.github/workflows/pages.yml:109]
- [x] [Review][Patch] Unanchored rsync excludes drop nested `scripts/`/`test/` dirs; `.gitignore` published — anchor tooling dirs to root (`/scripts/`, `/test/`, …) and exclude `/.gitignore` [.github/workflows/pages.yml:95]
- [x] [Review][Patch] `workflow_dispatch` from a non-`main`/`next` ref runs that ref's workflow logic — guard jobs with `if: github.ref == 'refs/heads/main' || github.ref == 'refs/heads/next'` [.github/workflows/pages.yml:26]
- [x] [Review][Patch] README overstates "tests both branches" and setup step 3 assumes the `github-pages` environment already exists — say "both branches (when `next` exists)" and note the environment appears after the first Actions deploy [README.md:48]
- [x] [Review][Patch] Dev Agent Record bookkeeping — File List omits this story file; Dev Notes call `sprint-status.yaml` untracked but it is committed [_bmad-output/implementation-artifacts/1-1-test-gated-deploy-with-a-preview-channel.md:153]
- [x] [Review][Defer] No `pull_request` trigger — PRs (incl. Dependabot) are first tested after merge [.github/workflows/pages.yml:23] — deferred, out of story scope
- [x] [Review][Defer] No `npm ci` before `npm test` [.github/workflows/pages.yml:57] — deferred, zero-dependency project rule; revisit if a dependency is ever added
- [x] [Review][Defer] Service workers at `/` and `/next/` share one origin and CacheStorage [.github/workflows/pages.yml:103] — deferred to Story 1.5 (sw.js scope + cache naming)
- [x] [Review][Defer] Publish list is a denylist, not an allowlist [.github/workflows/pages.yml:95] — deferred, spec chose a denylist; new root dirs must be added to the exclude list
- [x] [Review][Defer] Actions pinned by major tag, not commit SHA, in a job holding `pages: write` / `id-token: write` [.github/workflows/pages.yml:39] — deferred, spec pins majors

## Dev Notes

### Scope and what this story is NOT
- **Infrastructure only. The Pilot sees no change.** No game code, no `sw.js`, no `precache.json`, no manifest, no store, no CSP in this story (those are Stories 1.2–1.5). Do not touch `js/`, `css/`, `index.html`, `audio/`.
- Merge directly to `main` (the only story that does). Project rule "Never commit straight to `main`" is overridden for 1.1 by the epic: the pipeline must exist on `main` before Pages switches to it. Do commit/push only when Matt asks.
- No starter template; no dependency may be added (zero-dependency project; asking Matt first is required for any). The workflow uses only the pinned official actions listed in the ACs plus `actions/setup-node`.

### Current state of the repo (verified)
- Branch `main` only; `origin` = `https://github.com/matcrostrat/flyingtolearn.git`. No `next` branch, no `.github/`, no `CHANGELOG.md`, no `sw.js`.
- Pages currently serves `main` root directly (branch deploy). Root contains: `index.html`, `css/`, `js/` (`audio.js input.js lines.js main.js missions.js`), `audio/` (~55 mp3 + `manifest.json`), `scripts/gen-voice.mjs`, `test/missions.test.js`, `README.md`, `flyingtolearn.md`, `planning-notes.md`, `prototype-brief.md`, `package.json`, `.nojekyll`, `.gitignore`, `_bmad-output/`, `audition/` (git-ignored, local only).
- `package.json`: `"type": "module"`, scripts `test` = `node --test test/*.test.js` (**the glob is required on Node 25; keep it**), `start`, `voice`, `voice:audition`. Zero dependencies → no `npm ci`/`npm install` needed in CI (no lockfile; do not add one). Just run `npm test`.
- Local Node is 25.5.0; CI uses Node LTS (`lts/*`). The test uses only `node:test`/`node:assert/strict`, fine on both.
- `_bmad-output/implementation-artifacts/sprint-status.yaml` was untracked when this story was written; it is committed with this story (status tracking only, not part of the deliverable).

### Key design points the workflow must get right
1. **Both branches are tested on every push to either branch** (architecture D8): a red `next` blocks a `main` deploy too, by design — a single deploy publishes both trees, so a broken branch must not publish.
2. **`next` may not exist yet** (right after this story merges and before the branch is pushed, or in a fresh fork). Detect with `git ls-remote --exit-code --heads origin next`; when missing, `site/next/` = copy of `main` and the test job runs `npm test` once. Never fail because `next` is absent.
3. **Checkout depth/ref care:** `actions/checkout@v6` checks out the triggering ref by default; for a deterministic two-branch assembly always check out by explicit `ref: main` / `ref: next` into separate `path:`s (not by reusing the triggering checkout), so a push to `next` still deploys `main` at the root.
4. **Order of files in the artifact:** `site/` root must be the `main` tree; `site/next/` is the `next` tree. Do not let `main`'s copy of a hypothetical `next/` folder collide (none exists).
5. **Exclusion rule precision:** exclude `*.md` at all depths except the top-level `CHANGELOG.md`. Don't accidentally strip `audio/manifest.json` (it is `.json`, keep it — it is cheap and harmless, and `audio.js` does not fetch it, but do not make the exclusions dependent on that).
6. **`__BUILD__` stamping** is specified now (so the workflow needn't change again) but is a no-op until `sw.js` exists in Story 1.5. Each tree gets **its own** branch's short sha so a deploy that only changes `next` leaves the live `sw.js` byte-identical (D9).
7. **Environment protection:** the `github-pages` environment initially restricts deploys to the default branch. Pushes to `next` will be *rejected* until Matt adds `next` to the allowed deployment branches (AC 6) — this is expected behaviour to document, not a bug to code around.
8. **No secrets:** the workflow needs none. `.env.local` is git-ignored and must never be copied into `site/` (exclude `.env*` defensively). Nothing identifying the child may appear in the public repo or site (NFR5).

### Suggested workflow skeleton (adapt, don't paste blindly)
```yaml
name: pages
on:
  push:
    branches: [main, next]
  workflow_dispatch:
permissions:
  contents: read
concurrency:
  group: pages
  cancel-in-progress: false
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
        with: { ref: main, path: main }
      - id: next
        run: |
          if git ls-remote --exit-code --heads "https://github.com/${{ github.repository }}.git" next >/dev/null 2>&1; then echo "exists=true" >> "$GITHUB_OUTPUT"; fi
      - if: steps.next.outputs.exists == 'true'
        uses: actions/checkout@v6
        with: { ref: next, path: next }
      - uses: actions/setup-node@v6   # use the current major; Dependabot keeps it fresh
        with: { node-version: lts/* }
      - run: npm test
        working-directory: main
      - if: steps.next.outputs.exists == 'true'
        run: npm test
        working-directory: next
  deploy:
    needs: test
    runs-on: ubuntu-latest
    permissions: { pages: write, id-token: write, contents: read }
    environment: { name: github-pages, url: "${{ steps.deployment.outputs.page_url }}" }
    steps:
      # checkout main + next(if exists) again, assemble site/, stamp sw.js, then:
      - uses: actions/upload-pages-artifact@v5
        with: { path: site }
      - id: deployment
        uses: actions/deploy-pages@v5
```
Verify the current `actions/setup-node` major before pinning (the architecture says "current major"; it was verified Nov 2026 for checkout v6 / upload-pages-artifact v5 / deploy-pages v5 only). The private-vs-public `git ls-remote` on a public repo needs no token.

### Testing standards
- This story adds **no JS and no unit tests**; the gate is the existing suite. `test/missions.test.js` must never be edited (FR18, project rule). `release.test.js` (drift/CHANGELOG/CSP) is introduced in Story 1.5 — do not create it here, but keep `CHANGELOG.md` heading format compatible with it.
- Validation of the pipeline is by YAML review, a local dry-run of the assembly logic, and Matt's live observation after the manual Pages switch. No browser automation.

### Project Structure Notes
- New files exactly per architecture tree: `.github/workflows/pages.yml`, `.github/dependabot.yml`, `CHANGELOG.md`; edit `README.md`. Matches the documented structure; no conflicts.
- If the assembly logic grows beyond a few lines, keep it **inline in the workflow** (preferred) rather than a new `scripts/` file; anything under `scripts/` is excluded from the site and is authoring/tooling only (Node, never imported by game code).
- Naming: kebab-case files; commits use lowercase conventional prefixes (`ci: …` or `feat: …` consistent with existing `feat:`/`docs:` history).

### References
- [Source: _bmad-output/planning-artifacts/epics.md#Story 1.1: Test-gated deploy with a Preview channel] — ACs verbatim source
- [Source: _bmad-output/planning-artifacts/architecture.md#D8] — pipeline definition; [#D9] — `__BUILD__`/SW (later story); [#D10] — release flow, rollback; validation C1/I3 notes (stamping, `next` fallback)
- [Source: _bmad-output/planning-artifacts/architecture.md#Complete Project Directory Structure] — `.github/`, `CHANGELOG.md` placement
- [Source: _bmad-output/project-context.md#Development Workflow Rules] — branch flow, CI exclusions, release checklist; [#Technology Stack] — action versions, Node, no-dependency rule
- [Source: _bmad-output/planning-artifacts/implementation-readiness-report-2026-11-21.md] — why 1.1 merges to `main` first (no deploy gap)

## Dev Agent Record

### Agent Model Used

claude-sonnet-5-5

### Debug Log References

### Completion Notes List

- Workflow, dependabot, CHANGELOG, README done. `actions/setup-node@v7` pinned (latest release v7.2.0 at time of work).
- Local dry-run of the assembly step: site/ has index.html, js/, css/, audio/, CHANGELOG.md, .nojekyll; no scripts/test/_bmad-output/audition/README.md/package.json; site/next mirrors it; falls back to main when next dir is absent. `sed -i` stamping is GNU syntax (CI is Linux); BSD sed locally can't run it.
- YAML parses (ruby). actionlint not installed. `needs: test` confirmed by review. `npm test` 12/12 pass; `test/` unchanged.
- DONE (Matt, 2026-12-05): workflow merged to main (c241a35), `next` pushed, Pages source switched to GitHub Actions, `next` allowed in github-pages environment; Live and /next/ load and play as before (AC 1, 6, 8 confirmed).
- (resolved) previously pending: Task 4 (create/push `next` on origin; push only when asked), commit/merge to main, the two manual repo-settings steps, and live checks (AC 1, 6, 8).

### File List

- .github/workflows/pages.yml (new)
- .github/dependabot.yml (new)
- CHANGELOG.md (new)
- README.md (modified)
- _bmad-output/implementation-artifacts/sprint-status.yaml (new; status)
- _bmad-output/implementation-artifacts/1-1-test-gated-deploy-with-a-preview-channel.md (this story)
- _bmad-output/implementation-artifacts/deferred-work.md (new; code review deferrals)

### Change Log

- 2026-12-05: Added Pages pipeline, dependabot, CHANGELOG, README deploy docs; created `next` branch.
- 2026-12-07: Code review fixes: deploy pins the SHAs the test job tested; `ls-remote` errors fail the run instead of dropping `next`; `stamp()` no longer masks errors; root-anchored rsync excludes (+ `.gitignore`); dispatch limited to `main`/`next`; Dependabot targets `next`; README documents the combined-site risk and environment timing.
