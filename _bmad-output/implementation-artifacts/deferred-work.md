# Deferred Work

## Deferred from: code review of 1-1-test-gated-deploy-with-a-preview-channel.md (2026-12-05)

- **No `pull_request` trigger in `pages.yml`.** PRs, including Dependabot PRs, are first tested after they merge to `main`. Deferred because it is out of Story 1.1 scope.
- **No `npm ci` before `npm test`.** This is fine under the zero-dependency rule. If a dev dependency is ever added, every deploy goes red until an install step is added.
- **Service workers at `/` and `/next/` share one origin.** The root SW scope covers `/next/`, and CacheStorage is per origin. Story 1.5 must scope the SWs and use distinct cache names per tree.
- **The publish list is a denylist.** Any new root directory or dotfile is published unless it is added to the rsync excludes. Consider switching to an allowlist (`index.html`, `js/`, `css/`, `audio/`, `CHANGELOG.md`, …).
- **Actions are pinned by major tag, not commit SHA.** The deploy job holds `pages: write` and `id-token: write`. Consider pinning to SHAs and letting Dependabot bump them.
