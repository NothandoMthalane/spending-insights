# Spending Insights

A responsive dashboard that shows a customer what they spent, what changed and which payments are behind it. It runs on mocked data.

The app is at an early stage: the project is set up and the dashboard pages are still to be built.

## Requirements

- Node 24 (`nvm use` picks it up from `.nvmrc`)
- npm

## Run it

```sh
npm ci
npm run dev
```

Then open http://localhost:3000.

## Run it with Docker

```sh
docker compose up --build
```

Then open http://localhost:3000. No environment variables are needed. The container runs as a non-root user and reports its health from `/api/health`:

```sh
docker ps   # STATUS shows (healthy) once the app is up
```

Without Compose:

```sh
docker build -t spending-insights .
docker run -p 3000:3000 spending-insights
```

## Scripts

| Command                | What it does                         |
| ---------------------- | ------------------------------------ |
| `npm run dev`          | Start the development server         |
| `npm run build`        | Build for production                 |
| `npm start`            | Serve the production build           |
| `npm test`             | Run the tests                        |
| `npm run test:e2e`     | Run the E2E and accessibility tests  |
| `npm run lint`         | Lint, with no warnings allowed       |
| `npm run typecheck`    | Check types                          |
| `npm run format`       | Format the files with Prettier       |
| `npm run format:check` | Check the formatting without writing |

## End-to-end tests

The Playwright tests in `e2e/` run in Chromium and WebKit, at phone (360px) and desktop sizes, and check each page with axe in light and dark. They run against the Docker image, as CI does:

```sh
npx playwright install chromium webkit   # once
docker compose up --build -d
npm run test:e2e
docker compose down
```

To test another running copy, set `E2E_BASE_URL`, e.g. `E2E_BASE_URL=http://localhost:3001 npm run test:e2e`.

## Structure

```
src/
  app/            routing only: a page renders one feature module
  layouts/        menu and period control shared by the pages
  components/     presentational pieces used by several features
  design-system/  design tokens and UI components
  features/       auth, overview, insights, transactions
  server/         GraphQL, spending logic, transaction source, auth
  utils/          money, dates and client setup
e2e/              end-to-end tests
```

## Releases

The live app is at https://spending-insights-eosin.vercel.app/.

Every merge to `main` runs the checks, deploys to Vercel, and makes the new deployment live only after its `/api/health` check passes. A passing merge then gets a version tag and release notes:

- `feat:` raises the minor version.
- `fix:` raises the patch version.
- Other types (`docs`, `ci`, `chore`, `test`, `style`, `refactor`, `perf`, `revert`) deploy without a new version.

Versions start at `v0.1.0`. See `docs/adr/0004-release-pipeline.md` for the reasoning.

To roll back, promote the previous deployment in the Vercel dashboard, then revert the PR on `main`.

## Copyright

Copyright (c) 2026 Nothando Mthalane. All rights reserved. Shared solely for technical evaluation.
