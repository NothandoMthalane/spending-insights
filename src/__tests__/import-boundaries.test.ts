// @vitest-environment node
import { rm, writeFile } from "node:fs/promises";

import { ESLint } from "eslint";
import { afterAll, beforeAll, expect, it } from "vitest";

// The lint rule ignores imports that point to nothing, so each imported folder
// needs a real file while the test runs.
const FIXTURE = "__boundary-fixture__";

const IMPORTED_FOLDERS = [
  "features/insights/components",
  "features/insights/utils",
  "features/overview/components",
  "features/overview/hooks",
  "layouts/app-layout",
  "server/graphql",
  "server/spending",
  "server/transaction-source",
  "server/transaction-source/mock",
];

const fixturePaths = IMPORTED_FOLDERS.map(
  (folder) => `src/${folder}/${FIXTURE}.ts`,
);

const eslint = new ESLint();

beforeAll(async () => {
  await Promise.all(
    fixturePaths.map((path) => writeFile(path, "export const fixture = 1;\n")),
  );
});

afterAll(async () => {
  await Promise.all(fixturePaths.map((path) => rm(path, { force: true })));
});

async function countViolations(filePath: string, code: string) {
  const [result] = await eslint.lintText(code, { filePath });

  return result.messages.filter(
    (message) => message.ruleId === "import/no-restricted-paths",
  ).length;
}

const importOf = (path: string) =>
  `import { fixture } from "${path}/${FIXTURE}";\nexport default fixture;\n`;

const typeImportOf = (path: string) =>
  `import type { fixture } from "${path}/${FIXTURE}";\nexport type Fixture = typeof fixture;\n`;

it.each([
  [
    "a feature importing another feature",
    "src/features/overview/overview-module.tsx",
    importOf("@/features/insights/components"),
  ],
  [
    "a feature importing another feature by relative path",
    "src/features/overview/overview-module.tsx",
    importOf("../insights/components"),
  ],
  [
    "a feature importing a type from another feature",
    "src/features/overview/overview-module.tsx",
    typeImportOf("@/features/insights/utils"),
  ],
  [
    "a feature importing a layout",
    "src/features/overview/overview-module.tsx",
    importOf("@/layouts/app-layout"),
  ],
  [
    "a feature component importing a hook",
    "src/features/overview/components/x.tsx",
    importOf("../hooks"),
  ],
  [
    "a shared component importing a hook",
    "src/components/x.tsx",
    importOf("@/features/overview/hooks"),
  ],
  [
    "a shared component importing a feature",
    "src/components/x.tsx",
    importOf("@/features/insights/components"),
  ],
  [
    "a shared util importing a feature",
    "src/utils/x.ts",
    importOf("@/features/insights/utils"),
  ],
  [
    "the design system importing a layout",
    "src/design-system/ui/x.tsx",
    importOf("@/layouts/app-layout"),
  ],
  [
    "server code importing a feature",
    "src/server/spending/x.ts",
    importOf("@/features/insights/utils"),
  ],
  [
    "a feature importing server code",
    "src/features/overview/hooks/use-x.ts",
    importOf("@/server/spending"),
  ],
  [
    "a page importing server code",
    "src/app/overview/page.tsx",
    importOf("@/server/spending"),
  ],
  [
    "the spending service importing GraphQL",
    "src/server/spending/x.ts",
    importOf("@/server/graphql"),
  ],
  [
    "the spending service importing the mock source",
    "src/server/spending/x.ts",
    importOf("@/server/transaction-source/mock"),
  ],
])("rejects %s", async (_name, filePath, code) => {
  expect(await countViolations(filePath, code)).toBe(1);
});

it.each([
  [
    "a feature module importing its own components",
    "src/features/overview/overview-module.tsx",
    importOf("./components"),
  ],
  [
    "a route handler importing server code",
    "src/app/api/health/route.ts",
    importOf("@/server/spending"),
  ],
  [
    "the spending service importing the source interface",
    "src/server/spending/x.ts",
    importOf("@/server/transaction-source"),
  ],
])("allows %s", async (_name, filePath, code) => {
  expect(await countViolations(filePath, code)).toBe(0);
});
