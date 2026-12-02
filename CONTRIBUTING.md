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

## Releasing

Releases are published to npm by `.github/workflows/publish.yml` with
[npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers) (OIDC, with provenance). There is no npm token.

1. In a pull request, bump `version` in both `packages/tokens/package.json` and `packages/ui/package.json` (they must
   match) and add a `## X.Y.Z` entry to the root `CHANGELOG.md` (and update the package changelogs).
2. Merge to `main`. `.github/workflows/release.yml` checks the tag `vX.Y.Z`, the GitHub release and both npm packages
   separately and does only what is missing: it creates and pushes the tag, creates the GitHub release with the notes
   from that `CHANGELOG.md` section, and starts `publish.yml` on the tag. The publish workflow builds, tests, checks the
   tag against both package versions, then packs and publishes `@grounded-ui/tokens` and then `@grounded-ui/ui`.
   Merges that do not change the version find everything already in place and do nothing.

The release workflow fails if the two package versions differ, if `CHANGELOG.md` has no section for the version, or if
`vX.Y.Z` already exists but points at a commit that is not on `main`'s history up to the merged commit.

Fallback: you can still push a tag `vX.Y.Z` matching the version by hand (`git tag vX.Y.Z && git push origin vX.Y.Z`),
which triggers `publish.yml` directly (no GitHub release is created). Or run `publish.yml` manually from the Actions
tab: `dry_run` is on by default, so untick it to really publish.

A version that is already on npm is skipped, so a failed run can be rerun safely.

A real (non dry run) publish fails early unless the run is on `main` or a `v*` tag; dry runs work from any branch.

One-time setup: on npmjs.com, each package (`@grounded-ui/tokens` and `@grounded-ui/ui`) needs a trusted publisher
for GitHub Actions with the repository `helloselee/grounded-ui` and the workflow file `publish.yml`.

### Recovering a failed release

If the release workflow fails partway (for example the tag was pushed but the GitHub release or the publish start
failed), fix the cause and run the Release workflow again: use "Re-run jobs" on the failed run or "Run workflow" on
`main` in the Actions tab, or run `gh workflow run release.yml --ref main`. It skips whatever already exists and finishes
the rest. If `publish.yml` itself failed, rerun that run instead (see above).

As a last resort, do the remaining steps by hand for the existing tag `vX.Y.Z`:

```sh
gh release create vX.Y.Z --title vX.Y.Z --notes-file notes.md --verify-tag --latest
gh workflow run publish.yml --ref vX.Y.Z -f dry_run=false
```

where `notes.md` holds the `## X.Y.Z` section of `CHANGELOG.md`.
