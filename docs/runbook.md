# Spending Insights runbook

What to do when the app breaks. It is written for someone who has never seen the code.

| Field                     | Value                                                                        |
| ------------------------- | ---------------------------------------------------------------------------- |
| **Application / service** | Spending Insights (Next.js; repository `NothandoMthalane/spending-insights`) |
| **Owner**                 | Nothando Mthalane ([@NothandoMthalane](https://github.com/NothandoMthalane)) |
| **Live app**              | https://spending-insights-eosin.vercel.app/                                  |
| **Version**               | 1.0                                                                          |
| **Effective date**        | 2026-12-24                                                                   |
| **Evidence labels**       | [Confirmed] seen in the repo or the tool · [Not found] looked, isn't there   |

How commands are marked:

- _(read-only)_ changes nothing. _(local-only)_ runs on your machine only. _(requires approval)_ changes what users get, so the owner decides.
- **tested** means the command was run on 2026-12-24 and behaved as described. **not tested** means it was written from the repo and the tool's documentation but not run.

---

## 1. Quick-start snapshot

**What this is.** A dashboard of one mock customer's spending. It runs as a single Next.js app on Vercel, and as a Docker image. It has no database and no outside services: the transactions come from an in-memory mock source. The symptoms that bring someone here are a blank or erroring page, being sent back to sign-in, wrong numbers, slow pages, or a failed deploy.

| Item                         | Detail                                                                                                                                  |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Alerts that point here**   | None. [Not found] There is no alerting.                                                                                                 |
| **Monitoring tools**         | None. [Not found] There is no error tracking, uptime monitor or metrics. Server logs are on the host (Vercel's logs, or `docker logs`). |
| **When to use this**         | The live app or a local copy misbehaves, or a release fails.                                                                            |
| **Customer impact**          | Every journey depends on the one app. There are no other services to fail.                                                              |
| **Response targets**         | None defined. [Not found]                                                                                                               |
| **Access needed**            | The GitHub repository, the `gh` CLI for CI runs, and the Vercel project for logs, deployments and environment variables.                |
| **Known observability gaps** | No alerts, no error tracking, no uptime checks, no performance metrics. `/api/health` only reports that the server answers.             |

Server logs are one JSON line per GraphQL request, with a request ID, method, path, status, error count and duration. They hold no personal data or amounts. The same request ID is returned in the `x-request-id` response header.

---

## Safety guardrails

### Read-only diagnostics

| Action                     | How                                                                   | Status                                                                       |
| -------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Check the app answers      | `curl -sSi https://spending-insights-eosin.vercel.app/api/health`     | tested (the same call against a local build)                                 |
| Check recent pipeline runs | `gh run list --repo NothandoMthalane/spending-insights --limit 10`    | tested                                                                       |
| See why a run failed       | `gh run view <run-id> --log-failed`                                   | not tested                                                                   |
| Check the live version     | `gh release list --repo NothandoMthalane/spending-insights --limit 5` | tested                                                                       |
| Run the checks locally     | `npm run lint && npm run typecheck && npm test` _(local-only)_        | `typecheck` and `test` tested; the full set runs in CI on every pull request |

### Requires approval (owner only)

| Action                                      | Why it is gated                                       |
| ------------------------------------------- | ----------------------------------------------------- |
| Re-running the Release workflow             | Starts a deployment                                   |
| Promoting or rolling back a deployment      | Changes what the live site serves                     |
| Changing `SESSION_SECRET` or other settings | Ends every session, or changes behaviour for everyone |

---

## 2. Triage

```mermaid
flowchart TD
    A[Report received] --> B{Can you reproduce it?}
    B -- No --> C[Note the time and what the user did, then watch for a repeat]
    B -- Yes --> D{Does /api/health answer?}
    D -- No --> E[App is down: 4.1, then 4.2 if a deploy just ran]
    D -- Yes --> F{Does the page load?}
    F -- No --> G[Blank page: 4.3]
    F -- Yes --> H{Only after a release?}
    H -- Yes --> I[Regression: 4.5 and section 5]
    H -- No --> J{What is the symptom?}
    J -- Sent back to sign-in --> K[4.6]
    J -- A section shows an error --> L[4.4]
    J -- Numbers look wrong --> M[4.7]
    J -- Slow --> N[4.8]
```

There is no severity scale and no response target, because the app is run by one person and has no alerting. Treat a down site or a bad release as the top priority and everything else as normal work.

---

## 3. First five minutes

| #   | Check                                | What to inspect                                                                                       | If it fails                                                                                                     |
| --- | ------------------------------------ | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 1   | Does the app answer?                 | `curl -sSi https://spending-insights-eosin.vercel.app/api/health` returns `200` and `{"status":"ok"}` | Go to 4.1                                                                                                       |
| 2   | Did a release just run?              | `gh run list --limit 5` and `gh release list --limit 3`                                               | A failed Release run leaves the live site as it was (4.2). A passed one near the report time is a suspect (4.5) |
| 3   | Is it one section or the whole page? | Open the page, reload, and look for a retry button                                                    | One section: 4.4. Whole page: 4.3                                                                               |
| 4   | Is it only you?                      | Try a private window and another scenario on the sign-in page                                         | Only one scenario: it may be expected (section 8)                                                               |
| 5   | Is it the session?                   | Does it send you back to sign-in?                                                                     | 4.6                                                                                                             |

---

## 4. Incident procedures

### 4.1 App unavailable or returning 5xx

- **Symptom:** the site does not load, or `/api/health` is not `200`.
- **Diagnostics:**
  1. _(read-only, tested)_ `curl -sSi https://spending-insights-eosin.vercel.app/api/health`.
  2. _(read-only, not tested)_ In the Vercel dashboard, open the project's Logs and filter to errors for the time of the report.
  3. _(read-only, not tested)_ If running in Docker: `docker ps` (STATUS should say `healthy`) and `docker logs <container>`. Docker did not respond on the machine used to write this runbook, so these commands are untested.
  4. _(local-only, tested)_ To reproduce on your machine: `npm ci && npm run build && npm start`, then `curl localhost:3000/api/health`. `npm start` prints a warning that `output: standalone` prefers `node .next/standalone/server.js`; the server still starts.
- **Healthy looks like:** `HTTP 200`, body `{"status":"ok"}`, header `cache-control: no-store`.
- **If it differs:** if a release ran recently, go to 4.5 and roll back (section 5). If the build itself fails, go to 4.2.
- **Evidence to capture:** time, the status code, the run ID from `gh run list`, the deployment ID from Vercel.
- **Escalation:** the owner (section 7).
- **Risk:** reading is safe. Rolling back needs the owner's approval.

### 4.2 Build or deploy fails

- **Symptom:** a red run on a pull request or on the Release workflow.
- **Diagnostics:**
  1. _(read-only, tested)_ `gh run list --limit 10`, then _(read-only, not tested)_ `gh run view <run-id> --log-failed`.
  2. _(local-only, tested)_ Reproduce with the same commands CI uses: `npm run lint && npm run format:check`, `npm run typecheck`, `npm run test:coverage`, `npm run build` and `npm audit --audit-level=high`.
  3. Find the stage that failed. The Release workflow runs in this order, and a failure stops everything after it: `checks` (the PR checks plus the Docker end-to-end job), `deploy` (build, private deploy, health check), `e2e` (end-to-end tests against the private URL), `promote` (makes the tested build live, then checks it), `version` (tags the release).
- **Healthy looks like:** every job green, a new tag in `gh release list`.
- **If it differs:** a failure before `promote` leaves the live site on the previous build, so there is no outage. Fix forward with a new PR. A failure in `version` after `promote` means the site is live but untagged.
- **Common causes:** `npm audit` finding a high vulnerability, a failing end-to-end test, a missing Vercel secret or variable (the names are in `.github/workflows/release.yml`; the values are never in the repo).
- **Evidence to capture:** run URL, the failing job and step.
- **Escalation:** the owner.
- **Risk:** re-running the Release workflow starts a deployment (requires approval).

### 4.3 Blank page or client error

- **Symptom:** the page is empty, or stuck on skeletons.
- **Diagnostics:**
  1. _(read-only)_ Open the browser's developer console and network tab. Look for failed requests to `/api/graphql` and script errors.
  2. _(read-only, tested)_ `curl -sSI https://spending-insights-eosin.vercel.app/overview` should redirect to `/sign-in?returnTo=...` when you have no session cookie. This is expected.
  3. Try a hard refresh and a private window, to rule out a stale script after a release.
  4. Sign in again. Pages load their data in the browser, so a failing `/api/graphql` leaves skeletons or error cards while the page frame still renders.
- **Healthy looks like:** the menu and page title render at once, and each section fills in on its own.
- **If it differs:** if the whole frame fails, an unexpected crash shows "Try again". If it keeps failing after a release, go to 4.5. If `/api/graphql` fails, go to 4.4.
- **Evidence to capture:** the console error, the failing request and its `x-request-id`, the browser and the time.
- **Escalation:** the owner.

### 4.4 GraphQL errors in a section

- **Symptom:** one section shows an error card with a retry button.
- **Diagnostics:**
  1. _(read-only)_ In the network tab, open the failing `/api/graphql` response and read `errors[0].extensions.code`.
  2. Match the code:
     - `UNAUTHENTICATED`: the session is missing or invalid. Go to 4.6.
     - `BAD_USER_INPUT`: the URL holds a bad period, date or cursor. Open the page without query parameters.
     - `GRAPHQL_VALIDATION_FAILED`: the request is not valid for the schema, or is nested deeper than 6 levels. Introspection is turned off in production, so schema exploration fails by design.
     - `INTERNAL`: an unexpected server error with its details hidden. Find the request in the server logs by its `x-request-id`.
  3. _(read-only, tested locally)_ An unauthenticated call returns `{"errors":[{"message":"Not signed in","extensions":{"code":"UNAUTHENTICATED"}}]}`:
     `curl -sS -X POST <origin>/api/graphql -H 'content-type: application/json' -d '{"query":"{ __typename }"}'`
- **Healthy looks like:** `200` with `data`.
- **If it differs:** the "Service problem" demo customer fails comparisons on purpose (section 8). For any other customer, a failing comparison means the earlier month could not be read.
- **Evidence to capture:** the error code, the operation, the request ID and the time.
- **Escalation:** the owner.

### 4.5 Regression after a release

- **Symptom:** something worked before the latest release and does not now.
- **Diagnostics:**
  1. _(read-only, tested)_ `gh release list --limit 5` shows the latest version and when it went out.
  2. _(read-only, not tested)_ `gh release view <tag>` lists the changes; each is a squashed pull request.
  3. Compare the symptom's start time with the release time.
- **If it matches a release:** roll back first (section 5), then fix forward with a PR that includes a test for the bug.
- **Evidence to capture:** the tag, the run ID, the PR that most likely caused it.
- **Escalation:** the owner.

### 4.6 Sign-in fails, or sessions keep ending

- **Symptom:** "Continue as guest" returns to the sign-in page, or you are sent back to sign-in after a short time or on random page loads.
- **Background [Confirmed in `src/server/auth/session.ts`]:** the session is a signed token in an `httpOnly` cookie named `session`, valid for 8 hours. It is signed with `SESSION_SECRET`. If the variable is not set, each server instance creates its own temporary secret at startup and logs a warning: `SESSION_SECRET is not set. Using a temporary secret`. A token signed by one instance is then rejected by another, and by the same instance after a restart.
- **Diagnostics:**
  1. _(read-only, not tested)_ In the Vercel dashboard, check that `SESSION_SECRET` is set for the Production environment, and search the logs for the warning above.
  2. _(read-only)_ Check the cookie in the browser's developer tools: it should be `session`, `HttpOnly`, `SameSite=Lax`, and `Secure` on HTTPS.
  3. _(read-only, tested locally)_ A request without a session cookie is redirected: `curl -sSI <origin>/overview` returns `307` with `location: /sign-in?returnTo=%2Foverview`.
  4. If the session simply ran past 8 hours, signing in again is the fix.
- **If the secret is missing:** set `SESSION_SECRET` to one fixed value (generate with `openssl rand -base64 32`) and redeploy. _(requires approval)_ Everyone is signed out once, because the signing key changed.
- **Evidence to capture:** whether it happens on every load or after a time, the log warning, the environment's variable list (names only, never values).
- **Escalation:** the owner.
- **Risk:** never paste the secret or a session token into a ticket or a log.

### 4.7 Numbers look wrong

- **Symptom:** a total, a month or a comparison does not match what someone expects.
- **Diagnostics:**
  1. Check the date range shown under the period title. Periods are calendar months in `Africa/Johannesburg`, not rolling 30 days, and the comparison covers the same days of the previous month. The current month runs up to today.
  2. Check the section 8 behaviours before treating it as a bug.
  3. _(local-only, tested)_ Run the consistency tests: `npm test`. They check that category totals add up to the summary total over several periods, that trend points add up to the same total and that filtered transactions match their category.
  4. Compare the same period on the Overview, Insights and Transactions pages. They must agree.
- **If they disagree:** capture the period, the page and the figures, and open an issue.
- **Evidence to capture:** URL (it holds the period and filters), the figures on each page.
- **Escalation:** the owner.

### 4.8 Slow pages

- **Symptom:** pages take long to show numbers.
- **Diagnostics:**
  1. Check whether you are on the "Slow connection" demo customer. It waits about 2 seconds on purpose.
  2. _(read-only)_ In the network tab, time the `/api/graphql` calls. The server log line for each call has `durationMs`.
  3. The first request after a quiet period on Vercel can be slower because the serverless function starts cold. [Inferred from the hosting model; not measured]
  4. Longer ranges (the last 12 months) read more transactions, so they are slower than a single month. The reasons, and what would change at a much larger scale, are in [`docs/adr/0012-scaling-to-millions-of-customers.md`](adr/0012-scaling-to-millions-of-customers.md).
- **Healthy looks like:** sections fill in within a second or two on a normal connection. [No performance target is defined, and none is measured in production.]
- **If it differs:** capture the slow operation, its `durationMs` and the period, and open an issue.
- **Escalation:** the owner.

---

## 5. Rollback and recovery

| Topic                                       | Position                                                                                                                                                                                                                                                                                                                   |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Mechanism**                               | Promote the previous deployment in Vercel, then revert the pull request on `main`.                                                                                                                                                                                                                                         |
| **When**                                    | A release is live and breaks a journey, and a fix is not minutes away.                                                                                                                                                                                                                                                     |
| **Who approves**                            | The owner.                                                                                                                                                                                                                                                                                                                 |
| **Steps** _(requires approval, not tested)_ | 1. In the Vercel dashboard, open Deployments and choose the last good production deployment. 2. Choose Promote to Production (or "Instant Rollback"). 3. Run `curl -sSi https://spending-insights-eosin.vercel.app/api/health`. 4. Revert the bad pull request on GitHub, so the next release does not bring the bug back. |
| **Recovery risks**                          | There is no database, so there is no data to recover. Sessions stay valid after a rollback as long as `SESSION_SECRET` is unchanged.                                                                                                                                                                                       |
| **Never do without approval**               | Re-run the Release workflow, change environment variables, or promote a deployment.                                                                                                                                                                                                                                        |

Note that Vercel does not deploy `main` by itself: only the Release workflow does (`vercel.json` turns it off), so a revert PR still has to pass the whole pipeline before it goes live.

---

## 6. Verification and exit criteria

| Check            | How                                                      | Pass                                                   |
| ---------------- | -------------------------------------------------------- | ------------------------------------------------------ |
| Availability     | `curl -sSi <origin>/api/health`                          | `200`, `{"status":"ok"}`                               |
| Sign-in          | Open the app, choose "Continue as guest"                 | Overview opens and keeps the session on refresh        |
| Key journey      | Overview, then Insights, open a category, open a payment | Every section loads, the totals agree                  |
| Release state    | `gh run list --limit 3`, `gh release list --limit 3`     | Last Release run green, the tag matches the live build |
| Customer reports | Open GitHub issues                                       | None new for the same symptom                          |

There are no alerts or error-rate dashboards to compare against. [Not found]

---

## 7. Escalation

One person owns and runs this app: Nothando Mthalane ([@NothandoMthalane](https://github.com/NothandoMthalane)). Open an issue at https://github.com/NothandoMthalane/spending-insights/issues, or contact the owner directly. There is no on-call rota, pager or support team.

---

## 8. Expected behaviour (not bugs)

| What you see                                                           | Why                                                                                           |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Redirect to `/sign-in?returnTo=...` when signed out                    | `src/proxy.ts` sends visitors without a session cookie to sign-in, then back after sign-in.   |
| The "Service problem" customer fails comparisons                       | The mock source fails for payments older than the default period. Retrying fails again.       |
| The "Slow connection" customer takes about 2 seconds                   | The mock source waits on purpose.                                                             |
| The "New customer" shows empty states                                  | Their account has no transactions.                                                            |
| The "Overdrawn" customer has a negative balance and declined purchases | Built-in demo data.                                                                           |
| Balances don't add up exactly from the listed transactions             | The current balance is stored per customer, as a bank API returns it.                         |
| Declined payments are not counted as spending                          | Spending is the money that moved. Transfers do count.                                         |
| A page shows "Pending" for a recent card purchase                      | Card purchases post two days later. Pending ones already count against the available balance. |
| Balances say "now" whichever period is chosen                          | They are as of now, not of the period.                                                        |
| GraphQL introspection fails in production                              | It is turned off on purpose.                                                                  |

---

## 9. Architecture and dependencies

```mermaid
flowchart LR
    U[Browser] --> V[Vercel or Docker]
    V --> A[Next.js app]
    A --> G["/api/graphql (Yoga)"]
    G --> S[Spending service]
    S --> M[Mock transaction source]
```

- **Key routes:** `/sign-in`, `/overview`, `/insights`, `/transactions`, `/transactions/<id>`, `/api/graphql`, `/api/auth/guest`, `/api/auth/sign-out`, `/api/health`.
- **Configuration:** one environment variable, `SESSION_SECRET`. There are no outside services, no database and no server-side cache. GraphQL responses carry `Cache-Control: no-store`.
- **Decisions behind the design:** [`docs/adr/`](adr/).

---

## 10. References

- [`README.md`](../README.md): how to run, test and deploy the app.
- [`.github/workflows/ci.yml`](../.github/workflows/ci.yml): the pull request checks and the Docker end-to-end job.
- [`.github/workflows/release.yml`](../.github/workflows/release.yml): deploy, end-to-end tests on the private build, promote and tag.
- [`docs/adr/0004-release-pipeline.md`](adr/0004-release-pipeline.md): why the pipeline works this way.
- [`docs/adr/0007-guest-sessions.md`](adr/0007-guest-sessions.md): how sessions work.
- [`docs/adr/0009-calendar-periods.md`](adr/0009-calendar-periods.md): how periods and comparisons are worked out.
- [`docs/adr/0012-scaling-to-millions-of-customers.md`](adr/0012-scaling-to-millions-of-customers.md): what would change for a much larger number of customers.
- Releases: https://github.com/NothandoMthalane/spending-insights/releases
- Issues: https://github.com/NothandoMthalane/spending-insights/issues
