#!/usr/bin/env node
// Packs every published package the way a release would and checks what a consumer gets:
//   1. builds the packages (`pnpm build`, cached by Turborepo) unless --no-build is passed;
//   2. deletes any stale license copies left in packages/* (so only the `prepack` copy can satisfy the check),
//      runs `pnpm pack` in each of packages/*, then checks the tarball contents: README.md, LICENSE, NOTICE
//      and LICENSES-third-party.md are inside it, no development-only file is (other Markdown, tests, Figma variable
//      exports, Python, tsconfig, Vitest config), the `license` field does not point outside the package, and no
//      `workspace:` protocol is left in the packed package.json;
//   3. installs all tarballs into a fresh temp project (the @grounded-ui/* dependencies between them are
//      overridden to the local tarballs, so nothing comes from a registry);
//   4. in that project, Node imports every JavaScript entry of every `exports` map and resolves every other
//      entry (CSS, JSON) to a file that exists;
//   5. Tailwind: `@grounded-ui/ui/styles.css` makes Tailwind scan the built components, and nothing outside them;
//   6. `tsc` with `skipLibCheck: false` type-checks a file that imports every JavaScript entry, so the shipped
//      .d.ts files must resolve their own relative imports: `moduleResolution` `nodenext` and `bundler`, each with
//      the repo's TypeScript and with TypeScript 5.0 (the documented minimum, the `typescript-5.0` dev dependency).
// Runs as the last step of `pnpm test` (so of `pnpm verify` and CI). Pass --keep to keep the temp dir; it is also
// removed on SIGINT/SIGTERM.
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";

const ROOT = resolve(import.meta.dirname, "..");
const args = new Set(process.argv.slice(2));
const LICENSE_FILES = ["LICENSE", "NOTICE", "LICENSES-third-party.md"];
const REQUIRED_FILES = ["package.json", "README.md", ...LICENSE_FILES];
/** Files that must never ship: development-only sources, configs and docs. Paths are relative to the package root. */
const FORBIDDEN = [
  {
    what: "a Markdown file other than README.md, CHANGELOG.md and LICENSES-third-party.md",
    test: (path) => /\.md$/i.test(path) && !["README.md", "CHANGELOG.md", "LICENSES-third-party.md"].includes(path),
  },
  {
    what: "a test file",
    test: (path) => /(^|\/)(test|tests|__tests__)\//.test(path) || /\.test\.[cm]?[jt]sx?$/.test(path),
  },
  { what: "a Figma variables export", test: (path) => /figma-variables[^/]*\.json$/i.test(path) },
  { what: "a Python file", test: (path) => /\.py$/i.test(path) },
  { what: "a tsconfig", test: (path) => /(^|\/)tsconfig[^/]*\.json$/.test(path) },
  { what: "a Vitest config", test: (path) => /(^|\/)vitest\.config\.[cm]?[jt]s$/.test(path) },
];
const require = createRequire(join(ROOT, "package.json"));

const failures = [];
const fail = (message) => failures.push(message);
const log = (message) => console.log(`pack-check: ${message}`);

// Async, so the event loop keeps running and the SIGINT/SIGTERM handlers below can clean up mid-command.
const execFileAsync = promisify(execFile);
async function run(command, commandArgs, cwd) {
  const { stdout } = await execFileAsync(command, commandArgs, { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return stdout;
}

async function runOrFail(label, command, commandArgs, cwd) {
  try {
    return await run(command, commandArgs, cwd);
  } catch (error) {
    fail(`${label} failed:\n${error.stdout ?? ""}${error.stderr ?? ""}`.trimEnd());
    return null;
  }
}

/** Version of a package as installed in the repo, so the temp install matches it (and can come from the store). */
function repoVersion(name, from = ROOT) {
  const pkgRequire = createRequire(join(from, "package.json"));
  return JSON.parse(readFileSync(pkgRequire.resolve(`${name}/package.json`), "utf8")).version;
}

const packages = readdirSync(join(ROOT, "packages"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(join(ROOT, "packages", entry.name, "package.json")))
  .map((entry) => {
    const dir = join(ROOT, "packages", entry.name);
    return { dir, manifest: JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) };
  });

if (!args.has("--no-build")) {
  log("building the packages");
  await run("pnpm", ["build"], ROOT);
}

const temp = mkdtempSync(join(tmpdir(), "grounded-ui-pack-check-"));
const removeTemp = () => {
  if (!args.has("--keep")) rmSync(temp, { recursive: true, force: true });
};
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    removeTemp();
    process.exit(128 + (signal === "SIGINT" ? 2 : 15));
  });
}
const tarballDir = join(temp, "tarballs");
const consumerDir = join(temp, "consumer");
mkdirSync(tarballDir);
mkdirSync(consumerDir);

