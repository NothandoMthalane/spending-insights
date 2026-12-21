import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      {
        find: "@",
        replacement: fileURLToPath(new URL("./src", import.meta.url)),
      },
      // Tests import server files directly. Outside a React Server Component
      // build, server-only throws, so point it at its empty module.
      {
        find: "server-only",
        replacement: fileURLToPath(
          new URL("./node_modules/server-only/empty.js", import.meta.url),
        ),
      },
      // Vite picks graphql's ESM build for our code, while Node gives Yoga the
      // CommonJS build. graphql refuses to mix the two, so use one for both.
      {
        find: /^graphql$/,
        replacement: fileURLToPath(
          new URL("./node_modules/graphql/index.js", import.meta.url),
        ),
      },
    ],
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    // Playwright runs these against the running app.
    exclude: [...configDefaults.exclude, "e2e/**"],
    coverage: {
      provider: "v8",
      include: ["src/{features,utils,server}/**/*.{ts,tsx}"],
      thresholds: { lines: 80 },
    },
  },
});
