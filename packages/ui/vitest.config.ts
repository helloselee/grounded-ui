import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    include: ["test/**/*.test.tsx"],
    setupFiles: ["test/setup.ts"],
    // East of UTC, so a date value built with toISOString() (which shifts local midnight to the previous day) fails.
    env: { TZ: "Asia/Seoul" },
  },
});