try {
  // 2. Pack, then check the tarball contents.
  for (const pkg of packages) {
    // A copy left behind by an earlier, interrupted pack would hide a missing `prepack`.
    for (const file of LICENSE_FILES) rmSync(join(pkg.dir, file), { force: true });
    const before = new Set(readdirSync(tarballDir));
    await run("pnpm", ["pack", "--pack-destination", tarballDir], pkg.dir);
    const tarball = readdirSync(tarballDir).find((file) => !before.has(file));
    if (!tarball) throw new Error(`pnpm pack produced no tarball for ${pkg.manifest.name}`);
    pkg.tarball = join(tarballDir, tarball);

    const listed = new Set((await run("tar", ["-tzf", pkg.tarball], ROOT)).split("\n").filter(Boolean));
    for (const file of REQUIRED_FILES) {
      if (!listed.has(`package/${file}`)) fail(`${pkg.manifest.name}: ${file} is missing from the tarball`);
    }
    for (const entry of listed) {
      const path = entry.replace(/^package\//, "");
      for (const rule of FORBIDDEN) {
        if (rule.test(path)) fail(`${pkg.manifest.name}: the tarball contains ${rule.what}: ${path}`);
      }
    }
    const packed = JSON.parse(await run("tar", ["-xzOf", pkg.tarball, "package/package.json"], ROOT));
    if (/\.\.[/\\]/.test(packed.license ?? "")) {
      fail(`${pkg.manifest.name}: "license" points outside the package (${packed.license})`);
    }
    if (JSON.stringify(packed).includes("workspace:")) {
      fail(`${pkg.manifest.name}: the packed package.json still has a workspace: protocol`);
    }
    log(`packed ${pkg.manifest.name} (${listed.size} files)`);
  }

  // 3. Install the tarballs into a fresh project.
  const fileSpec = (pkg) => `file:${pkg.tarball}`;
  const local = Object.fromEntries(packages.map((pkg) => [pkg.manifest.name, fileSpec(pkg)]));
  const uiDir = join(ROOT, "packages/ui");
  writeFileSync(
    join(consumerDir, "package.json"),
    JSON.stringify(
      {
        name: "grounded-ui-pack-check-consumer",
        private: true,
        type: "module",
        // Same pnpm as the repo (corepack would otherwise pick the latest, which reads overrides elsewhere).
        packageManager: JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).packageManager,
        dependencies: {
          ...local,
          react: repoVersion("react", uiDir),
          "react-dom": repoVersion("react-dom", uiDir),
          "@types/react": repoVersion("@types/react", uiDir),
          "@types/react-dom": repoVersion("@types/react-dom", uiDir),
        },
        pnpm: { overrides: local },
      },
      null,
      2,
    ),
  );
  log("installing the tarballs into a temp project");
  await run(
    "pnpm",
    ["install", "--prefer-offline", "--ignore-scripts", "--config.auto-install-peers=false"],
    consumerDir,
  );

  // 4. Node: import every JavaScript entry, resolve every other entry to an existing file.
  const jsEntries = [];
  const fileEntries = [];
  for (const pkg of packages) {
    for (const [subpath, target] of Object.entries(pkg.manifest.exports ?? {})) {
      const specifier = subpath === "." ? pkg.manifest.name : `${pkg.manifest.name}/${subpath.slice(2)}`;
      const isJs = typeof target === "object" || /\.[cm]?js$/.test(target);
      if (subpath.includes("*")) fail(`${pkg.manifest.name}: export ${subpath} is a pattern; list each entry instead`);
      else (isJs ? jsEntries : fileEntries).push(specifier);
    }
  }
  const nodeCheck = `
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
const failures = [];
for (const specifier of ${JSON.stringify(jsEntries)}) {
  try {
    const mod = await import(specifier);
    if (Object.keys(mod).length === 0) failures.push(specifier + ": imported, but has no exports");
  } catch (error) {
    failures.push(specifier + ": " + (error.code ?? "") + " " + error.message.split("\\n")[0]);
  }
}
for (const specifier of ${JSON.stringify(fileEntries)}) {
  try {
    const path = fileURLToPath(import.meta.resolve(specifier));
    if (!existsSync(path)) failures.push(specifier + ": resolves to a missing file " + path);
  } catch (error) {
    failures.push(specifier + ": " + (error.code ?? "") + " " + error.message.split("\\n")[0]);
  }
}
if (failures.length) {
  console.error(failures.join("\\n"));
  process.exit(1);
}
`;
  writeFileSync(join(consumerDir, "node-check.mjs"), nodeCheck);
  if ((await runOrFail("node import of the package entries", "node", ["node-check.mjs"], consumerDir)) !== null) {
    log(`node imported ${jsEntries.length} entries and resolved ${fileEntries.length} file entries`);
  }

  // 5. Tailwind: which files the shipped styles.css makes Tailwind scan.
  const tailwindNode = createRequire(join(ROOT, "packages/tokens/package.json")).resolve("@tailwindcss/node");
  const { compile } = await import(tailwindNode);
  // A root dev dependency (no other package depends on it here); a literal specifier, so knip sees it in use.
  const { Scanner } = await import(require.resolve("@tailwindcss/oxide"));
  const compiler = await compile('@import "@grounded-ui/ui/styles.css";\n', { base: consumerDir, onDependency() {} });
  const scanner = new Scanner({ sources: compiler.sources });
  scanner.scan();
  const scannedFiles = scanner.files;
  const outside = scannedFiles.filter((file) => !/[/\\]@grounded-ui[/\\]ui[/\\]dist[/\\]/.test(file));
  if (scannedFiles.length === 0) fail("styles.css: Tailwind scans no files");
  if (outside.length) fail(`styles.css makes Tailwind scan files outside @grounded-ui/ui/dist:\n${outside.join("\n")}`);
  if (scannedFiles.length && !outside.length) log(`styles.css makes Tailwind scan ${scannedFiles.length} built files`);

  // 6. tsc with full lib checking: nodenext and bundler, with the repo's TypeScript and with TypeScript 5.0.
  writeFileSync(
    join(consumerDir, "types-check.ts"),
    jsEntries.map((specifier, i) => `import * as entry${i} from "${specifier}";\nexport { entry${i} };\n`).join(""),
  );
  // Literal specifiers, so knip sees the typescript-5.0 dev dependency in use.
  const compilers = [
    { name: "typescript", manifest: require.resolve("typescript/package.json") },
    { name: "typescript-5.0", manifest: require.resolve("typescript-5.0/package.json") },
  ].map(({ name, manifest }) => ({
    name,
    label: `TypeScript ${JSON.parse(readFileSync(manifest, "utf8")).version}`,
    tsc: join(manifest, "..", "bin", "tsc"),
  }));
  const resolutions = [
    { moduleResolution: "nodenext", module: "nodenext" },
    { moduleResolution: "bundler", module: "esnext" },
  ];
  for (const compiler of compilers) {
    for (const { moduleResolution, module } of resolutions) {
      const config = `tsconfig.${compiler.name}.${moduleResolution}.json`;
      writeFileSync(
        join(consumerDir, config),
        JSON.stringify(
          {
            compilerOptions: {
              target: "ES2022",
              lib: ["ES2023", "DOM", "DOM.Iterable"],
              module,
              moduleResolution,
              jsx: "react-jsx",
              strict: true,
              noEmit: true,
              skipLibCheck: false,
              types: [],
            },
            files: ["types-check.ts"],
          },
          null,
          2,
        ),
      );
      const label = `tsc (${compiler.label}, moduleResolution ${moduleResolution})`;
      if ((await runOrFail(label, "node", [compiler.tsc, "-p", config], consumerDir)) !== null) {
        log(`${label} resolved the types of ${jsEntries.length} entries`);
      }
    }
  }
} finally {
  if (args.has("--keep")) log(`kept ${temp}`);
  removeTemp();
}

if (failures.length) {
  console.error(`\npack-check: ${failures.length} problem(s):\n\n${failures.join("\n\n")}`);
  process.exit(1);
}
log("ok");
