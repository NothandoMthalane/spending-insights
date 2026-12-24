import { readdirSync } from "node:fs";

import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { defineConfig, globalIgnores } from "eslint/config";

// Read from disk so a new feature is covered without editing this file.
const features = readdirSync(new URL("./src/features", import.meta.url), {
  withFileTypes: true,
})
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

const CLIENT_FOLDERS = [
  "./src/features",
  "./src/layouts",
  "./src/components",
  "./src/design-system",
  "./src/utils",
];

// `target` is the code being restricted, `from` is what it cannot import.
// A glob only matches files, so glob paths end in /**/*.
const importZones = [
  ...features.map((feature) => ({
    target: `./src/features/${feature}`,
    from: "./src/features",
    except: [`./${feature}`],
    message:
      "Features can't import other features. Move shared code to components/, utils/ or design-system/.",
  })),
  {
    target: "./src/features",
    from: "./src/layouts",
    message: "Features can't import layouts. The layout wraps the feature.",
  },
  {
    // Without this, a feature could reach another one through shared code.
    target: [
      "./src/components",
      "./src/design-system",
      "./src/utils",
      "./src/server",
    ],
    from: ["./src/features", "./src/layouts"],
    message:
      "Shared and server code can't import features or layouts. Move what both sides need into components/, utils/ or design-system/.",
  },
  {
    target: [
      "./src/features/*/components/**/*",
      "./src/layouts/*/components/**/*",
    ],
    from: ["./src/features/*/hooks/**/*", "./src/layouts/*/hooks/**/*"],
    message:
      "Components can't import hooks. Pass the data and callbacks in as props.",
  },
  {
    // Route handlers in app/api run on the server, so they are left out. So is
    // the sign-in page, a server component that lists the demo customers.
    target: [
      ...CLIENT_FOLDERS,
      "./src/app/*.{ts,tsx}",
      "./src/app/!(api|sign-in)/**/*",
    ],
    from: "./src/server",
    message: "Client code can't import server code. Use the GraphQL API.",
  },
  {
    target: "./src/server/spending",
    from: ["./src/server/graphql", "./src/server/transaction-source/mock"],
    message:
      "The spending service can't depend on GraphQL or the mock data. Use the TransactionSource interface.",
  },
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "import/no-restricted-paths": ["error", { zones: importZones }],
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "next-env.d.ts",
    "src/__generated__/**",
    "docs/**",
    "storybook-static/**",
    "playwright-report/**",
    "test-results/**",
  ]),
]);

export default eslintConfig;
