# 3. Docker Image and Health Check

Status: Accepted (2026-12-17)

## Context

A reviewer should be able to build and run the app with one Docker command and no setup. The image also has to be small, safe to run, and checked on every pull request, so an image that can't start never reaches `main`.

## Options considered

What goes in the image:

- **Full project and `npm start`:** simplest, but the image carries `node_modules`, source and dev tools.
- **Next.js standalone output (chosen):** the build copies only the files the server needs, in a multi-stage build on `node:24-alpine`.

What the health check reports:

- **Liveness only (chosen):** `/api/health` answers `{"status":"ok"}` and checks nothing else.
- **Readiness:** also checks the data source. A slow or failing source would then mark the container unhealthy, even though restarting it would not help.

Security headers:

- **Baseline headers (chosen):** `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options` and `Permissions-Policy`, set in `next.config.ts`.
- **Add a Content Security Policy now:** Next.js inline scripts need a nonce on every request, which is its own piece of work.

## Decision

- The image has three stages (install, build, run), uses the standalone output, runs as the non-root `node` user and listens on port 3000. It needs no environment variables.
- The image has a `HEALTHCHECK` on `/api/health`, which is liveness only and never cached.
- A `compose.yaml` lets a reviewer run `docker compose up --build`. It holds only the build, the image name and the port, so the plain `docker build` and `docker run` commands work the same way.
- The baseline security headers are sent on every route. A Content Security Policy is left for later.
- A `docker` job in the PR checks builds the image, starts it, waits for it to be healthy and fails if it runs as root. The job is added to the required checks on `main`.

## Consequences

- A reviewer runs `docker compose up --build`, or `docker build` and `docker run -p 3000:3000`, and gets the app.
- A container that fails to start fails the pull request.
- The health check can't tell a reviewer that the data source is down. The app's own error states cover that.
- Pages are still open to injected scripts until a Content Security Policy is added.
- Every pull request pays for one more image build, which takes longer than the other checks.
