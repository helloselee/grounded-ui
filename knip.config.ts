import type { KnipConfig } from "knip";

// Unused files, exports and dependencies across the workspaces. Run with `pnpm knip` (part of `pnpm verify`).
// Plugins (vitest, eslint, prettier, typescript) add their configs and tests as entries automatically; the
// entries below cover what the plugins can't see.
const config: KnipConfig = {
  workspaces: {
    ".": {
      // pack-check, the license copy and the ESLint rule (and its node:test file), run from package.json scripts.
      entry: ["scripts/*.mjs"],
    },
    "packages/tokens": {
      // scripts/build.ts is found through the package.json build script.
      entry: ["src/index.ts"],
      // The token CSS sources are read with fs by build.ts and the tests, never imported.
      ignore: ["src/css/**"],
      ignoreDependencies: [
        // build.ts copies the font files out of node_modules/geist (the package has no JS entry to import).
        "geist",
        // test/theme.test.ts compiles `@import "tailwindcss"` with @tailwindcss/node, which resolves it from here.
        "tailwindcss",
      ],
    },
    "packages/ui": {
      entry: ["src/index.ts", "src/demos.ts"],
    },
  },
};

export default config;
