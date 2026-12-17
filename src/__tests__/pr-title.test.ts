// @vitest-environment node
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

const check = (title: string) =>
  spawnSync("bash", [".github/scripts/check-pr-title.sh"], {
    env: { ...process.env, PR_TITLE: title },
  }).status;

describe("PR title check", () => {
  it.each([
    "ci: add PR checks",
    "feat(insights): add rises and falls",
    "chore: bump next from 16.5.3 to 16.5.4",
    "chore: bump the npm group with 3 updates",
    'fix: handle "$(exit 1)" and `quotes`',
  ])("accepts %s", (title) => expect(check(title)).toBe(0));

  it.each([
    "",
    "Add PR checks",
    "Feat: add checks",
    "feat!: drop node 22",
    "feat(api)!: change the schema",
    "feat:add checks",
    "feat: ",
    "build: add docker",
    "Merge branch 'main' into feature",
  ])("rejects %s", (title) => expect(check(title)).toBe(1));
});
