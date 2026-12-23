import type { CodegenConfig } from "@graphql-codegen/cli";

// The schema is read from the SDL in the repo, not from a running server,
// because introspection is off in production and CI has no server running.
const config: CodegenConfig = {
  schema: "src/server/graphql/type-defs.ts",
  documents: ["src/**/*.graphql"],
  // Features add their operations later; until then there is nothing to type.
  ignoreNoDocuments: true,
  generates: {
    "src/__generated__/": {
      preset: "client",
      presetConfig: {
        // Apollo Client has its own data masking, so the preset's is off.
        fragmentMasking: false,
      },
      config: {
        // Every custom scalar must be mapped, so a new one can't become `any`.
        strictScalars: true,
        scalars: { Date: "string", DateTime: "string", YearMonth: "string" },
        enumsAsTypes: true,
        useTypeImports: true,
      },
    },
  },
};

export default config;
