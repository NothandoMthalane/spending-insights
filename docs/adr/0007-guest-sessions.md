# 7. Guest Sessions

Status: Accepted (2026-12-21)

## Context

Reviewers must reach the dashboard in one click, with no account, and must be able to pick a demo customer. The session has to be tamper-proof, survive a refresh and work when the app runs from Docker on plain `http://localhost`.

## Options considered

- **A signed JWT in an httpOnly cookie (chosen):** nothing to store on the server, so it works on Vercel and in a single container. The customer ID is the subject, and the token expires after 8 hours.
- **A session ID with a server-side store:** easy to revoke, but it needs storage that serverless deployments don't have.
- **Real sign-in (Google or passwords):** needs outside credentials and adds little to a demo.

## Decision

- `POST /api/auth/guest` takes a customer ID from the fixed demo list, sets the cookie and redirects (303) to `returnTo`, or to `/overview`. An unknown customer goes back to sign-in with no cookie.
- The cookie is `httpOnly`, `SameSite=Lax`, lasts 8 hours and is `Secure` only when the request arrived over HTTPS. Safari can refuse `Secure` cookies on `http://localhost`, which would break the Docker demo.
- `proxy.ts` only checks that the cookie exists, so it needs no secret. Whoever reads data (the GraphQL context, in a later change) verifies the signature and expiry.
- `returnTo` accepts only a path on this site. Full URLs, `//host`, backslashes and the auth pages fall back to `/overview`.
- Without `SESSION_SECRET` the server makes a temporary one and logs a warning, so `docker run` needs no setup but sessions end on restart. Vercel must set it.
- Sign out clears the cookie and returns to sign-in.

## Consequences

- A session can't be revoked before it expires. For demo data that is acceptable.
- A real identity provider would replace the guest endpoint and keep the cookie and verification as they are.
