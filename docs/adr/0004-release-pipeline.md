# 4. Release Pipeline

Status: Accepted (2026-12-19)

## Context

Every merge to `main` should reach the live site, but only once the checks pass. The build that was tested has to be the build that goes live, and each release needs a version a reviewer can read.

## Options considered

How the deploy runs:

- **Vercel CLI in GitHub Actions (chosen):** build once, deploy to a private URL, check it, then promote that same deployment. The order is ours to control.
- **Vercel's Git integration with deployment checks:** less YAML, but Vercel builds on its own, so the tested build and the live build are not provably the same.
- **A deploy hook:** simple, but it starts a fresh Vercel build.

How the private build is made:

- **`--prod --skip-domain` (chosen):** a production build that is not live yet. `vercel promote` then makes it live.
- **A preview deploy:** uses the Preview environment, so promoting it would not be the build we tested.

How semantic-release runs:

- **`npx` at a pinned version (chosen):** not in `package.json`.
- **A dev dependency:** its bundled `npm` carries high `npm audit` findings (`tar`, `glob`). We never publish to npm, so they don't affect us, but they would fail the audit check on every pull request.

## Decision

- `release.yml` runs on every push to `main`: `checks` (the PR checks, reused from `ci.yml`), then `deploy`, `promote` and `version`. A failure stops every job after it.
- `deploy` builds with `vercel build --prod`, deploys with `--prebuilt --prod --skip-domain` and calls `/api/health` on the private URL.
- `promote` runs `vercel promote` on that deployment, then calls `/api/health` on the live URL.
- `version` runs semantic-release only after the live check passes. It tags and writes the GitHub release notes. It makes no commit, so no bot account is needed.
- `feat` raises the minor version and `fix` the patch. `perf` and `revert` are switched off, so every other type deploys without a new version.
- Versions start at `v0.1.0`, from a `v0.0.0` tag on the commit before the first release.
- `vercel.json` turns off Vercel's own production deploys for `main`. Pull request previews stay on and are not required.
- Releases run one at a time. A second merge waits for the first.

## Consequences

- A failing check or a failing health check leaves the live site as it was.
- A release takes longer than a plain Vercel deploy, because the checks run again after the merge.
- The deploy needs four secrets (`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `VERCEL_AUTOMATION_BYPASS_SECRET`) and the `LIVE_URL` variable.
- The tag follows the live check, so a version means the site was live with it. A failure between promote and tag leaves a live site with no tag, and the next release picks the change up.
- semantic-release is not in the lockfile, so Dependabot does not update it. The version is pinned in `release.yml`.
