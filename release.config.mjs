// Only `feat` (minor) and `fix` (patch) raise the version, as the spec says.
// The default angular rules would also release `perf` and `revert`, so switch those off.
const config = {
  branches: ["main"],
  tagFormat: "v${version}",
  plugins: [
    [
      "@semantic-release/commit-analyzer",
      {
        preset: "angular",
        releaseRules: [
          { type: "perf", release: false },
          { type: "revert", release: false },
        ],
      },
    ],
    "@semantic-release/release-notes-generator",
    [
      "@semantic-release/github",
      // The token only has contents: write, so skip the PR and issue comments, labels and failure issue.
      {
        successComment: false,
        failComment: false,
        failTitle: false,
        releasedLabels: false,
      },
    ],
  ],
};

export default config;
