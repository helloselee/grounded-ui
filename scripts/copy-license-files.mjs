#!/usr/bin/env node
// Copies the repo-root LICENSE, NOTICE and LICENSES-third-party.md into the current package folder, so they ship in
// its tarball (npm and pnpm only pack files inside the package). Runs as each published package's `prepack`
// script; its `postpack` script runs it with --remove to delete the copies again, so the working tree stays
// clean (they are also gitignored, in case a pack is interrupted). The root files stay the single source.
import { copyFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const remove = process.argv.includes("--remove");
for (const file of ["LICENSE", "NOTICE", "LICENSES-third-party.md"]) {
  if (remove) rmSync(join(process.cwd(), file), { force: true });
  else copyFileSync(join(ROOT, file), join(process.cwd(), file));
}
