# Spending Insights

A responsive dashboard that shows a customer what they spent, what changed and which payments are behind it. It runs on mocked data, so anyone can open it and continue as a guest.

**Status:** active · **Owner:** [Nothando Mthalane](https://github.com/NothandoMthalane) · **Live:** https://spending-insights-eosin.vercel.app/

![Overview on a phone in light mode](docs/images/overview-phone-light.png) ![Overview on a phone in dark mode](docs/images/overview-phone-dark.png)

![Overview on a desktop in light mode](docs/images/overview-desktop-light.png)

![Insights on a desktop in light mode](docs/images/insights-desktop-light.png)

![Transactions on a desktop in dark mode](docs/images/transactions-desktop-dark.png)

## Features

- **Guest sign-in:** one click opens the app with a demo customer. Other demo customers show the empty, slow, error and overdrawn states (see [Demo scenarios](#demo-scenarios)).
- **Overview:** balance, money in, money out, average spent per day, payment count, the main insight and a spending trend chart.
- **Insights:** spending by category with its share and payment count, and the three biggest rises and falls against the comparison period. Each category opens its transactions.
- **Transactions:** All, Money in and Money out, with search, category filter, sorting and paging. Totals cover every match, not just the current page. Each row opens the full details of one payment.
- **Period control:** a month bar plus the last 3 and last 12 months, kept in the URL and carried between pages. Refresh, back and shared links reproduce the view.
- **Light and dark:** follows the operating system, with a toggle that is remembered.
- **Accessible:** WCAG 2.2 AA, keyboard access, visible focus, a table view for every chart and respect for reduced motion.

## Demo scenarios

On the sign-in page, "Continue as guest" opens the sample customer. "Try another scenario" opens a different demo customer. There is no username or password.

| Scenario        | What it does                                                | What it shows                                                                                             |
| --------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Sample customer | Returns everything                                          | The normal app                                                                                            |
| New customer    | Returns an account with no transactions                     | Empty states                                                                                              |
| Slow connection | Waits about 2 seconds                                       | Loading states                                                                                            |
| Service problem | Fails for payments older than the default period            | Comparisons fail while the balance, trend and transactions still work. Retrying fails again               |
| Overdrawn       | Returns a negative balance and some declined card purchases | A negative balance, the "Declined" badge, and a declined shop followed by a top-up and a successful retry |

## Quick start

Prerequisites: either Docker, or Node 24 and npm (`nvm use` picks the version up from `.nvmrc`).

### With Docker

```sh
git clone https://github.com/NothandoMthalane/spending-insights.git
cd spending-insights
docker compose up --build
```

Open http://localhost:3000. No environment variables are needed. The container runs as a non-root user and reports its health from `/api/health`:

```sh
docker ps   # STATUS shows (healthy) once the app is up
```

Without Compose:

```sh
docker build -t spending-insights .
docker run -p 3000:3000 spending-insights
```

### With npm

```sh
git clone https://github.com/NothandoMthalane/spending-insights.git
cd spending-insights
npm ci
npm run dev
```

Open http://localhost:3000. To run the production build instead, use `npm run build` then `npm start`.

## Scripts

| Command                   | What it does                                         |
| ------------------------- | ---------------------------------------------------- |
| `npm run dev`             | Generate the GraphQL types and start the dev server  |
| `npm run build`           | Generate the GraphQL types and build for production  |
| `npm start`               | Serve the production build                           |
| `npm run codegen`         | Generate the GraphQL types into `src/__generated__/` |
| `npm test`                | Run the unit and component tests                     |
| `npm run test:coverage`   | Run the tests with coverage                          |
| `npm run test:e2e`        | Run the end-to-end and accessibility tests           |
| `npm run lint`            | Lint, with no warnings allowed                       |
| `npm run typecheck`       | Check types                                          |
| `npm run format`          | Format the files with Prettier                       |
| `npm run format:check`    | Check the formatting without writing                 |
| `npm run storybook`       | Start Storybook on http://localhost:6006             |
| `npm run build-storybook` | Build Storybook into `storybook-static/`             |

## Configuration

| Variable         | Required      | Description                                                                                                                   |
| ---------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `SESSION_SECRET` | in production | Signs the session cookie. Generate one with `openssl rand -base64 32`. Copy `.env.example` to `.env.local` to set it locally. |

Without `SESSION_SECRET` the app still runs, but each server instance makes its own temporary secret and logs a warning. Sessions then end whenever the server restarts. On a host that runs several instances, such as Vercel's serverless functions, a session signed by one instance is rejected by another, so users are sent back to sign-in again and again. Always set it in production.

## Architecture

```
Pages and shadcn/ui       display results, no calculations
        ↓  Apollo Client
GraphQL (Yoga)            the contract between UI and server; thin resolvers
        ↓
Spending service          periods, comparisons, totals and insights; pure functions
        ↓
TransactionSource         a small async interface
        ↓
Mock source               JSON data plus a small seeded generator
```

- The browser only calls its own origin. GraphQL is served from `/api/graphql`.
- Pages are server-rendered shells. Each section loads its data in the browser and fails on its own, with a retry button.
- Money is integer cents end to end and is formatted only at the edge. Dates and month boundaries use `Africa/Johannesburg`.
- The session is a JWT in an `httpOnly` cookie. The token never reaches client code.
- The page-level redirect to `/sign-in` only checks that the cookie exists, so a forged cookie can load an empty page shell. The signature is verified on every GraphQL request, so no data is returned without a valid session ([ADR 0007](docs/adr/0007-guest-sessions.md)).
- Known gap: there is no Content-Security-Policy yet. Next.js inline scripts need a per-request nonce, which is separate work. The other security headers (`nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) are set in `next.config.ts`.
- Only the mock source exists, but the app treats it like a real service: every call is async and can be slow or fail. The demo scenarios live in that source, so the UI has no special code for them.

The reasoning behind each major decision is in [`docs/adr/`](docs/adr/).

## Project structure

```
src/
  app/            routing only: a page renders one feature module
  layouts/        menu and period control shared by the pages
  components/     presentational pieces used by several features
  design-system/  design tokens and UI components
  features/       auth, overview, insights, transactions
  server/         GraphQL, spending logic, transaction source, auth
  utils/          money, dates and client setup
e2e/              end-to-end and accessibility tests
docs/adr/         decision records
```

A feature folder holds `<feature>-module.tsx`, `types.ts`, `components/`, `hooks/`, `graphql/`, `utils/` and `__tests__/`.

## Testing

- **Unit and component tests (Vitest, React Testing Library, Apollo `MockedProvider`):** `npm test`. They cover periods, comparisons, insight rules, money, sessions, and the loading, empty, error and data states of each feature. CI requires coverage of at least 80% of lines in `features/`, `utils/` and `server/`.
- **End-to-end and accessibility tests (Playwright, axe):** the journeys in `e2e/` run in Chromium and WebKit, at phone (360px) and desktop sizes, and check each page with axe in light and dark. They run against the Docker image, as the release pipeline does:

  ```sh
  npx playwright install chromium webkit   # once
  docker compose up --build -d
  npm run test:e2e
  docker compose down
  ```

  To test another running copy, set `E2E_BASE_URL`, for example `E2E_BASE_URL=http://localhost:3001 npm run test:e2e`.

- **Storybook:** `npm run storybook` shows the shared components and the main insight and chart states.

## Deployment

The live app is on Vercel.

- **Pull requests** run lint, formatting, types, tests with coverage, the build, `npm audit --audit-level=high`, the Docker end-to-end job and a check on the PR title. All must pass before a squash-merge.
- **Every merge to `main`** runs the same checks, deploys to a private Vercel URL, checks `/api/health`, runs the end-to-end tests against that URL, then promotes that same build to the live URL and checks it responds. A passing release gets a version tag and release notes: `feat:` raises the minor version, `fix:` the patch, and other types deploy without a new version. If any step fails, the live site stays as it was. See [`docs/adr/0004-release-pipeline.md`](docs/adr/0004-release-pipeline.md).
- **Rollback:** promote the previous deployment in the Vercel dashboard, then revert the PR on `main`. The steps are in the [runbook](docs/runbook.md).
- **Docker:** a multi-stage build on `node:24-alpine`, using Next.js standalone output, a non-root user and a `HEALTHCHECK` on `/api/health`, on port 3000.

## Troubleshooting

- **The page keeps returning to sign-in:** the session cookie is being rejected. In production this means `SESSION_SECRET` is not set, or differs between instances. Set it to one fixed value and redeploy. Locally, it also happens after a restart when no secret is set.
- **`npm run dev` or `npm test` fails on a missing generated file:** run `npm run codegen`. The generated types are not committed.
- **E2E tests fail to launch a browser:** run `npx playwright install chromium webkit`. On Linux, add `--with-deps` to install the system libraries WebKit needs.
- **Node version errors:** the project needs Node 24 (`nvm use`).
- **Port 3000 is already in use:** stop the other process, or run `PORT=3001 npm start`. For Docker, change the left side of `"3000:3000"` in `compose.yaml`.
- **Numbers or months look off by a day:** months and days follow `Africa/Johannesburg`, not the browser's time zone.
- **A section shows an error:** use its retry button. In the "Service problem" scenario, the comparison fails on purpose.

## Links

- Live app: https://spending-insights-eosin.vercel.app/
- Runbook, for when something breaks: [`docs/runbook.md`](docs/runbook.md)
- Decision records: [`docs/adr/`](docs/adr/)
- Releases: https://github.com/NothandoMthalane/spending-insights/releases
- Issues: https://github.com/NothandoMthalane/spending-insights/issues

## Copyright

Copyright (c) 2026 Nothando Mthalane. All rights reserved. Shared solely for technical evaluation.
