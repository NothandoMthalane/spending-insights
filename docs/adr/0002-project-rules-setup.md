# 2. Project Rules Setup

Status: Accepted (2026-12-17)

## Context

`main` has to stay working. Changes need to be checked before they arrive, the history needs to be easy to read and revert, and release versions will be worked out from it.

## Options considered

How a pull request lands:

- **Squash and merge (chosen):** one commit per pull request, named after its title.
- **Merge commit:** keeps every branch commit, but the history is no longer linear.
- **Rebase and merge:** linear, but GitHub rewrites the commits without signing them.

How the checks run:

- **One job:** shortest to read, but the first failure hides the rest.
- **A matrix (chosen):** each check runs and reports on its own.
- **Separate jobs and a final gate job:** one check to require, but a badly written gate passes when jobs are skipped.

## Decision

- Lint, types, tests with coverage, build, `npm audit` and the pull request title are all required.
- Tests must cover at least 80% of lines in `features/`, `utils/` and `server/`.
- `main` accepts only squash merges, through a pull request, with signed commits. A branch must be up to date first. Nobody can bypass this.

## Consequences

- Reverting a change means reverting one commit.
- The individual branch commits are visible on the pull request, not on `main`.
- After each merge, other open pull requests must be updated and checked again.
- Each check installs the dependencies itself, which uses more machine time.
- An urgent fix waits for the checks like any other change.
