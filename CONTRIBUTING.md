# Contributing

Thanks for your interest in Grounded UI.

## Bug reports and feature requests

Bug reports and feature requests are welcome as
[GitHub issues](https://github.com/helloselee/grounded-ui/issues). For a bug, please include:

- the package versions (`@grounded-ui/ui`, `@grounded-ui/tokens`), React and Tailwind CSS versions;
- a minimal reproduction (a code snippet or a small repository);
- what you expected and what happened instead, with the browser if it is a rendering or accessibility issue.

## Pull requests

Pull requests are not accepted for now. If you have found a fix, please describe it in an issue instead.

## Running the checks locally

You need Node.js 22 or later and pnpm (the version is pinned in `package.json`; `corepack enable` picks it up).

```sh
pnpm install
pnpm format:check  # Prettier
pnpm lint          # ESLint
pnpm typecheck     # TypeScript
pnpm knip          # unused files, exports and dependencies
pnpm build         # build both packages
pnpm test          # script tests, unit tests (Vitest), then pack-check
pnpm verify        # all of the above, as CI runs them
```

`pnpm test` ends with `scripts/pack-check.mjs`: it packs both packages, checks what the tarballs contain, installs
them in a temporary project, and imports and type-checks every entry (TypeScript 5.0 and the current version).
