#!/usr/bin/env bash
set -euo pipefail

# Squash merges use the PR title as the commit message, so it has to be valid.
pattern='^(feat|fix|docs|ci|test|style|refactor|chore)(\([a-z0-9._-]+\))?: [^ ].*$'

if [[ ! ${PR_TITLE:-} =~ $pattern ]]; then
  echo "PR title must look like 'type(scope): subject', with the scope optional." >&2
  echo "Types: feat, fix, docs, ci, test, style, refactor, chore." >&2
  exit 1
fi
